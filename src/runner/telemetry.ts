import type { ViteDevServer } from 'vite'
import type { RunnerEvents, TestError } from '../types.js'
import type { Orchestrator } from './orchestrator.js'
import { isStackFrameLine, transformBrowserStack } from './stack_transformer.js'

export type TelemetryPayload = {
  [K in keyof RunnerEvents]: { event: K; data: RunnerEvents[K] }
}[keyof RunnerEvents]

const LOOPBACK_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]'])

/**
 * Escapes special regular expression characters in a literal string.
 */
function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/**
 * Parses a URL string via the WHATWG URL parser and adds its origin plus symmetric loopback aliases
 * (`localhost`, `127.0.0.1`, `[::1]`) sharing the same scheme and port.
 */
function collectOriginVariants(urlStr: string, origins: Set<string>): void {
  try {
    const parsed = new URL(urlStr)
    origins.add(parsed.origin)
    if (LOOPBACK_HOSTS.has(parsed.hostname)) {
      const portSuffix = parsed.port ? `:${parsed.port}` : ''
      for (const host of LOOPBACK_HOSTS) {
        origins.add(`${parsed.protocol}//${host}${portSuffix}`)
      }
    }
  } catch {
    // Ignore malformed URLs
  }
}

/**
 * Collects all known origins served by the active Vite dev server.
 * Only falls back to `vite.config.server.port` when no bound server URL or socket port is available.
 */
function getViteOrigins(vite?: ViteDevServer, serverUrl?: string): string[] {
  const origins = new Set<string>()

  if (serverUrl) {
    collectOriginVariants(serverUrl, origins)
  }

  for (const url of vite?.resolvedUrls?.local ?? []) {
    collectOriginVariants(url, origins)
  }

  for (const url of vite?.resolvedUrls?.network ?? []) {
    collectOriginVariants(url, origins)
  }

  const protocol = vite?.config?.server?.https ? 'https:' : 'http:'
  const address = vite?.httpServer?.address()
  if (address && typeof address === 'object' && typeof address.port === 'number' && address.port > 0) {
    collectOriginVariants(`${protocol}//localhost:${address.port}`, origins)
  }

  if (origins.size === 0) {
    const configPort = vite?.config?.server?.port
    if (typeof configPort === 'number' && configPort > 0) {
      collectOriginVariants(`${protocol}//localhost:${configPort}`, origins)
    }
  }

  return Array.from(origins)
}

/**
 * Strips Vite dev server origins and `/@fs/` virtual path prefixes from error messages and stacks
 * while preserving unrelated `http(s)://` URLs (e.g. API URLs in assertion messages).
 */
