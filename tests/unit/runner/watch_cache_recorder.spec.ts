import test from 'node:test'
import assert from 'node:assert/strict'
import { WatchCacheRecorder } from '../../../src/runner/watch_cache_recorder.js'
import { TestCache } from '../../../src/runner/test_cache.js'
import { Emitter } from '../../../src/testing/emitter.js'
import type { RunnerEvents } from '../../../src/types.js'

test('WatchCacheRecorder', async (t) => {
  await t.test('deduplicates concurrent computeFileHashAsync calls across multiple browsers', async () => {
    let resolveHash: ((hash: string) => void) | undefined
    let markHashStarted: (() => void) | undefined
    const hashStarted = new Promise<void>((resolve) => {
      markHashStarted = resolve
    })
    const computeCalls: string[] = []
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      computeFileHashAsync(filePath: string): Promise<string> {
        computeCalls.push(filePath)
        markHashStarted?.()
        return new Promise<string>((resolve) => {
          resolveHash = resolve
        })
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    const p1 = emitter.emit('file:end', {
      file: '/app/tests/concurrent.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    const p2 = emitter.emit('file:end', {
      file: '/app/tests/concurrent.spec.ts',
      browserId: 'firefox-0',
      groups: 0,
      tests: 1,
    })

    await hashStarted
    assert.equal(computeCalls.length, 1)
    assert.ok(resolveHash)
    resolveHash('digest-123')
    await Promise.all([p1, p2])

    assert.equal(computeCalls.length, 1)
    assert.equal(recorded.length, 2)
    assert.deepEqual(recorded[0], {
      filePath: '/app/tests/concurrent.spec.ts',
      hash: 'digest-123',
      status: 'pass',
    })
  })

  await t.test('evicts failed hash promise so a subsequent retry succeeds', async () => {
    let attempt = 0
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      async computeFileHashAsync(): Promise<string> {
        attempt++
        if (attempt === 1) {
          throw new Error('transient read error')
        }
        return 'recovered-hash'
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    await emitter.emit('file:end', {
      file: '/app/tests/retry.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    assert.equal(recorded.length, 0)

    await emitter.emit('runner:end', { hasError: false })
    assert.equal(attempt, 2)
    assert.deepEqual(recorded, [{ filePath: '/app/tests/retry.spec.ts', hash: 'recovered-hash', status: 'pass' }])
  })

  await t.test('ignores events while isReplaying returns true', async () => {
    let replaying = true
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      async computeFileHashAsync(filePath: string): Promise<string> {
        return `hash:${filePath}`
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(
      testCacheMock,
      () => undefined,
      () => replaying
    )
    recorder.attach(emitter)

    await emitter.emit('test:end', {
      file: '/app/tests/replayed.spec.ts',
      browserId: 'chromium-0',
      hasError: true,
      errors: [],
      title: { original: 't', expanded: 't' },
      meta: { file: '/app/tests/replayed.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/replayed.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    await emitter.emit('runner:end', { hasError: true })

    assert.equal(recorded.length, 0)

    replaying = false
    await emitter.emit('file:end', {
      file: '/app/tests/live.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    assert.deepEqual(recorded, [
      { filePath: '/app/tests/live.spec.ts', hash: 'hash:/app/tests/live.spec.ts', status: 'pass' },
    ])
  })

  await t.test('upgrades cached pass to fail at runner:end on late group:end or import_error', async () => {
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      async computeFileHashAsync(filePath: string): Promise<string> {
        return `hash:${filePath}`
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    await emitter.emit('file:end', {
      file: '/app/tests/a.spec.ts',
      browserId: 'chromium-0',
      groups: 1,
      tests: 1,
    })
    await emitter.emit('group:end', {
      title: 'teardown failure',
      file: '/app/tests/a.spec.ts',
      browserId: 'firefox-0',
      hasError: true,
      errors: [],
      meta: { file: '/app/tests/a.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['group:end'])
    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(recorded, [
      { filePath: '/app/tests/a.spec.ts', hash: 'hash:/app/tests/a.spec.ts', status: 'pass' },
      { filePath: '/app/tests/a.spec.ts', hash: 'hash:/app/tests/a.spec.ts', status: 'fail' },
    ])
  })

  await t.test('does not cache incomplete files as pass when runner:end fires without file:end', async () => {
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      async computeFileHashAsync(filePath: string): Promise<string> {
        return `hash:${filePath}`
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    await emitter.emit('test:end', {
      file: '/app/tests/aborted-pass.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      errors: [],
      title: { original: 't1', expanded: 't1' },
      meta: { file: '/app/tests/aborted-pass.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('group:end', {
      title: 'G1',
      file: '/app/tests/aborted-pass.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      errors: [],
      meta: { file: '/app/tests/aborted-pass.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['group:end'])
    await emitter.emit('test:end', {
      file: '/app/tests/aborted-fail.spec.ts',
      browserId: 'chromium-0',
      hasError: true,
      errors: [],
      title: { original: 't2', expanded: 't2' },
      meta: { file: '/app/tests/aborted-fail.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(recorded, [
      { filePath: '/app/tests/aborted-fail.spec.ts', hash: 'hash:/app/tests/aborted-fail.spec.ts', status: 'fail' },
    ])
  })

  await t.test('does not overwrite passing suite files when suite:end hasError has empty errors', async () => {
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      async computeFileHashAsync(filePath: string): Promise<string> {
        return `hash:${filePath}`
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
      invalidate(): void {},
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    await emitter.emit('file:end', {
      file: '/app/tests/suite-pass.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    await emitter.emit('test:end', {
      file: '/app/tests/suite-fail.spec.ts',
      browserId: 'chromium-0',
      hasError: true,
      errors: [],
      title: { original: 't1', expanded: 't1' },
      meta: { file: '/app/tests/suite-fail.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/suite-fail.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    await emitter.emit('suite:end', {
      name: 'default',
      hasError: true,
      errors: [],
      files: ['/app/tests/suite-pass.spec.ts', '/app/tests/suite-fail.spec.ts'],
    } as unknown as RunnerEvents['suite:end'])
    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(recorded, [
      { filePath: '/app/tests/suite-pass.spec.ts', hash: 'hash:/app/tests/suite-pass.spec.ts', status: 'pass' },
      { filePath: '/app/tests/suite-fail.spec.ts', hash: 'hash:/app/tests/suite-fail.spec.ts', status: 'fail' },
    ])
  })

  await t.test('marks suite files as fail when suite:end reports suite hook errors', async () => {
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []

    const testCacheMock = {
      async computeFileHashAsync(filePath: string): Promise<string> {
        return `hash:${filePath}`
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
      invalidate(): void {},
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    await emitter.emit('file:end', {
      file: '/app/tests/suite-a.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    await emitter.emit('suite:end', {
      name: 'default',
      hasError: true,
      errors: [{ phase: 'teardown', error: new Error('suite teardown failed') }],
      files: ['/app/tests/suite-a.spec.ts', '/app/tests/suite-b.spec.ts'],
    } as unknown as RunnerEvents['suite:end'])
    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(recorded, [
      { filePath: '/app/tests/suite-a.spec.ts', hash: 'hash:/app/tests/suite-a.spec.ts', status: 'pass' },
      { filePath: '/app/tests/suite-a.spec.ts', hash: 'hash:/app/tests/suite-a.spec.ts', status: 'fail' },
      { filePath: '/app/tests/suite-b.spec.ts', hash: 'hash:/app/tests/suite-b.spec.ts', status: 'fail' },
    ])
  })

  await t.test('does not cache bail-skipped files as pass and invalidates prior browser passes', async () => {
    const recorded: { filePath: string; hash: string; status: 'pass' | 'fail' }[] = []
    const invalidated: string[] = []

    const testCacheMock = {
      async computeFileHashAsync(filePath: string): Promise<string> {
        return `hash:${filePath}`
      },
      recordResult(filePath: string, hash: string, status: 'pass' | 'fail'): void {
        recorded.push({ filePath, hash, status })
      },
      invalidate(filePath: string): void {
        invalidated.push(filePath)
      },
    } as unknown as TestCache

    const emitter = new Emitter<RunnerEvents>()
    const recorder = new WatchCacheRecorder(testCacheMock, () => undefined)
    recorder.attach(emitter)

    // File skipped completely due to --bail must never be recorded as pass
    await emitter.emit('test:end', {
      file: '/app/tests/bail-skipped.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      isSkipped: true,
      skipReason: 'Skipped due to bail mode',
      errors: [],
      title: { original: 't1', expanded: 't1' },
      meta: { file: '/app/tests/bail-skipped.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/bail-skipped.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })

    // File passed in browser 1, then bail-skipped in browser 2 -> invalidate prior pass
    await emitter.emit('file:end', {
      file: '/app/tests/multi-browser-bail.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 1,
    })
    await emitter.emit('test:end', {
      file: '/app/tests/multi-browser-bail.spec.ts',
      browserId: 'firefox-0',
      hasError: false,
      isSkipped: true,
      skipReason: 'Skipped due to bail mode',
      errors: [],
      title: { original: 't2', expanded: 't2' },
      meta: { file: '/app/tests/multi-browser-bail.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/multi-browser-bail.spec.ts',
      browserId: 'firefox-0',
      groups: 0,
      tests: 1,
    })

    // File that failed a test before a subsequent test was bail-skipped must still be recorded as fail
    await emitter.emit('test:end', {
      file: '/app/tests/fail-then-bail.spec.ts',
      browserId: 'chromium-0',
      hasError: true,
      errors: [],
      title: { original: 't3', expanded: 't3' },
      meta: { file: '/app/tests/fail-then-bail.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('test:end', {
      file: '/app/tests/fail-then-bail.spec.ts',
      browserId: 'chromium-0',
      hasError: false,
      isSkipped: true,
      skipReason: 'Skipped due to bail mode',
      errors: [],
      title: { original: 't4', expanded: 't4' },
      meta: { file: '/app/tests/fail-then-bail.spec.ts', suite: 'default' },
    } as unknown as RunnerEvents['test:end'])
    await emitter.emit('file:end', {
      file: '/app/tests/fail-then-bail.spec.ts',
      browserId: 'chromium-0',
      groups: 0,
      tests: 2,
    })

    await emitter.emit('runner:end', { hasError: true })

    assert.deepEqual(recorded, [
      {
        filePath: '/app/tests/multi-browser-bail.spec.ts',
        hash: 'hash:/app/tests/multi-browser-bail.spec.ts',
        status: 'pass',
      },
      {
        filePath: '/app/tests/fail-then-bail.spec.ts',
        hash: 'hash:/app/tests/fail-then-bail.spec.ts',
        status: 'fail',
      },
    ])
    assert.deepEqual(invalidated, ['/app/tests/multi-browser-bail.spec.ts'])
  })
})
