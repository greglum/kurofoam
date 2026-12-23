import { execFileSync, spawn } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { createServer } from 'node:http'
import { homedir } from 'node:os'
import { extname, join, resolve } from 'node:path'

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
}

export function findChromeBinary() {
  if (process.env.CHROME_PATH && existsSync(process.env.CHROME_PATH)) {
    return process.env.CHROME_PATH
  }
  const cacheRoots = [
    join(homedir(), 'Library', 'Caches', 'ms-playwright'),
    join(homedir(), '.cache', 'ms-playwright'),
  ]
  const archSubpaths = [
    'chrome-headless-shell-mac-arm64/chrome-headless-shell',
    'chrome-headless-shell-mac-x64/chrome-headless-shell',
    'chrome-headless-shell-linux64/chrome-headless-shell',
    'chrome-headless-shell-linux/chrome-headless-shell',
  ]
  for (const root of cacheRoots) {
    if (!existsSync(root)) continue
    const dirs = readdirSync(root)
      .filter((d) => d.startsWith('chromium_headless_shell-'))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }))
    for (const dir of dirs) {
      for (const sub of archSubpaths) {
        const candidate = join(root, dir, sub)
        if (existsSync(candidate)) return candidate
      }
    }
  }
  for (const bin of ['chromium', 'chromium-browser']) {
    try {
      const found = execFileSync('which', [bin], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
      if (found && existsSync(found)) return found
    } catch {
      // Binary not present on PATH.
    }
  }
  return null
}

function collectStaticFiles(rootDir, allowDirs) {
  const files = new Map()
  const walk = (absDir, relPrefix) => {
    let entries
    try {
      entries = readdirSync(absDir, { withFileTypes: true })
    } catch (err) {
      if (err && err.code === 'ENOENT') return
      throw err
    }
    for (const entry of entries) {
      const abs = join(absDir, entry.name)
      const rel = `${relPrefix}/${entry.name}`
      if (entry.isDirectory()) {
        walk(abs, rel)
      } else if (entry.isFile()) {
        files.set(rel, {
          contentType: MIME[extname(entry.name)] || 'application/octet-stream',
          body: readFileSync(abs),
        })
      }
    }
  }
  for (const dir of allowDirs) {
    walk(resolve(rootDir, dir), `/${dir}`)
  }
  return files
}

export function startStaticServer(rootDir) {
  const staticFiles = collectStaticFiles(rootDir, ['specimen', 'web', 'font', 'tokens/dist'])
  return new Promise((resolveServer, reject) => {
    const server = createServer((req, res) => {
      const reqPath = (req.url || '/').split('?')[0]
      const key = reqPath === '/' ? '/specimen/index.html' : reqPath
      const asset = staticFiles.get(key)
      if (!asset) {
        res.writeHead(404).end('Not found')
        return
      }
      res.writeHead(200, { 'content-type': asset.contentType })
      res.end(asset.body)
    })
    server.on('error', reject)
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address()
      resolveServer({ server, baseUrl: `http://127.0.0.1:${addr.port}` })
    })
  })
}

const TIMEOUT_MS = 30_000

async function waitForCdp(stderrChunks, child) {
  const deadline = Date.now() + TIMEOUT_MS
  while (Date.now() < deadline) {
    if (child.exitCode !== null || child.signalCode !== null) {
      throw new Error(`Chromium exited early (${child.exitCode ?? child.signalCode}): ${stderrChunks.join('')}`)
    }
    const match = stderrChunks.join('').match(/DevTools listening on (ws:\/\/[^\s]+)/)
    if (match) return match[1]
    await new Promise((r) => setTimeout(r, 50))
  }
  throw new Error(`Timed out waiting for Chromium DevTools URL. stderr: ${stderrChunks.join('')}`)
}

export class CdpClient {
  constructor(ws, sendTimeoutMs = TIMEOUT_MS) {
    this.ws = ws
    this.sendTimeoutMs = sendTimeoutMs
    this.nextId = 1
    this.pending = new Map()
    this.events = []
    ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data))
      if (msg.id !== undefined) {
        const entry = this.pending.get(msg.id)
        if (entry) {
          if (msg.error) entry.reject(new Error(msg.error.message))
          else entry.resolve(msg.result)
        }
      } else {
        this.events.push(msg)
      }
    })
    ws.addEventListener('close', () => {
      for (const entry of [...this.pending.values()]) entry.reject(new Error('Chromium closed the DevTools connection'))
    })
  }

  send(method, params = {}) {
    const id = this.nextId++
    return new Promise((resolveSend, reject) => {
      if (this.ws.readyState !== WebSocket.OPEN) throw new Error(`${method}: the DevTools connection is closed`)
      // Sent first, so a throw here rejects before a timer or a pending entry exists.
      this.ws.send(JSON.stringify({ id, method, params }))
      const settle = (done) => (value) => {
        clearTimeout(timer)
        this.pending.delete(id)
        done(value)
      }
      const entry = { resolve: settle(resolveSend), reject: settle(reject) }
      const timer = setTimeout(() => entry.reject(new Error(`${method} timed out after ${this.sendTimeoutMs}ms`)), this.sendTimeoutMs)
      this.pending.set(id, entry)
    })
  }

  async evalExpr(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    })
    if (res.exceptionDetails) {
      throw new Error(`Browser eval error: ${JSON.stringify(res.exceptionDetails)}`)
    }
    return res.result?.value
  }
}

export async function launchPageCdp(chromeBinary, userDataDir) {
  const stderrChunks = []
  const child = spawn(
    chromeBinary,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--no-first-run',
      '--remote-debugging-port=0',
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'ignore', 'pipe'] },
  )
  child.stderr.on('data', (d) => stderrChunks.push(d.toString()))
  // A binary that cannot start has no exit event. Without a listener its error would crash the run.
  child.once('error', (error) => stderrChunks.push(String(error)))
  try {
    const browserWsUrl = await waitForCdp(stderrChunks, child)
    const listUrl = browserWsUrl.replace('ws://', 'http://').replace(/\/devtools\/browser\/.*/, '/json/list')
    const targets = await (await fetch(listUrl, { signal: AbortSignal.timeout(TIMEOUT_MS) })).json()
    const pageTarget = targets.find((t) => t.type === 'page') ?? targets[0]
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error('No page CDP target found')
    }
    const ws = new WebSocket(pageTarget.webSocketDebuggerUrl)
    await new Promise((res, rej) => {
      ws.addEventListener('open', res, { once: true })
      ws.addEventListener('error', rej, { once: true })
      // A browser that accepts the connection and then stalls must not hang the run.
      setTimeout(() => rej(new Error('Timed out opening the DevTools connection')), TIMEOUT_MS).unref()
    })
    return { child, ws, cdp: new CdpClient(ws) }
  } catch (err) {
    // The caller never receives the child when startup fails, so stop it here.
    child.kill('SIGKILL')
    throw err
  }
}
