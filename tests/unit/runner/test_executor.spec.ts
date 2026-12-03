import test from 'node:test'
import assert from 'node:assert/strict'
import { TestExecutor } from '../../../src/runner/test_executor.js'
import { Emitter } from '../../../src/testing/emitter.js'
import type { Orchestrator } from '../../../src/runner/orchestrator.js'
import type { NormalizedConfig } from '../../../src/runner/types.js'
import type { RunnerEvents } from '../../../src/types.js'

interface TestCacheSpy {
  computeSyncCalls: string[]
  computeAsyncCalls: string[]
  recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[]
  computeFileHash: (filePath: string) => string
  computeFileHashAsync: (filePath: string) => Promise<string>
  recordResult: (filePath: string, hash: string, status: 'pass' | 'fail') => void
}

interface TestExecutorHarness {
  executor: TestExecutor
  cacheSpy: TestCacheSpy
  getResolveCompletionCode: () => number | undefined
  getShutdownCode: () => number | undefined
  waitForShutdown: Promise<number>
  finishWaves: () => void
}

function createHarness(options: {
  isWatchMode: boolean
  globalTimeout?: number
  tierHold?: boolean
  filesFilter?: string[]
  replayEvents?: (emitter: Emitter<RunnerEvents>) => Promise<void>
}): TestExecutorHarness {
  const cacheSpy: TestCacheSpy = {
    computeSyncCalls: [],
    computeAsyncCalls: [],
    recorded: [],
    computeFileHash(filePath: string): string {
      cacheSpy.computeSyncCalls.push(filePath)
      return `hash:${filePath}`
    },
    async computeFileHashAsync(filePath: string): Promise<string> {
      cacheSpy.computeAsyncCalls.push(filePath)
      return `hash:${filePath}`
    },
    recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
      cacheSpy.recorded.push({ filePath, hash, status })
    },
  }

  let resolveCompletionCode: number | undefined
  let shutdownCode: number | undefined
  let resolveWaves: (() => void) | undefined
  let resolveShutdown: ((code: number) => void) | undefined
  const waitForShutdown = new Promise<number>((resolve) => {
    resolveShutdown = resolve
  })

  const tiers = options.tierHold ? new Map<number, string[]>([[100, ['chromium-0']]]) : new Map<number, string[]>()

  const cliMock = {
    isFocused: false,
    isReplaying: false,
    isFocusedRunning: (): boolean => false,
    clearEventBufferFor: (): void => {},
    createFilteredEmitter: (source: Emitter<RunnerEvents>): Emitter<RunnerEvents> => source,
    replayCachedEventsForUnchangedFiles: async (targetEmitter: Emitter<RunnerEvents>): Promise<void> => {
      if (!options.replayEvents) return
      cliMock.isReplaying = true
      try {
        await options.replayEvents(targetEmitter)
      } finally {
        cliMock.isReplaying = false
      }
    },
    printWaitingMessage: (): void => {},
  }

  const orchestratorMock = {
    isWatchMode: options.isWatchMode,
    isShuttingDown: false,
    browserNames: ['chromium'],
    serverUrl: 'http://localhost:5173/',
    config: {
      cwd: '/app',
      globalTimeout: options.globalTimeout ?? 120_000,
      filters: options.filesFilter ? { files: options.filesFilter } : {},
      refiner: {
        add: () => {},
        matchAllTags: () => {},
      },
    } as unknown as NormalizedConfig,
    cliArgs: {},
    reporters: [],
    refinerFilters: [],
    testCache: cacheSpy,
    poolManager: {
      getChunkIdsByTier: () => tiers,
      hasFilesForChunk: () => true,
      getFilesCount: () => 1,
      getExcludedOnlyPriorities: () => new Set<number>(),
    },
    browserManager: {
      navigateAndWait: () =>
        new Promise<void>((resolve) => {
          resolveWaves = resolve
        }),
    },
    cli: cliMock,
    telemetry: {
      drainTelemetry: async () => {},
    },
    exceptionsManager: {
      hasErrors: false,
      notifyException: () => {},
    },
    resolveCompletion: (code: number) => {
      resolveCompletionCode = code
    },
    shutdown: async (code: number) => {
      shutdownCode = code
      orchestratorMock.isShuttingDown = true
      resolveShutdown?.(code)
    },
  } as unknown as Orchestrator

  const executor = new TestExecutor(orchestratorMock)

  return {
    executor,
    cacheSpy,
    getResolveCompletionCode: () => resolveCompletionCode,
    getShutdownCode: () => shutdownCode,
    waitForShutdown,
    finishWaves: () => resolveWaves?.(),
  }
}

