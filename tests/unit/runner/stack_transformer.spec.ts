import { test } from 'node:test'
import assert from 'node:assert'
import type { ViteDevServer } from 'vite'
import { transformBrowserStack } from '../../../src/runner/stack_transformer.js'

const emptyVite = {} as unknown as ViteDevServer

test('StackTransformer', async (t) => {
  await t.test('filters framework internal files', async () => {
    const stack = `Error: foo
    at Test.run (http://localhost:3000/src/testing/test/main.ts:10:1)
    at Object.test (http://localhost:3000/src/assert/assert.ts:20:2)
    at run (http://localhost:3000/@fs/home/user/app.spec.ts:50:10)`

    const transformed = await transformBrowserStack(emptyVite, '/home/user', stack)
    const lines = transformed.split('\n')
    assert.strictEqual(lines.length, 2)
    assert.match(lines[0], /Error: foo/)
    assert.match(lines[1], /\/home\/user\/app\.spec\.ts:50:10/)
  })

  await t.test('resolves /@fs/ prefixed absolute paths', async () => {
    const stack = `Error: foo
    at myFunc (http://localhost:3000/@fs/absolute/path/file.spec.ts:10:15)`
    const transformed = await transformBrowserStack(emptyVite, '/cwd', stack)
    assert.match(transformed, /\/absolute\/path\/file\.spec\.ts:10:15/)
  })

  await t.test('resolves /@fs prefixed relative paths', async () => {
    const stack = `Error: foo
    at myFunc (http://localhost:3000/@fsrelative/path/file.spec.ts:10:15)`
    const transformed = await transformBrowserStack(emptyVite, '/cwd', stack)
    assert.match(transformed, /\/cwd\/relative\/path\/file\.spec\.ts:10:15/)
  })

  await t.test('resolves normal relative prefixed paths', async () => {
    const stack = `Error: foo
    at myFunc (http://localhost:3000/relative/path/file.spec.ts:10:15)`
    const transformed = await transformBrowserStack(emptyVite, '/cwd', stack)
    assert.match(transformed, /\/cwd\/relative\/path\/file\.spec\.ts:10:15/)
  })

  await t.test('ignores lines without at prefix', async () => {
    const stack = `Error: foo\nSome description`
    const transformed = await transformBrowserStack(emptyVite, '/cwd', stack)
    assert.strictEqual(transformed, stack)
  })

  await t.test('preserves non-stack-frame error header lines containing URLs with :dd:dd', async () => {
    const stack = [
      "AssertionError: expected 'https://api.example.com/events/2026-01-01T12:30:00' to equal 'x'",
      '    at myFunc (http://localhost:3000/@fs/app/tests/a.spec.ts:10:15)',
    ].join('\n')

    const transformed = await transformBrowserStack(emptyVite, '/app', stack, ['http://localhost:3000'])
    const lines = transformed.split('\n')
    assert.strictEqual(
      lines[0],
      "AssertionError: expected 'https://api.example.com/events/2026-01-01T12:30:00' to equal 'x'"
    )
    assert.match(lines[1], /\/app\/tests\/a\.spec\.ts:10:15/)
  })

  await t.test('preserves non-Vite origin stack frames when viteOrigins is provided', async () => {
    const stack = [
      'Error: boom',
      '    at externalFn (https://cdn.example.com/sdk.js:12:34)',
      '    at localFn (http://localhost:5173/src/app.ts:5:2)',
    ].join('\n')

    const transformed = await transformBrowserStack(emptyVite, '/app', stack, ['http://localhost:5173'])
    const lines = transformed.split('\n')
    assert.strictEqual(lines[1], '    at externalFn (https://cdn.example.com/sdk.js:12:34)')
    assert.match(lines[2], /\/app\/src\/app\.ts:5:2/)
  })
})
