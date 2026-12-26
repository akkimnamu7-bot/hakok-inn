import '@fontsource/gowun-batang/400.css'
import '@fontsource/gowun-batang/700.css'
import './style.css'

const POLL_MS = 5000 // 실시간 신호를 놓쳤을 때의 보완이자 접속 유지 신호
const ROLE = { mafia: '마피아', citizen: '시민' }
const $ = id => document.getElementById(id)
const show = (id, on) => { $(id).hidden = !on }

let serverUrl = '', playerId = '', ws = null, wsTimer = null
let s = {}, skew = 0, seenMessage = 0, roleHidden = false, loading = null, again = false, failures = 0

function el(tag, cls, text) {
  const n = document.createElement(tag)
  if (cls) n.className = cls
  if (text != null) n.textContent = text // 사용자 입력은 항상 textContent 로만 넣습니다.
  return n
}

let toastTimer
function toast(text) {
  $('toast').textContent = text
  show('toast', true)
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => show('toast', false), 4000)
}

function getOrCreatePlayerId() {
  let id = localStorage.getItem('hakok-uid')
  if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
    id = crypto.randomUUID
      ? crypto.randomUUID()
      : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
          const r = (Math.random() * 16) | 0
          return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16)
        })
    localStorage.setItem('hakok-uid', id)
  }
  return id
}

