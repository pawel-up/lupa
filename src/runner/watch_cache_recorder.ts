import type { ViteDevServer } from 'vite'
import type { Emitter } from '../testing/emitter.js'
import type { RunnerEvents } from '../types.js'
import debug from './debug.js'
import type { TestCache } from './test_cache.js'

const BAIL_SKIP_REASON = 'Skipped due to bail mode'

/**
 * Minimal event payload shape carrying an originating test file path.
 */
export interface FilePathPayload {
  file?: string
  meta?: {
    file?: string
    fileName?: string
  }
}

/**
 * Records aggregated per-file pass/fail outcomes into {@link TestCache} during watch-mode runs.
 *
 * Deduplicates concurrent hash computations across multi-browser runs, ignores replayed cache events,
 * tracks suite-level `suite:end` hook failures (`payload.errors`), prevents bail-skipped or incomplete
 * files without `file:end` from being cached as `'pass'`, and promotes late failures (`runner:import_error`,
 * `group:end`, or `suite:end` hook errors after another browser's `file:end`) to `'fail'` on `runner:end`.
 */
export class WatchCacheRecorder {
  #testCache: TestCache
  #getVite: () => ViteDevServer | undefined
  #isReplaying: () => boolean
  #failedFiles = new Set<string>()
  #bailSkippedFiles = new Set<string>()
  #completedFiles = new Set<string>()
  #recordedStatus = new Map<string, 'pass' | 'fail'>()
  #fileHashPromises = new Map<string, Promise<string>>()

  constructor(
    testCache: TestCache,
    getVite: () => ViteDevServer | undefined,
    isReplaying: () => boolean = (): boolean => false
  ) {
    this.#testCache = testCache
    this.#getVite = getVite
    this.#isReplaying = isReplaying
  }

  /**
   * Attaches watch-mode cache listeners to the given runner emitter.
   */
  public attach(emitter: Emitter<RunnerEvents>): void {
    emitter.on('test:end', (payload) => {
      if (this.#isReplaying()) return
      const filePath = this.#extractFilePath(payload as FilePathPayload)
      if (!filePath) return
      if (payload.hasError) {
        this.#failedFiles.add(filePath)
      } else if (payload.isSkipped && payload.skipReason === BAIL_SKIP_REASON) {
        this.#bailSkippedFiles.add(filePath)
      }
    })

    emitter.on('group:end', (payload) => {
      if (this.#isReplaying()) return
      const filePath = this.#extractFilePath(payload as FilePathPayload)
      if (filePath && payload.hasError) {
        this.#failedFiles.add(filePath)
      }
    })

    emitter.on('runner:import_error', (payload) => {
      if (this.#isReplaying()) return
      const filePath = this.#extractFilePath(payload as FilePathPayload)
      if (filePath) {
        this.#failedFiles.add(filePath)
      }
    })

    emitter.on('suite:end', (payload) => {
      if (this.#isReplaying()) return
      if (Array.isArray(payload.errors) && payload.errors.length > 0 && Array.isArray(payload.files)) {
        for (const file of payload.files) {
          if (file && file !== 'unknown') {
            this.#failedFiles.add(file)
          }
        }
      }
    })

    emitter.on('file:end', async (payload) => {
      if (this.#isReplaying()) return
      const filePath = this.#extractFilePath(payload as FilePathPayload)
      if (!filePath) return
      this.#completedFiles.add(filePath)
      if (this.#failedFiles.has(filePath) || !this.#bailSkippedFiles.has(filePath)) {
        await this.#recordFileOutcome(filePath)
      } else if (this.#recordedStatus.get(filePath) === 'pass') {
        this.#testCache.invalidate(filePath)
        this.#recordedStatus.delete(filePath)
      }
    })

    emitter.on('runner:end', async () => {
      if (this.#isReplaying()) return
      for (const filePath of this.#failedFiles) {
        if (this.#recordedStatus.get(filePath) !== 'fail') {
          await this.#recordFileOutcome(filePath)
        }
      }
      for (const filePath of this.#bailSkippedFiles) {
        if (!this.#failedFiles.has(filePath) && this.#recordedStatus.get(filePath) === 'pass') {
          this.#testCache.invalidate(filePath)
          this.#recordedStatus.delete(filePath)
        }
      }
      for (const filePath of this.#completedFiles) {
        if (
          !this.#failedFiles.has(filePath) &&
          !this.#bailSkippedFiles.has(filePath) &&
          this.#recordedStatus.get(filePath) !== 'pass'
        ) {
          await this.#recordFileOutcome(filePath)
        }
      }
    })
  }

  /**
   * Extracts a valid test file path from a runner event payload.
   */
  #extractFilePath(payload: FilePathPayload): string | undefined {
    const candidate = payload.file || payload.meta?.file || payload.meta?.fileName
    return candidate && candidate !== 'unknown' ? candidate : undefined
  }

  /**
   * Returns a cached or in-flight async hash promise for `filePath`, evicting on rejection.
   */
  #getOrComputeHash(filePath: string): Promise<string> {
    const existing = this.#fileHashPromises.get(filePath)
    if (existing) {
      return existing
    }

    const promise = this.#testCache.computeFileHashAsync(filePath, this.#getVite()).catch((err) => {
      this.#fileHashPromises.delete(filePath)
      throw err
    })
    this.#fileHashPromises.set(filePath, promise)
    return promise
  }

  /**
   * Computes the file hash (if not already cached) and writes the current aggregated outcome to {@link TestCache}.
   */
  async #recordFileOutcome(filePath: string): Promise<void> {
    try {
      const hash = await this.#getOrComputeHash(filePath)
      const status: 'pass' | 'fail' = this.#failedFiles.has(filePath) ? 'fail' : 'pass'
      this.#testCache.recordResult(filePath, hash, status)
      this.#recordedStatus.set(filePath, status)
    } catch (error) {
      debug('error recording test cache for %s: %O', filePath, error)
    }
  }
}
