import test from 'node:test'
import assert from 'node:assert/strict'
import type { ViteDevServer } from 'vite'
import { Telemetry } from '../../../src/runner/telemetry.js'
import { Emitter } from '../../../src/testing/emitter.js'
import type { Orchestrator } from '../../../src/runner/orchestrator.js'
import type { RunnerEvents } from '../../../src/types.js'

test('Telemetry.deserializeError', async (t) => {
  const fakeVite = {
    resolvedUrls: {
      local: ['http://localhost:5173/'],
      network: [],
    },
    config: {
      server: { port: 5173 },
    },
  } as unknown as ViteDevServer

  await t.test(
    'preserves non-Vite http(s) URLs in AssertionError messages while cleaning Vite stack URLs',
    async () => {
      const payload = {
        name: 'AssertionError',
        message: "expected undefined to equal 'http://localhost:8000/authorize'",
        actual: undefined,
        expected: 'http://localhost:8000/authorize',
        stack: [
          "AssertionError: expected undefined to equal 'http://localhost:8000/authorize'",
          '    at Object.executor (http://localhost:5173/@fs/app/tests/auth.spec.ts:12:5)',
          '    at http://localhost:5173/src/client.ts:8:3',
        ].join('\n'),
      }

      const err = (await Telemetry.deserializeError(payload, '/app', fakeVite)) as Error & { expected?: string }

      assert.equal(err.name, 'AssertionError')
      assert.equal(err.message, "expected undefined to equal 'http://localhost:8000/authorize'")
      assert.equal(err.expected, 'http://localhost:8000/authorize')
      assert.ok(err.stack?.includes("expected undefined to equal 'http://localhost:8000/authorize'"))
      assert.ok(err.stack?.includes('/app/tests/auth.spec.ts:12:5'))
      assert.ok(err.stack?.includes('/app/src/client.ts:8:3'))
      assert.ok(!err.stack?.includes('http://localhost:5173/'))
    }
  )

  await t.test('cleans Vite dev server origins and ?import queries while preserving unrelated ports', async () => {
    const payload = {
      name: 'TypeError',
      message:
        'Failed to fetch http://127.0.0.1:5173/tests/foo.spec.ts?import while calling https://api.example.com/v1/users and http://localhost:51730/health',
      stack: 'TypeError: error\n    at http://localhost:5173/tests/foo.spec.ts?import:1:1',
    }

    const err = (await Telemetry.deserializeError(payload, '/app', fakeVite)) as Error

    assert.equal(
      err.message,
      'Failed to fetch /tests/foo.spec.ts while calling https://api.example.com/v1/users and http://localhost:51730/health'
    )
    assert.ok(err.stack?.includes('/app/tests/foo.spec.ts'))
    assert.ok(!err.stack?.includes('?import'))
  })

  await t.test('preserves unrelated URLs when vite server instance is not provided', async () => {
    const payload = {
      name: 'AssertionError',
      message: "expected 'https://auth.example.com/callback' to equal 'http://localhost:8000/authorize'",
      stack: 'AssertionError: mismatch\n    at http://localhost:5173/@fs/app/tests/a.spec.ts:5:2',
    }

    const err = (await Telemetry.deserializeError(payload, '/app', undefined, 'http://localhost:5173/')) as Error

    assert.equal(err.message, "expected 'https://auth.example.com/callback' to equal 'http://localhost:8000/authorize'")
    assert.ok(err.stack?.includes('/app/tests/a.spec.ts:5:2'))
  })

  await t.test('does not strip config.server.port when Vite bound to an auto-incremented port', async () => {
    const autoIncrementedVite = {
      resolvedUrls: {
        local: ['http://localhost:5174/'],
        network: [],
      },
      config: {
        server: { port: 5173 },
      },
    } as unknown as ViteDevServer

    const payload = {
      name: 'AssertionError',
      message: "expected 'http://localhost:5173/api' to equal 'http://localhost:5173/v2'",
      stack: 'AssertionError\n    at http://localhost:5174/@fs/app/tests/api.spec.ts:9:3',
    }

    const err = (await Telemetry.deserializeError(payload, '/app', autoIncrementedVite)) as Error

    assert.equal(err.message, "expected 'http://localhost:5173/api' to equal 'http://localhost:5173/v2'")
    assert.ok(err.stack?.includes('/app/tests/api.spec.ts:9:3'))
  })

  await t.test('expands loopback aliases symmetrically and strips ?import:line:col without vite instance', async () => {
    const payload = {
      name: 'TypeError',
      message:
        'Failed loading http://[::1]:5173/tests/a.spec.ts?import:1:1 and http://localhost:5173/tests/b.spec.ts?import (api: https://api.example.com/v1?import=1)',
      stack: 'TypeError: error\n    at http://[::1]:5173/tests/a.spec.ts?import:12:4',
    }

    const err = (await Telemetry.deserializeError(payload, '/app', undefined, 'http://127.0.0.1:5173/')) as Error

    assert.equal(
      err.message,
      'Failed loading /tests/a.spec.ts:1:1 and /tests/b.spec.ts (api: https://api.example.com/v1?import=1)'
    )
    assert.ok(err.stack?.includes('/tests/a.spec.ts:12:4'))
    assert.ok(!err.stack?.includes('?import'))
  })

  await t.test('preserves non-Vite URLs containing :dd:dd (e.g. ISO timestamps) in stack header lines', async () => {
    const payload = {
      name: 'AssertionError',
      message: "expected 'https://api.example.com/events/2026-01-01T12:30:00' to equal 'x'",
      stack: [
        "AssertionError: expected 'https://api.example.com/events/2026-01-01T12:30:00' to equal 'x'",
        '    at Object.executor (http://localhost:5173/@fs/app/tests/ts.spec.ts:4:7)',
      ].join('\n'),
    }

    const err = (await Telemetry.deserializeError(payload, '/app', fakeVite)) as Error

    assert.ok(err.stack?.includes('https://api.example.com/events/2026-01-01T12:30:00'))
    assert.ok(err.stack?.includes('/app/tests/ts.spec.ts:4:7'))
  })

  await t.test(
    'preserves ?import on non-Vite URLs in stack header and external frames while stripping Vite frames',
    async () => {
      const payload = {
        name: 'AssertionError',
        message: "expected 'https://api.example.com/data?import' to equal 'x'",
        stack: [
          "AssertionError: expected 'https://api.example.com/data?import' to equal 'x'",
          '    at externalFn (https://cdn.example.com/sdk.js?import:12:34)',
          '    at http://localhost:5173/tests/foo.spec.ts?import:8:2',
        ].join('\n'),
      }

      const withVite = (await Telemetry.deserializeError(payload, '/app', fakeVite)) as Error
      assert.equal(withVite.message, "expected 'https://api.example.com/data?import' to equal 'x'")
      assert.ok(withVite.stack?.includes('https://api.example.com/data?import'))
      assert.ok(withVite.stack?.includes('https://cdn.example.com/sdk.js?import:12:34'))
      assert.ok(withVite.stack?.includes('/app/tests/foo.spec.ts:8:2'))

      const withoutVite = (await Telemetry.deserializeError(
        payload,
        '/app',
        undefined,
        'http://localhost:5173/'
      )) as Error
      assert.equal(withoutVite.message, "expected 'https://api.example.com/data?import' to equal 'x'")
      assert.ok(withoutVite.stack?.includes('https://api.example.com/data?import'))
      assert.ok(withoutVite.stack?.includes('https://cdn.example.com/sdk.js?import:12:34'))
      assert.ok(withoutVite.stack?.includes('/tests/foo.spec.ts:8:2'))
    }
  )

  await t.test(
    'strips standalone ?import on POSIX and Windows Firefox/WebKit stack lines while preserving header URLs',
    async () => {
      const payload = {
        name: 'AssertionError',
        message: "expected 'https://api.example.com/data?import' to equal 'x'",
        stack: [
          "AssertionError: expected 'https://api.example.com/data?import' to equal 'x'",
          'fn@/app/tests/a.spec.ts?import:1:1',
          'fn@C:\\app\\tests\\b.spec.ts?import:2:3',
        ].join('\n'),
      }

      const err = (await Telemetry.deserializeError(payload, '/app', undefined, 'http://localhost:5173/')) as Error
      const lines = err.stack?.split('\n') ?? []
      assert.equal(lines[0], "AssertionError: expected 'https://api.example.com/data?import' to equal 'x'")
      assert.equal(lines[1], 'fn@/app/tests/a.spec.ts:1:1')
      assert.equal(lines[2], 'fn@C:\\app\\tests\\b.spec.ts:2:3')
    }
  )

  await t.test('does not leave a synthetic Node.js stack when payload.stack is omitted', async () => {
    const payload = {
      name: 'AssertionError',
      message: 'something failed',
    }

    const err = (await Telemetry.deserializeError(payload, '/app', fakeVite)) as Error
    assert.equal(err.stack, undefined)
  })

  await t.test('handleLupaTelemetryEvent forwards deserialized AssertionError with intact URL', async () => {
    const emitter = new Emitter<RunnerEvents>()
    const emitted: RunnerEvents['test:end'][] = []
    emitter.on('test:end', (data) => {
      emitted.push(data)
    })

    const orchestratorMock = {
      config: { cwd: '/app' },
      serverManager: { vite: fakeVite },
      serverUrl: 'http://localhost:5173/',
      browserManager: undefined,
      activeNodeEmitter: emitter,
      exceptionsManager: { handleBrowserException: () => {} },
    } as unknown as Orchestrator

    const telemetry = new Telemetry(orchestratorMock)
    await telemetry.handleLupaTelemetryEvent({
      event: 'test:end',
      data: {
        file: '/app/tests/auth.spec.ts',
        browserId: 'chromium-0',
        hasError: true,
        title: { original: 'redirects', expanded: 'redirects' },
        meta: { file: '/app/tests/auth.spec.ts', suite: 'default' },
        duration: 10,
        isPinned: false,
        isSkipped: false,
        isTodo: false,
        isFailing: false,
        retryAttempt: 0,
        timeout: 2000,
        tags: [],
        errors: [
          {
            phase: 'test',
            error: {
              name: 'AssertionError',
              message: "expected undefined to equal 'http://localhost:8000/authorize'",
              stack: 'AssertionError\n    at http://localhost:5173/@fs/app/tests/auth.spec.ts:10:4',
            } as unknown as Error,
          },
        ],
      },
    })
    await telemetry.drainTelemetry()

    assert.equal(emitted.length, 1)
    assert.equal(emitted[0].errors[0].error.message, "expected undefined to equal 'http://localhost:8000/authorize'")
  })
})
