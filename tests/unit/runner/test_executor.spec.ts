import test from 'node:test'
import assert from 'node:assert/strict'
import { TestExecutor } from '../../../src/runner/test_executor.js'
import type { Emitter } from '../../../src/testing/emitter.js'
import type { Orchestrator } from '../../../src/runner/orchestrator.js'
import type { NormalizedConfig } from '../../../src/runner/types.js'
import type { RunnerEvents } from '../../../src/types.js'

interface TestExecutorHarness {
  executor: TestExecutor
  getResolveCompletionCode: () => number | undefined
  getShutdownCode: () => number | undefined
  waitForShutdown: Promise<number>
  finishWaves: () => void
}

function createHarness(options: { globalTimeout?: number; tierHold?: boolean }): TestExecutorHarness {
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
    isFocusedRunning: (): boolean => false,
    clearEventBufferFor: (): void => {},
    createFilteredEmitter: (source: Emitter<RunnerEvents>): Emitter<RunnerEvents> => source,
    printWaitingMessage: (): void => {},
  }

  const orchestratorMock = {
    isWatchMode: false,
    isShuttingDown: false,
    browserNames: ['chromium'],
    serverUrl: 'http://localhost:5173/',
    config: {
      cwd: '/app',
      globalTimeout: options.globalTimeout ?? 120_000,
      filters: {},
      refiner: {
        add: () => {},
        matchAllTags: () => {},
      },
    } as unknown as NormalizedConfig,
    cliArgs: {},
    reporters: [],
    refinerFilters: [],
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
    getResolveCompletionCode: () => resolveCompletionCode,
    getShutdownCode: () => shutdownCode,
    waitForShutdown,
    finishWaves: () => resolveWaves?.(),
  }
}

test('TestExecutor', async (t) => {
  await t.test('uses configured globalTimeout and triggers shutdown when exceeded', async (st) => {
    st.mock.method(console, 'error', () => {})
    st.mock.timers.enable({ apis: ['setTimeout'] })
    try {
      const { executor, getResolveCompletionCode, getShutdownCode, waitForShutdown, finishWaves } = createHarness({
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
      globalTimeout: 0,
      tierHold: true,
    })

    await executor.execute()
    assert.equal(executor.globalTimeout, undefined)

    finishWaves()
    assert.equal(await waitForShutdown, 0)
  })
})