// ---------------------------------------------------------------- 통신
async function apiPost(fn, body = {}) {
  const res = await fetch(`${serverUrl}/api/${fn}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Player-Id': playerId,
    },
    body: JSON.stringify(body),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const err = new Error(data.error || '요청을 보내지 못했습니다.')
    err.code = data.code
    err.status = res.status
    throw err
  }
  return data
}

async function refresh() {
  if (loading) { again = true; return loading }
  loading = (async () => {
    do {
      again = false
      try {
        const data = await apiPost('game_state', { p_version: s.version ?? null })
        failures = 0
        show('offline', false)
        skew = new Date(data.now) - Date.now()
        if (!data.unchanged) { s = data; render() }
      } catch {
        if (++failures >= 2 && s.version) show('offline', true)
        break
      }
    } while (again)
  })()
  await loading
  loading = null
}

async function call(fn, args) {
  try {
    await apiPost(fn, args)
    await refresh()
    return true
  } catch (err) {
    toast(err.code === 'P0001' ? err.message : '요청을 보내지 못했습니다. 다시 시도해 주십시오.')
    await refresh()
    return false
  }
}

async function guard(button, work) {
  if (button.disabled) return
  button.disabled = true
  try { await work() } finally { button.disabled = false }
}

function connectWs() {
  if (ws && (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING)) return
  const wsUrl = serverUrl.replace(/^http/, 'ws') + '/ws'
  try {
    ws = new WebSocket(wsUrl)
    ws.addEventListener('open', () => { refresh() })
    ws.addEventListener('message', e => {
      try {
        const msg = JSON.parse(e.data)
        if (msg?.event === 'changed' && msg.version !== s.version) refresh()
      } catch {}
    })
    ws.addEventListener('close', () => {
      clearTimeout(wsTimer)
      wsTimer = setTimeout(connectWs, 3000)
    })
    ws.addEventListener('error', () => { ws?.close() })
  } catch {
    clearTimeout(wsTimer)
    wsTimer = setTimeout(connectWs, 3000)
  }
}

// ---------------------------------------------------------------- 화면
function render() {
  const inGame = !!s.me?.in_game
  show('loading', false)
  show('entry', !s.me)
  show('lobby', !!s.me && !inGame)
  show('game', inGame)
  if (!s.me) renderEntry()
  else if (!inGame) renderLobby()
  else renderGame()
  if (!inGame) { seenMessage = 0; $('log').replaceChildren(); $('text').value = '' }
  syncPhaseFx()
}

// ---------------------------------------------------------------- 단계 전환 연출 (페이드 전환 · 상태 배지)
const MOOD_TITLE = {
  lobby: '숙박부', intro: '여관에 도착했습니다', speak: '낮', vote: '지목',
  verdict: '결과', night: '밤', dawn: '새벽', ended: '게임 종료',
}
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)')
let seenMood = null, curtainTimer = null

function currentMood() {
  if (!s.me) return 'entry'
  if (!s.me.in_game) return 'lobby'
  return s.phase
}

function syncPhaseFx() {
  const mood = currentMood()
  document.body.dataset.mood = mood
  $('phase').dataset.mood = mood
  const lobby = $('lobby-badge'), lobbyText = lobby.querySelector('.phase-text')
  const playing = !['lobby', 'ended'].includes(s.phase)
  lobby.dataset.mood = playing ? s.phase : 'lobby'
  lobbyText.textContent = playing ? `진행 중 · ${MOOD_TITLE[s.phase] ?? ''}` : s.phase === 'ended' ? '게임 종료' : '로비'

  if (seenMood === mood) return
  const first = seenMood === null
  seenMood = mood
  if (first || mood === 'entry') return

  for (const badge of document.querySelectorAll('.status-badge')) {
    badge.classList.remove('just-changed')
    void badge.offsetWidth
    badge.classList.add('just-changed')
  }
  if (reducedMotion.matches) return
  const curtain = $('phase-curtain')
  curtain.dataset.mood = mood
  curtain.classList.toggle('strong', mood === 'night' || mood === 'dawn')
  $('phase-curtain-title').textContent = MOOD_TITLE[mood] ?? ''
  curtain.classList.remove('on')
  void curtain.offsetWidth
  curtain.classList.add('on')
  clearTimeout(curtainTimer)
  curtainTimer = setTimeout(() => curtain.classList.remove('on'), mood === 'night' || mood === 'dawn' ? 1850 : 1150)
}

function renderEntry() {
  $('entry-info').textContent = s.humans >= s.max_players ? '지금은 정원이 찼습니다.'
    : s.phase === 'lobby' ? `${s.humans}명이 기다리고 있습니다.`
    : '게임이 진행 중입니다. 입장하면 다음 판을 기다립니다.'
}

function renderLobby() {
  const playing = !['lobby', 'ended'].includes(s.phase)
  $('lobby-info').textContent = playing ? '게임이 진행 중입니다. 끝나면 다음 판에 참여할 수 있습니다.'
    : s.can_start ? `${s.humans}명이 모였습니다. 누구나 시작할 수 있습니다.`
    : `${s.humans}명이 모였습니다. ${s.min_players - s.humans}명이 더 오면 시작할 수 있습니다.`
  $('guests').replaceChildren(...s.waiting.map(name => el('li', '', name)))
  show('start', s.can_start)
}

function renderGame() {
  const { me, phase, players } = s
  const at = seat => players.find(p => p.seat === seat)
  const speaker = at(s.speaker), myTurn = phase === 'speak' && s.speaker === me.seat && me.alive
  $('game').dataset.phase = phase

  $('phase-text').textContent = {
    intro: '여관에 도착했습니다', speak: `${s.day}일째 낮, ${s.round}번째 바퀴`, vote: `${s.day}일째 지목`,
    verdict: `${s.day}일째 결과`, night: `${s.day}일째 밤`, dawn: '새벽', ended: `${ROLE[s.winner]} 승리`,
  }[phase]
  $('hint').textContent = {
    intro: '신분 패를 확인하십시오', speak: speaker ? (myTurn ? '내 발언 차례' : `${speaker.alias} 님의 발언 차례`) : '',
    vote: '모두 지목하면 바로 개표합니다', night: '마피아가 움직이는 시간',
    ended: '게임이 끝났습니다',
  }[phase] ?? ''

  $('card-alias').textContent = me.alias
  renderRole()

  $('roster').replaceChildren(...players.map(p => {
    const li = el('li', [p.seat === s.speaker && 'turn', !p.alive && 'dead'].filter(Boolean).join(' '))
    li.append(el('span', 'who', p.alias))
    if (p.seat === me.seat) li.append(el('small', '', '나'))
    if (p.bot) li.append(el('small', '', '대역'))
    if (!p.alive) li.append(el('small', '', '탈락'))
    if (p.role && p.seat !== me.seat && (!p.alive || phase === 'ended' || !roleHidden)) li.append(el('small', p.role, ROLE[p.role]))
    return li
  }))

  const log = $('log')
  if (seenMessage && !s.messages.some(m => m.id === seenMessage)) { log.replaceChildren(); seenMessage = 0 }
  const isNew = s.messages.filter(m => m.id > seenMessage)
  for (const m of isNew) {
    const row = el('div', m.kind)
    if (m.kind === 'say') {
      if (m.seat === me.seat) row.classList.add('mine')
      row.append(el('b', '', at(m.seat).alias), el('span', '', m.body))
    } else row.textContent = m.body
    log.append(row)
    seenMessage = m.id
  }
  if (phase === 'ended' && !log.querySelector('table')) { log.append(revealTable(players)); pinned = true }

  show('say', myTurn)
  if (myTurn && !$('say').dataset.on) $('text').focus({ preventScroll: true })
  $('say').dataset.on = myTurn ? '1' : ''

  const voting = me.alive && (phase === 'vote' || (phase === 'night' && me.role === 'mafia'))
  show('picks', voting)
  if (voting) {
    const chosen = at(s.my_pick)
    $('picks-label').textContent = phase === 'vote'
      ? (chosen ? `${chosen.alias} 님을 지목했습니다. 개표 전까지 바꿀 수 있습니다.` : '마피아로 의심되는 한 사람을 지목하십시오.')
      : (chosen ? `${chosen.alias} 님을 골랐습니다. 날이 밝기 전까지 바꿀 수 있습니다.` : '오늘 밤 제거할 사람을 고르십시오.')
    $('pick-list').replaceChildren(...players
      .filter(p => p.alive && p.seat !== me.seat && !(phase === 'night' && p.role === 'mafia'))
      .map(p => {
        const mate = s.mate_picks?.includes(p.seat)
        const b = el('button', '', p.alias + (mate ? ' (동료의 선택)' : ''))
        b.type = 'button'
        b.dataset.seat = p.seat
        b.setAttribute('aria-pressed', String(p.seat === s.my_pick))
        return b
      }))
  }

  show('finish', phase === 'ended')
  show('restart', s.can_start)
  const away = s.min_players - s.humans
  $('finish-info').textContent = s.can_start ? `${s.humans}명이 남아 있습니다. 누구나 다시 시작할 수 있습니다.`
    : `${away}명이 더 있어야 다시 시작할 수 있습니다. 잠시 후 대기실로 돌아갑니다.`

  $('status').textContent = phase === 'ended' ? ''
    : !me.alive ? '탈락하여 지켜보는 중입니다. 발언과 지목은 할 수 없습니다.'
    : phase === 'vote' ? `${s.voted}명이 지목했습니다.`
    : phase === 'speak' && !myTurn ? '차례가 오면 발언 칸이 열립니다.'
    : phase === 'night' && me.role !== 'mafia' ? '날이 밝기를 기다립니다.' : ''
  followLog()
  countdown()
}

let pinned = true
function followLog() { if (pinned) $('log').scrollTop = $('log').scrollHeight }
$('log').addEventListener('scroll', () => {
  const log = $('log')
  pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 80
})
new ResizeObserver(followLog).observe($('log'))

function renderRole() {
  const { me, phase } = s, hide = roleHidden && phase !== 'ended'
  $('card-role').textContent = hide ? '가려짐' : ROLE[me.role]
  $('card-role').className = hide ? '' : me.role
  $('card-toggle').textContent = roleHidden ? '신분 보기' : '신분 가리기'
  $('card-toggle').setAttribute('aria-pressed', String(roleHidden))
}

function revealTable(players) {
  const table = el('table'), head = el('tr')
  head.append(...['여관 이름', '본명', '신분'].map(t => el('th', '', t)))
  table.append(head)
  for (const p of players) {
    const tr = el('tr')
    tr.append(el('td', '', p.alias), el('td', '', p.real_name), el('td', p.role, ROLE[p.role]))
    table.append(tr)
  }
  return table
}

let firedFor
function countdown() {
  if (!s.me?.in_game || !s.deadline) return
  const left = new Date(s.deadline) - (Date.now() + skew)
  $('timer').textContent = Math.max(0, Math.ceil(left / 1000))
  $('timer').classList.toggle('late', left < 10000)
  if (left < -150 && firedFor !== s.version) { firedFor = s.version; refresh() }
}

// ---------------------------------------------------------------- 입력
$('join').addEventListener('submit', e => {
  e.preventDefault()
  guard(e.submitter ?? $('join').querySelector('button'), async () => {
    const name = $('name').value
    if (await call('game_join', { p_name: name })) localStorage.setItem('mafia-name', name)
  })
})
for (const id of ['start', 'restart']) $(id).addEventListener('click', e => guard(e.currentTarget, () => call('game_start')))
for (const b of document.querySelectorAll('.leave')) b.addEventListener('click', () => {
  const playing = s.me?.in_game && s.phase !== 'ended'
  if (playing && !confirm('지금 나가면 대역이 자리를 이어받고, 이번 판에는 돌아올 수 없습니다. 나가시겠습니까?')) return
  guard(b, () => call('game_leave'))
})
$('say').addEventListener('submit', e => {
  e.preventDefault()
  guard($('say').querySelector('button'), async () => {
    if (await call('game_say', { p_text: $('text').value })) $('text').value = ''
  })
})
$('text').addEventListener('keydown', e => {
  if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); $('say').requestSubmit() }
})
$('pick-list').addEventListener('click', e => {
  const b = e.target.closest('button')
  if (b) guard(b, () => call('game_pick', { p_seat: Number(b.dataset.seat) }))
})
$('card-toggle').addEventListener('click', () => { roleHidden = !roleHidden; renderGame() })
document.addEventListener('visibilitychange', () => { if (!document.hidden && serverUrl) refresh() })

// ---------------------------------------------------------------- 시작
async function waitUntilReady() {
  for (let i = 0; i < 20; i++) {
    await refresh()
    if (s.version) return
    await new Promise(r => setTimeout(r, 3000))
  }
  throw new Error('여관 서버와 연결할 수 없습니다. 잠시 후 새로고침해 주십시오.')
}

async function main() {
  serverUrl = (import.meta.env.VITE_SERVER_URL ?? '').replace(/\/+$/, '')
  if (!serverUrl) throw new Error('VITE_SERVER_URL 환경 변수가 필요합니다.')
  playerId = getOrCreatePlayerId()
  $('name').value = localStorage.getItem('mafia-name') ?? ''
  await waitUntilReady()
  connectWs()
  setInterval(refresh, POLL_MS)
  setInterval(countdown, 250)
}
main().catch(err => {
  console.error(err)
  $('loading').replaceChildren(el('p', '', '접속하지 못했습니다. 잠시 후 새로고침해 주십시오.'), el('p', 'note', err.message))
})
