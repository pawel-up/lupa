import { createHash, type Hash } from 'node:crypto'
import { readFileSync, statSync } from 'node:fs'
import { readFile, stat } from 'node:fs/promises'
import type { ViteDevServer } from 'vite'
import debug from './debug.js'
import { getViteClientModuleGraph, type ViteModuleGraphNodeLike } from './helpers.js'

const STAT_CONCURRENCY_LIMIT = 32

/**
 * Cached outcome and dependency digest for a single test file.
 */
export interface CachedTestFileResult {
  hash: string
  status: 'pass' | 'fail'
}

/**
 * Internal descriptor for a project dependency tracked in a file's hash.
 */
interface ProjectDependency {
  file: string
  timestamp: number
}

/**
 * Caches test file outcomes and dependency tree hashes for instant feedback in watch mode.
 */
export class TestCache {
  #cache = new Map<string, CachedTestFileResult>()

  /**
   * Returns `true` when `filePath` resides inside a `node_modules` directory.
   */
  #isNodeModulesPath(filePath: string): boolean {
    return /(?:^|[/\\])node_modules(?:[/\\]|$)/.test(filePath)
  }

  /**
   * Collects sorted non-`node_modules` dependency descriptors for `filePath` from Vite's module graph.
   *
   * Traverses graph nodes by object identity so virtual modules (`file == null`) and multiple URL variants
   * for the same file are not dropped, while pruning `node_modules` subtrees.
   */
  #collectProjectDependencies(filePath: string, viteServer?: ViteDevServer): ProjectDependency[] {
    const moduleGraph = getViteClientModuleGraph(viteServer)
    if (!moduleGraph) {
      return []
    }

    const mods = moduleGraph.getModulesByFile(filePath)
    if (!mods || mods.size === 0) {
      return []
    }

    const visitedNodes = new Set<ViteModuleGraphNodeLike>()
    const queue: ViteModuleGraphNodeLike[] = []
    for (const mod of mods) {
      queue.push(mod)
    }
    const depsByFile = new Map<string, number>()

    let index = 0
    while (index < queue.length) {
      const mod = queue[index++]
      if (!mod || visitedNodes.has(mod)) {
        continue
      }
      visitedNodes.add(mod)

      if (mod.file && this.#isNodeModulesPath(mod.file)) {
        continue
      }

      if (mod.file && mod.file !== filePath) {
        const timestamp = mod.lastHMRTimestamp ?? 0
        const existingTimestamp = depsByFile.get(mod.file)
        if (existingTimestamp === undefined || timestamp > existingTimestamp) {
          depsByFile.set(mod.file, timestamp)
        }
      }

      if (mod.importedModules) {
        for (const importedMod of mod.importedModules) {
          queue.push(importedMod)
        }
      }
    }

    const deps: ProjectDependency[] = []
    for (const [file, timestamp] of depsByFile.entries()) {
      deps.push({ file, timestamp })
    }

    deps.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
    return deps
  }

  /**
   * Updates the SHA-256 digest with `\0`-delimited dependency paths, HMR timestamps, and stat metadata.
   */
  #updateHashWithDependencies(hash: Hash, deps: ProjectDependency[], statMetaList: (string | null)[]): void {
    for (let i = 0; i < deps.length; i++) {
      const dep = deps[i]
      hash.update(dep.file)
      hash.update('\0')
      hash.update(String(dep.timestamp))
      hash.update('\0')
      hash.update(statMetaList[i] ?? '')
      hash.update('\0')
    }
  }

  /**
   * Stats project dependencies asynchronously with bounded concurrency to avoid EMFILE errors on large graphs.
   */
  async #statDependenciesAsync(deps: ProjectDependency[]): Promise<(string | null)[]> {
    const results = new Array<string | null>(deps.length).fill(null)
    if (deps.length === 0) {
      return results
    }

    let nextIndex = 0
    const workerCount = Math.min(STAT_CONCURRENCY_LIMIT, deps.length)
    const workers = Array.from({ length: workerCount }, async (): Promise<void> => {
      while (nextIndex < deps.length) {
        const currentIndex = nextIndex++
        const dep = deps[currentIndex]
        try {
          const stats = await stat(dep.file)
          results[currentIndex] = `${stats.mtimeMs}:${stats.size}`
        } catch {
          results[currentIndex] = null
        }
      }
    })

    await Promise.all(workers)
    return results
  }

  /**
   * Computes a combined SHA-256 hash of a test file and its project dependency metadata synchronously.
   *
   * Skips `node_modules` subtrees and hashes dependency `mtimeMs`/`size` and HMR timestamps rather than
   * reading every transitive dependency's contents.
   *
   * @param filePath - Absolute path to the test file.
   * @param viteServer - Optional Vite development server to inspect the module dependency graph.
   */
  public computeFileHash(filePath: string, viteServer?: ViteDevServer): string {
    const hash = createHash('sha256')

    try {
      const content = readFileSync(filePath, 'utf-8')
      hash.update(content)
    } catch {
      hash.update(filePath)
    }
    hash.update('\0')

    const deps = this.#collectProjectDependencies(filePath, viteServer)
    const statMetaList = deps.map((dep): string | null => {
      try {
        const stats = statSync(dep.file)
        return `${stats.mtimeMs}:${stats.size}`
      } catch {
        // Ignore unreadable dependency stats; path and HMR timestamp remain in the hash
        return null
      }
    })

    this.#updateHashWithDependencies(hash, deps, statMetaList)
    return hash.digest('hex')
  }

  /**
   * Asynchronously computes a combined SHA-256 hash of a test file and its project dependency metadata,
   * producing the same digest as {@link computeFileHash} without blocking the Node event loop.
   *
   * @param filePath - Absolute path to the test file.
   * @param viteServer - Optional Vite development server to inspect the module dependency graph.
   */
  public async computeFileHashAsync(filePath: string, viteServer?: ViteDevServer): Promise<string> {
    const hash = createHash('sha256')

    try {
      const content = await readFile(filePath, 'utf-8')
      hash.update(content)
    } catch {
      hash.update(filePath)
    }
    hash.update('\0')

    const deps = this.#collectProjectDependencies(filePath, viteServer)
    const statMetaList = await this.#statDependenciesAsync(deps)

    this.#updateHashWithDependencies(hash, deps, statMetaList)
    return hash.digest('hex')
  }

  /**
   * Checks if a test file has a valid, passing cached result matching the current hash.
   *
   * @param filePath - Absolute path to the test file.
   * @param currentHash - Current computed hash of the test file and its dependencies.
   */
  public hasValidPass(filePath: string, currentHash: string): boolean {
    const entry = this.#cache.get(filePath)
    if (!entry) return false
    return entry.status === 'pass' && entry.hash === currentHash
  }

  /**
   * Records or updates the test result cache for a file.
   *
   * @param filePath - Absolute path to the test file.
   * @param hash - Computed hash for the test file and dependencies.
   * @param status - Overall status ('pass' or 'fail').
   */
  public recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
    debug('recording test cache for %s (status: %s)', filePath, status)
    this.#cache.set(filePath, { hash, status })
  }

  /**
   * Invalidates cache entry for a specific test file.
   *
   * @param filePath - Absolute path to the test file.
   */
  public invalidate(filePath: string): void {
    this.#cache.delete(filePath)
  }

  /**
   * Clears all cached test results.
   */
  public clear(): void {
    this.#cache.clear()
  }
}