test('TestExecutor', async (t) => {
  await t.test('skips TestCache hashing and recording completely outside watch mode', async () => {
    const { executor, cacheSpy, finishWaves, waitForShutdown } = createHarness({
      isWatchMode: false,
      tierHold: true,
    })

    await executor.execute()

    const emitter = executor.activeNodeEmitter
    assert.ok(emitter)
    await emitter.emit('test:end', {
      file: '/app/tests/a.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      errors: [],
      title: { original: 't1', expanded: 't1' },
      meta: { file: '/app/tests/a.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/a.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })

    finishWaves()
    await waitForShutdown
    executor.clearGlobalTimeout()

    assert.deepEqual(cacheSpy.computeSyncCalls, [])
    assert.deepEqual(cacheSpy.computeAsyncCalls, [])
    assert.deepEqual(cacheSpy.recorded, [])
  })

  await t.test('in watch mode hashes once per file and preserves fail status when later tests pass', async () => {
    const { executor, cacheSpy } = createHarness({
      isWatchMode: true,
      tierHold: false,
    })

    await executor.execute()

    const emitter = executor.activeNodeEmitter
    assert.ok(emitter)

    // First test fails, second test passes — neither test:end should trigger hashing or recording
    await emitter.emit('test:end', {
      file: '/app/tests/mixed.spec.ts',
      browserId: 'chromium-0',
      hasError: true,
      errors: [],
      title: { original: 'fails', expanded: 'fails' },
      meta: { file: '/app/tests/mixed.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('test:end', {
      file: '/app/tests/mixed.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      errors: [],
      title: { original: 'passes', expanded: 'passes' },
      meta: { file: '/app/tests/mixed.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])

    assert.equal(cacheSpy.computeAsyncCalls.length, 0)
    assert.equal(cacheSpy.recorded.length, 0)

    await emitter.emit('file:end', {
      file: '/app/tests/mixed.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 2,
    })

    assert.deepEqual(cacheSpy.computeSyncCalls, [])
    assert.deepEqual(cacheSpy.computeAsyncCalls, ['/app/tests/mixed.spec.ts'])
    assert.deepEqual(cacheSpy.recorded, [
      { filePath: '/app/tests/mixed.spec.ts', hash: 'hash:/app/tests/mixed.spec.ts', status: 'fail' },
    ])

    // Second browser passes the same file: cached hash is reused and status stays 'fail'
    await emitter.emit('test:end', {
      file: '/app/tests/mixed.spec.ts',
      browserId: 'firefox-0',
      hasError: false,
      errors: [],
      title: { original: 'passes', expanded: 'passes' },
      meta: { file: '/app/tests/mixed.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/mixed.spec.ts',
      browserId: 'firefox-0',
      groups: 0,
      tests: 2,
    })

    assert.deepEqual(cacheSpy.computeAsyncCalls, ['/app/tests/mixed.spec.ts'])
    assert.equal(cacheSpy.recorded.at(-1)?.status, 'fail')
  })

  await t.test('in watch mode records pass for fully passing file and fail for group or import errors', async () => {
    const { executor, cacheSpy } = createHarness({
      isWatchMode: true,
      tierHold: false,
    })

    await executor.execute()

    const emitter = executor.activeNodeEmitter
    assert.ok(emitter)

    await emitter.emit('test:end', {
      file: '/app/tests/pass.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      errors: [],
      title: { original: 'ok', expanded: 'ok' },
      meta: { file: '/app/tests/pass.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/pass.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })

    await emitter.emit('group:end', {
      title: 'G1',
      file: '/app/tests/group-fail.spec.ts',
      browserId: 'chromium-0',
      hasError: true,
      errors: [],
      meta: { file: '/app/tests/group-fail.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['group:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/group-fail.spec.ts',
      browserId: 'chromium-0',
      groups: 1,
      tests: 0,
    })

    await emitter.emit('runner:import_error', {
      file: '/app/tests/import-fail.spec.ts',
      error: new Error('boom'),
    })
    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(cacheSpy.recorded, [
      { filePath: '/app/tests/pass.spec.ts', hash: 'hash:/app/tests/pass.spec.ts', status: 'pass' },
      { filePath: '/app/tests/group-fail.spec.ts', hash: 'hash:/app/tests/group-fail.spec.ts', status: 'fail' },
      { filePath: '/app/tests/import-fail.spec.ts', hash: 'hash:/app/tests/import-fail.spec.ts', status: 'fail' },
    ])
  })

  await t.test('does not hash or record replayed events from unchanged watch-mode files', async () => {
    const { executor, cacheSpy } = createHarness({
      isWatchMode: true,
      tierHold: false,
      filesFilter: ['/app/tests/changed.spec.ts'],
      replayEvents: async (targetEmitter: Emitter<RunnerEvents>): Promise<void> => {
        await targetEmitter.emit('test:end', {
          file: '/app/tests/unchanged.spec.ts',
          browserId: 'chromium-0',
          hasError: false,
          errors: [],
          title: { original: 'cached', expanded: 'cached' },
          meta: { file: '/app/tests/unchanged.spec.ts', suite: 'default' },
        } as unknown as RunnerEvents['test:end'])
        await targetEmitter.emit('file:end', {
          file: '/app/tests/unchanged.spec.ts',
          browserId: 'chromium-0',
          groups: 0,
          tests: 1,
        })
      },
    })

    await executor.execute()

    assert.deepEqual(cacheSpy.computeAsyncCalls, [])
    assert.deepEqual(cacheSpy.recorded, [])
  })

  await t.test('updates cached pass to fail on runner:end when another browser hits import_error', async () => {
    const { executor, cacheSpy } = createHarness({
      isWatchMode: true,
      tierHold: false,
    })

    await executor.execute()

    const emitter = executor.activeNodeEmitter
    assert.ok(emitter)

    await emitter.emit('test:end', {
      file: '/app/tests/multi.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      errors: [],
      title: { original: 'ok', expanded: 'ok' },
      meta: { file: '/app/tests/multi.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/multi.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })

    await emitter.emit('runner:import_error', {
      file: '/app/tests/multi.spec.ts',
      browserId: 'firefox-0',
      error: new Error('firefox module load failed'),
    })
    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(cacheSpy.recorded, [
      { filePath: '/app/tests/multi.spec.ts', hash: 'hash:/app/tests/multi.spec.ts', status: 'pass' },
      { filePath: '/app/tests/multi.spec.ts', hash: 'hash:/app/tests/multi.spec.ts', status: 'fail' },
    ])
  })

  await t.test('uses configured globalTimeout and triggers shutdown when exceeded', async (st) => {
    st.mock.method(console, 'error', () => {})
    st.mock.timers.enable({ apis: ['setTimeout'] })
    try {
      const { executor, getResolveCompletionCode, getShutdownCode, waitForShutdown, finishWaves } = createHarness({
        isWatchMode: false,
        globalTimeout: 5000,
        tierHold: true,
      })

      await executor.execute()
      assert.ok(executor.globalTimeout)

      st.mock.timers.tick(5000)
      await waitForShutdown

      assert.equal(getResolveCompletionCode(), 1)
      assert.equal(getShutdownCode(), 1)
      finishWaves()
    } finally {
      st.mock.timers.reset()
    }
  })

  await t.test('disables globalTimeout timer when configured as 0', async () => {
    const { executor, finishWaves, waitForShutdown } = createHarness({
      isWatchMode: false,
      globalTimeout: 0,
      tierHold: true,
    })

    await executor.execute()
    assert.equal(executor.globalTimeout, undefined)

    finishWaves()
    assert.equal(await waitForShutdown, 0)
  })
})