function cleanViteStr(str: string, viteOrigins: string[], stripStandaloneImportQuery: boolean): string {
  if (typeof str !== 'string') return str

  let result = str
  for (const origin of viteOrigins) {
    const escaped = escapeRegExp(origin)
    result = result
      .replace(
        new RegExp(`${escaped}/(?:@fs/)?([^\\s)'"]*?)\\?import(?::undefined:undefined)?(?=$|[\\s)'":])`, 'g'),
        '/$1'
      )
      .replace(new RegExp(`${escaped}/@fs/`, 'g'), '/')
      .replace(new RegExp(`${escaped}/`, 'g'), '/')
  }

  // Always strip Vite's /@fs/ virtual prefix even when Vite server metadata is unavailable
  result = result
    .replace(/https?:\/\/[^/\s)'"]+\/@fs\/([^\s)'"]*?)\?import(?::undefined:undefined)?(?=$|[\s)'":])/g, '/$1')
    .replace(/https?:\/\/[^/\s)'"]+\/@fs\//g, '/')

  if (stripStandaloneImportQuery) {
    result = result
      .split('\n')
      .map((line) => {
        if (!isStackFrameLine(line) && !/@(?:\/|[A-Za-z]:[/\\])/.test(line)) {
          return line
        }
        return line.replace(
          /(https?:\/\/[^\s)'"]+)|\?import(?::undefined:undefined)?(?=$|[\s)'":])/g,
          (match, url: string | undefined) => (url ? match : '')
        )
      })
      .join('\n')
  }

  return result
}

/**
 * A class that specializes in receiving from the browser telemetry events
 * and forwarding them to the telemetry service.
 */
export class Telemetry {
  #orchestrator: Orchestrator
  #cwd: string
  #telemetryQueue: Promise<void> = Promise.resolve()

  constructor(orchestrator: Orchestrator) {
    this.#orchestrator = orchestrator
    this.#cwd = orchestrator.config.cwd || process.cwd()
    this.handleLupaTelemetryEvent = this.handleLupaTelemetryEvent.bind(this)
  }

  /**
   * Reconstructs an `Error` instance from a serialized browser error payload,
   * source-mapping stack traces and stripping only Vite dev server URLs.
   */
  public static async deserializeError<T>(
    errPayload: T,
    cwd: string,
    vite?: ViteDevServer,
    serverUrl?: string
  ): Promise<TestError | T> {
    if (!errPayload || typeof errPayload !== 'object' || errPayload instanceof Error) {
      return errPayload
    }

    const payload = errPayload as Record<string, unknown>
    if (typeof payload.message !== 'string' || !payload.message) {
      return errPayload
    }

    const viteOrigins = getViteOrigins(vite, serverUrl)
    const err = new Error()
    Object.assign(err, payload)
    err.name = typeof payload.name === 'string' && payload.name ? payload.name : 'Error'
    err.message = cleanViteStr(payload.message, viteOrigins, false)

    if (typeof payload.stack === 'string') {
      if (vite) {
        let stack = await transformBrowserStack(vite, cwd, payload.stack, viteOrigins)
        stack = cleanViteStr(stack, viteOrigins, true)
        // Rewrite the redundant import error stack frame to omit the duplicate message
        // and inject dummy line:col to prevent Japa printing ":undefined:undefined"
        stack = stack
          .replace(/at TypeError: Failed to fetch dynamically imported module: \/ \(([^)]+)\)/g, 'at ($1:1:1)')
          .replace(/\(fstests\//g, '(tests/')
        err.stack = stack
      } else {
        err.stack = cleanViteStr(payload.stack, viteOrigins, true)
      }
    } else {
      err.stack = undefined
    }

    return err
  }

  /**
   * Processes the telemetry event sent from the browser's WSS connection.
   * It prepares the data for the telemetry service by deserializing errors
   * and cleaning the stack traces. It then re-emits the event through the
   * orchestrator's telemetry service.
   *
   * This method must be called for every telemetry event sent from the browser.
   *
   * @param event The telemetry event to process
   */
  public async handleLupaTelemetryEvent(event: TelemetryPayload): Promise<void> {
    this.#telemetryQueue = this.#telemetryQueue.then(() => this.#processTelemetryEvent(event))
  }

  async #processTelemetryEvent({ event, data }: TelemetryPayload): Promise<void> {
    const vite = this.#orchestrator.serverManager?.vite
    const serverUrl = this.#orchestrator.serverUrl
    try {
      if (event === 'suite:start') {
        if (data?.browserId) {
          this.#orchestrator.browserManager?.markChunkAsStarted(data.browserId)
        }
      }

      if (event === 'test:start') {
        const chunkId = (data as { browserId?: string } | undefined)?.browserId
        if (chunkId) {
          this.#orchestrator.browserManager?.getCommandsHandler(chunkId)?.getNetwork().clearUnmatchedRequests()
        }
      }

      if (event === 'test:end') {
        const chunkId = (data as { browserId?: string } | undefined)?.browserId
        const commandsHandler = chunkId ? this.#orchestrator.browserManager?.getCommandsHandler(chunkId) : undefined
        const network = commandsHandler?.getNetwork()

        if (data.errors && data.errors.length) {
          for (const e of data.errors) {
            e.error = await Telemetry.deserializeError(e.error, this.#cwd, vite, serverUrl)
            if (
              e.error &&
              typeof e.error.message === 'string' &&
              e.error.message.toLowerCase().includes('timeout') &&
              network?.isMockingEnabled
            ) {
              const unmatched = network.getUnmatchedRequests()
              if (unmatched.length > 0 && !e.error.message.includes('Recent unmatched network requests')) {
                const formatted = unmatched.map((r) => `  • ${r.method} ${r.url}`).join('\n')
                e.error.message += `\n\nRecent unmatched network requests (${unmatched.length}):\n${formatted}`
              }
            }
          }
        }
      } else if (event === 'group:end' || event === 'suite:end') {
        if (data.errors && data.errors.length) {
          for (const e of data.errors) {
            e.error = await Telemetry.deserializeError(e.error, this.#cwd, vite, serverUrl)
          }
        }
      } else if (event === 'uncaught:exception') {
        if (data && data.error) {
          data.error = await Telemetry.deserializeError(data.error, this.#cwd, vite, serverUrl)
          const browserError = data.error instanceof Error ? data.error : new Error(String(data.error))
          this.#orchestrator.exceptionsManager.handleBrowserException(browserError, data.type || 'error')
          return
        }
      } else if (event === 'runner:import_error') {
        if (data && data.error) {
          data.error = await Telemetry.deserializeError(data.error, this.#cwd, vite, serverUrl)
        }
      }

      // Emit telemetry event to the orchestrator's active node emitter
      await this.#orchestrator.activeNodeEmitter?.emit(event, data)
    } catch (queueErr) {
      console.error('Lupa Telemetry parsing error:', queueErr)
    }
  }

  /**
   * Resolves when all queued telemetry events have been processed.
   * Must be awaited before ending the runner to ensure no events are lost.
   */
  drainTelemetry(): Promise<void> {
    return this.#telemetryQueue
  }
}
