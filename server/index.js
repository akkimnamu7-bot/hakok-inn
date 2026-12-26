import http from 'node:http'
import { WebSocketServer } from 'ws'
import { createEngine, GameError } from './engine.js'

const PORT = Number(process.env.PORT ?? 8787)
const ALLOWED_ORIGIN = process.env.ALLOWED_ORIGIN ?? '*'
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

function parseConfigFromEnv() {
  const overrides = {}
  if (process.env.NIGHT_ENABLED != null) {
    overrides.night_enabled = process.env.NIGHT_ENABLED !== 'false'
  }
  for (const [envKey, cfgKey] of [
    ['MIN_PLAYERS', 'min_players'],
    ['MAX_PLAYERS', 'max_players'],
    ['SPEAK_SEC', 'speak_sec'],
    ['VOTE_SEC', 'vote_sec'],
    ['NIGHT_SEC', 'night_sec'],
  ]) {
    const n = Number(process.env[envKey])
    if (Number.isFinite(n) && n > 0) overrides[cfgKey] = n
  }
  return overrides
}

export function createAppServer(configOverrides = {}) {
  const sockets = new Set()

  function broadcastChanged(version) {
    const msg = JSON.stringify({ event: 'changed', version })
    for (const ws of sockets) {
      if (ws.readyState === 1) ws.send(msg)
    }
  }

  const engine = createEngine({ ...parseConfigFromEnv(), ...configOverrides }, { onChange: broadcastChanged })

  function setCors(res, req) {
    const origin = ALLOWED_ORIGIN === '*' ? (req.headers.origin ?? '*') : ALLOWED_ORIGIN
    res.setHeader('Access-Control-Allow-Origin', origin)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Player-Id')
    res.setHeader('Vary', 'Origin')
  }

  function sendJson(res, status, data) {
    const body = JSON.stringify(data)
    res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(body)
  }

  function readBody(req) {
    return new Promise((resolve, reject) => {
      let buf = ''
      req.on('data', chunk => {
        buf += chunk
        if (buf.length > 16 * 1024) {
          req.destroy()
          reject(new GameError('요청이 너무 큽니다.'))
        }
      })
      req.on('end', () => {
        if (!buf) return resolve({})
        try {
          resolve(JSON.parse(buf))
        } catch {
          reject(new GameError('잘못된 요청 형식입니다.'))
        }
      })
      req.on('error', reject)
    })
  }

  const server = http.createServer(async (req, res) => {
    setCors(res, req)
    if (req.method === 'OPTIONS') {
      res.writeHead(204)
      res.end()
      return
    }

    const url = new URL(req.url ?? '/', 'http://localhost')

    if (req.method === 'GET' && (url.pathname === '/' || url.pathname === '/healthz' || url.pathname === '/api/ping')) {
      return sendJson(res, 200, { ok: true, status: engine.gamePing() })
    }

    if (req.method !== 'POST' || !url.pathname.startsWith('/api/')) {
      return sendJson(res, 404, { error: 'Not found' })
    }

    const uid = String(req.headers['x-player-id'] ?? '').trim()
    if (!UUID_RE.test(uid)) {
      return sendJson(res, 401, { error: '로그인 정보가 없습니다. 새로고침해 주십시오.' })
    }

    try {
      const body = await readBody(req)
      switch (url.pathname) {
        case '/api/game_state':
          return sendJson(res, 200, engine.gameState(uid, body.p_version ?? null))
        case '/api/game_join':
          engine.gameJoin(uid, body.p_name)
          return sendJson(res, 200, { ok: true })
        case '/api/game_leave':
          engine.gameLeave(uid)
          return sendJson(res, 200, { ok: true })
        case '/api/game_start':
          engine.gameStart(uid)
          return sendJson(res, 200, { ok: true })
        case '/api/game_say':
          engine.gameSay(uid, body.p_text)
          return sendJson(res, 200, { ok: true })
        case '/api/game_pick':
          engine.gamePick(uid, body.p_seat)
          return sendJson(res, 200, { ok: true })
        default:
          return sendJson(res, 404, { error: 'Not found' })
      }
    } catch (err) {
      if (err instanceof GameError) {
        return sendJson(res, err.statusCode, { error: err.message, code: 'P0001' })
      }
      console.error(err)
      return sendJson(res, 500, { error: '서버 오류가 발생했습니다.' })
    }
  })

  const wss = new WebSocketServer({ server, path: '/ws' })
  wss.on('connection', ws => {
    sockets.add(ws)
    ws.on('close', () => sockets.delete(ws))
    ws.on('error', () => sockets.delete(ws))
  })

  const ticker = setInterval(() => engine.tick(), 1000)
  ticker.unref?.()

  return {
    server,
    wss,
    engine,
    close() {
      clearInterval(ticker)
      for (const ws of sockets) ws.close()
      wss.close()
      return new Promise(resolve => server.close(resolve))
    },
  }
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const { server } = createAppServer()
  server.listen(PORT, '0.0.0.0', () => {
    console.log(`학옥 여관 server listening on :${PORT}`)
  })
}
