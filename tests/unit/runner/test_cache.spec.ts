import test from 'node:test'
import assert from 'node:assert/strict'
import { TestCache } from '../../../src/runner/test_cache.js'
import { mkdtempSync, rmSync, writeFileSync, unlinkSync, utimesSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import type { ViteDevServer } from 'vite'

test('TestCache', async (t) => {
  const tempFile = join(tmpdir(), `test-cache-spec-${Date.now()}.spec.ts`)
  writeFileSync(tempFile, 'console.log("hello test")')

  t.after(() => {
    try {
      unlinkSync(tempFile)
    } catch {
      // ignore cleanup errors
    }
  })

  await t.test('computes file hash based on content', () => {
    const cache = new TestCache()
    const hash1 = cache.computeFileHash(tempFile)
    assert.ok(hash1)

    // Modifying content changes hash
    writeFileSync(tempFile, 'console.log("hello test updated")')
    const hash2 = cache.computeFileHash(tempFile)
    assert.ok(hash2)
    assert.notEqual(hash1, hash2)
  })

  await t.test('computeFileHashAsync matches synchronous computeFileHash', async () => {
    const cache = new TestCache()
    const syncHash = cache.computeFileHash(tempFile)
    const asyncHash = await cache.computeFileHashAsync(tempFile)
    assert.equal(asyncHash, syncHash)

    writeFileSync(tempFile, 'console.log("async hash check")')
    const updatedAsyncHash = await cache.computeFileHashAsync(tempFile)
    assert.notEqual(updatedAsyncHash, syncHash)
    assert.equal(updatedAsyncHash, cache.computeFileHash(tempFile))
  })

  await t.test('skips node_modules modules and their transitive dependencies', async () => {
    const workDir = mkdtempSync(join(tmpdir(), 'lupa-cache-nm-'))
    const specFile = join(workDir, 'component.spec.ts')
    const helperFile = join(workDir, 'helper.ts')
    const nmModuleFile = join(workDir, 'node_modules', 'lit', 'index.js')
    const nmTransitiveFile = join(workDir, 'node_modules', 'lit-html', 'lit-html.js')

    writeFileSync(specFile, 'import "./helper"; import "lit";')
    writeFileSync(helperFile, 'export const x = 1')

    const nmTransitiveNode = {
      file: nmTransitiveFile,
      lastHMRTimestamp: 100,
      importedModules: new Set(),
    }
    const nmNode = {
      file: nmModuleFile,
      lastHMRTimestamp: 200,
      importedModules: new Set([nmTransitiveNode]),
    }
    const helperNode = {
      file: helperFile,
      lastHMRTimestamp: 10,
      importedModules: new Set(),
    }
    const rootNode = {
      file: specFile,
      lastHMRTimestamp: 0,
      importedModules: new Set([helperNode, nmNode]),
    }

    const fakeVite = {
      moduleGraph: {
        getModulesByFile: (file: string) => (file === specFile ? new Set([rootNode]) : new Set()),
      },
    } as unknown as ViteDevServer

    try {
      const cache = new TestCache()
      const baseline = await cache.computeFileHashAsync(specFile, fakeVite)
      assert.equal(baseline, cache.computeFileHash(specFile, fakeVite))

      // Mutating node_modules timestamps or transitive nodes must NOT affect the hash
      nmNode.lastHMRTimestamp = 99999
      nmTransitiveNode.lastHMRTimestamp = 88888
      const afterNmMutation = await cache.computeFileHashAsync(specFile, fakeVite)
      assert.equal(afterNmMutation, baseline)

      // Mutating a project dependency's HMR timestamp or mtime/size DOES invalidate the hash
      helperNode.lastHMRTimestamp = 555
      const afterHelperHmr = await cache.computeFileHashAsync(specFile, fakeVite)
      assert.notEqual(afterHelperHmr, baseline)

      writeFileSync(helperFile, 'export const x = 123456')
      const now = new Date(Date.now() + 5000)
      utimesSync(helperFile, now, now)
      const afterHelperStat = await cache.computeFileHashAsync(specFile, fakeVite)
      assert.notEqual(afterHelperStat, afterHelperHmr)
      assert.equal(afterHelperStat, cache.computeFileHash(specFile, fakeVite))
    } finally {
      rmSync(workDir, { recursive: true, force: true })
    }
  })

  await t.test(
    'prefers environments.client.moduleGraph, traverses virtual modules, and merges multi-node timestamps',
    async () => {
      const workDir = mkdtempSync(join(tmpdir(), 'lupa-cache-virtual-'))
      const specFile = join(workDir, 'virtual.spec.ts')
      const depFile = join(workDir, 'dep.ts')

      writeFileSync(specFile, 'import "virtual:mock"; import "./dep?raw";')
      writeFileSync(depFile, 'export const val = 1')

      const depNodeVariantA = {
        file: depFile,
        lastHMRTimestamp: 5,
        importedModules: new Set(),
      }
      const depNodeVariantB = {
        file: depFile,
        lastHMRTimestamp: 20,
        importedModules: new Set(),
      }
      const virtualNode = {
        file: null,
        lastHMRTimestamp: 0,
        importedModules: new Set([depNodeVariantB]),
      }
      const rootNode = {
        file: specFile,
        lastHMRTimestamp: 0,
        importedModules: new Set([depNodeVariantA, virtualNode]),
      }

      const fakeVite = {
        environments: {
          client: {
            moduleGraph: {
              getModulesByFile: (file: string) => (file === specFile ? new Set([rootNode]) : new Set()),
            },
          },
        },
        moduleGraph: {
          getModulesByFile: () => new Set(),
        },
      } as unknown as ViteDevServer

      try {
        const cache = new TestCache()
        const baselineAsync = await cache.computeFileHashAsync(specFile, fakeVite)
        const baselineSync = cache.computeFileHash(specFile, fakeVite)
        assert.equal(baselineAsync, baselineSync)

        // Increasing timestamp on node behind virtual module must invalidate the hash
        depNodeVariantB.lastHMRTimestamp = 99
        const updatedAsync = await cache.computeFileHashAsync(specFile, fakeVite)
        assert.notEqual(updatedAsync, baselineAsync)
        assert.equal(updatedAsync, cache.computeFileHash(specFile, fakeVite))
      } finally {
        rmSync(workDir, { recursive: true, force: true })
      }
    }
  )

  await t.test('records and validates passing test results', () => {
    const cache = new TestCache()
    const hash = cache.computeFileHash(tempFile)

    assert.equal(cache.hasValidPass(tempFile, hash), false)

    cache.recordResult(tempFile, hash, 'pass')
    assert.equal(cache.hasValidPass(tempFile, hash), true)

    // Different hash invalidates pass
    assert.equal(cache.hasValidPass(tempFile, 'different-hash'), false)

    // Record failure invalidates pass
    cache.recordResult(tempFile, hash, 'fail')
    assert.equal(cache.hasValidPass(tempFile, hash), false)
  })

  await t.test('invalidates and clears cache entries', () => {
    const cache = new TestCache()
    const hash = cache.computeFileHash(tempFile)

    cache.recordResult(tempFile, hash, 'pass')
    assert.equal(cache.hasValidPass(tempFile, hash), true)

    cache.invalidate(tempFile)
    assert.equal(cache.hasValidPass(tempFile, hash), false)

    cache.recordResult(tempFile, hash, 'pass')
    cache.clear()
    assert.equal(cache.hasValidPass(tempFile, hash), false)
  })
})
