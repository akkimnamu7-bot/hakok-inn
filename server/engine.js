import crypto from 'node:crypto'

export const DEFAULT_CONFIG = {
  min_players: 5,
  max_players: 9,
  two_mafia_from: 7,
  rounds: 2,
  night_enabled: true,
  intro_sec: 20,
  speak_sec: 60,
  vote_sec: 45,
  verdict_sec: 9,
  night_sec: 25,
  dawn_sec: 9,
  ended_sec: 120,
  bot_sec: 4,
  away_sec: 45,
}

export const ALIASES = [
  '등대지기', '시계공', '조향사', '사서', '우체부', '항해사', '정원사', '피아니스트', '화가',
  '천문학자', '재단사', '제빵사', '약초꾼', '사진사', '번역가', '유리공', '마술사', '기관사',
]

export const STORY = {
  intro: [
    '폭설로 길이 끊긴 밤, 학옥 여관에 오신 것을 환영합니다. 저는 이 여관의 지배인입니다. 손님 {n}분께는 본명 대신 숙박부에 적힌 이름을 드렸습니다.',
  ],
  intro2: [
    '방금 전화선이 끊기기 직전에 짧은 전갈을 받았습니다. 손님 가운데 마피아가 {m}명 섞여 있다고 합니다. 각자 받은 신분 패를 확인하시고, 누구에게도 보이지 마십시오.',
  ],
  day1: [
    '첫째 날입니다. 눈은 창턱까지 쌓였고 제설차는 오지 않습니다. 벽난로 앞에 모여 한 분씩 말씀해 주십시오. 두 바퀴가 돌면 한 분을 지목하겠습니다.',
  ],
  day: [
    '{d}일째 아침입니다. 빈 의자가 늘었습니다. 다시 벽난로 앞에 둘러앉아 한 분씩 말씀해 주십시오.',
    '{d}일째입니다. 커피가 떨어졌고, 서로를 보는 눈빛은 더 날카로워졌습니다. 차례대로 말씀을 듣겠습니다.',
    '{d}일째 아침, 바람은 잦아들었지만 길은 여전히 막혀 있습니다. 어젯밤 무엇을 들으셨는지 한 분씩 말씀해 주십시오.',
  ],
  round2: [
    '한 바퀴를 돌았습니다. 엇갈리는 말이 있었습니다. 이제 두 번째 바퀴입니다. 이번이 지목 전 마지막 발언입니다.',
    '장작을 하나 더 넣겠습니다. 두 번째 바퀴를 시작합니다. 하지 못한 말이 있다면 지금 하십시오.',
  ],
  vote: [
    '말씀은 충분히 들었습니다. 마피아로 의심되는 한 분을 지목해 주십시오. 가장 많은 표를 받은 분은 여관 밖으로 나가셔야 합니다.',
    '괘종시계가 울렸습니다. 결정할 시간입니다. 한 분을 지목해 주십시오.',
  ],
  tie: [
    '표가 갈렸습니다. 오늘은 아무도 문밖으로 나가지 않습니다. 이 결정이 옳았기를 바랍니다.',
    '의견이 모이지 않았습니다. 문은 닫힌 채로 두겠습니다.',
  ],
  out_mafia: [
    '{name} 님이 눈보라 속으로 떠났습니다. 두고 간 가방에서 마피아의 표식이 나왔습니다. {name} 님은 마피아였습니다.',
  ],
  out_citizen: [
    '{name} 님이 눈보라 속으로 떠났습니다. 두고 간 가방에는 가족사진뿐이었습니다. {name} 님은 시민이었습니다.',
  ],
  night: [
    '밤이 깊었습니다. 등불을 끄겠습니다. 모두 방으로 돌아가 문을 잠그십시오. 잠들지 않는 사람은 마피아뿐입니다.',
    '복도의 불이 하나씩 꺼집니다. 어디선가 마룻바닥이 삐걱거립니다. 마피아는 오늘 밤의 상대를 고르십시오.',
  ],
  dawn: [
    '날이 밝았습니다. {name} 님의 방문이 열려 있고 침대는 비어 있습니다. {name} 님은 시민이었습니다.',
    '아침 식사 자리에 {name} 님이 나타나지 않았습니다. 창밖 발자국은 숲에서 끊겨 있습니다. {name} 님은 시민이었습니다.',
  ],
  win_citizen: [
    '마지막 마피아가 사라졌습니다. 멀리서 제설차 소리가 들립니다. 시민의 승리입니다.',
  ],
  win_mafia: [
    '이제 마피아를 막을 만큼의 시민이 남아 있지 않습니다. 여관의 등불이 모두 꺼졌습니다. 마피아의 승리입니다.',
  ],
  reveal: [
    '숙박부의 마지막 장을 펼치겠습니다. 손님들의 본명과 신분을 공개합니다.',
  ],
  silent: [
    '(아무 말 없이 고개를 저었다)',
  ],
  away: [
    '{name} 님이 자리를 비웠습니다. 지금부터 대역이 그 자리를 이어받습니다.',
  ],
  back: [
    '{name} 님이 자리로 돌아왔습니다.',
  ],
  bot: [
    '아직은 판단하기 이르다고 생각합니다.',
    '저는 조금 더 들어 보고 결정하겠습니다.',
    '조용한 분이 오히려 마음에 걸립니다.',
    '서두르면 엉뚱한 사람을 내보내게 됩니다.',
    '누가 먼저 화제를 돌렸는지 떠올려 보십시오.',
    '지금까지 나온 이야기로는 확신이 서지 않습니다.',
  ],
}

export class GameError extends Error {
  constructor(message) {
    super(message)
    this.name = 'GameError'
    this.statusCode = 400
  }
}

export function createEngine(overrides = {}, deps = {}) {
  const config = { ...DEFAULT_CONFIG, ...overrides }
  const nowFn = deps.now ?? (() => Date.now())
  const randFn = deps.random ?? (() => Math.random())
  const onChange = deps.onChange ?? (() => {})

  let nextMsgId = 1
  let joinSeq = 1

  const room = {
    phase: 'lobby',
    day: 0,
    round: 0,
    speaker_seat: null,
    deadline: null, // epoch ms or null
    winner: null,
    version: 1,
  }

  /** @type {Array<{uid:string, real_name:string, alias:string|null, seat:number|null, role:'mafia'|'citizen'|null, alive:boolean, in_game:boolean, is_bot:boolean, last_seen:number, joined_at:number}>} */
  let players = []
  /** @type {Array<{id:number, kind:'host'|'say'|'tally', seat:number|null, body:string}>} */
  let messages = []
  /** @type {Map<string, {day:number, phase:string, voter:number, target:number}>} */
  let votes = new Map()

  const pickOne = arr => arr[Math.floor(randFn() * arr.length)]
  const shuffle = arr => {
    const a = [...arr]
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(randFn() * (i + 1))
      ;[a[i], a[j]] = [a[j], a[i]]
    }
    return a
  }

  function addMessage(kind, body, seat = null) {
    messages.push({ id: nextMsgId++, kind, seat, body })
  }

  function host(key, name = '') {
    const list = STORY[key]
    if (!list || list.length === 0) return
    const n = players.filter(p => p.in_game).length
    const m = players.filter(p => p.in_game && p.role === 'mafia').length
    const text = pickOne(list)
      .replaceAll('{name}', name)
      .replaceAll('{d}', String(room.day))
      .replaceAll('{n}', String(n))
      .replaceAll('{m}', String(m))
    addMessage('host', text)
  }

  function setPhase(phase, sec) {
    room.phase = phase
    room.speaker_seat = null
    room.version += 1
    room.deadline = nowFn() + sec * 1000
  }

  function resetRoom() {
    messages = []
    votes.clear()
    const limit = nowFn() - config.away_sec * 1000
    players = players.filter(p => !p.is_bot && p.last_seen >= limit)
    for (const p of players) {
      p.in_game = false
      p.alias = null
      p.seat = null
      p.role = null
      p.alive = true
    }
    room.phase = 'lobby'
    room.day = 0
    room.round = 0
    room.speaker_seat = null
    room.deadline = null
    room.winner = null
    room.version += 1
  }

  function nextSpeaker() {
    const inGame = players.filter(p => p.in_game)
    const n = inGame.length
    const orderKey = seat => ((seat - room.day) % n + n) % n
    const curKey = room.speaker_seat == null ? -1 : orderKey(room.speaker_seat)

    const candidates = inGame
      .filter(p => p.alive && (room.speaker_seat == null || orderKey(p.seat) > curKey))
      .sort((a, b) => orderKey(a.seat) - orderKey(b.seat))

    const next = candidates[0]
    if (!next) {
      if (room.round < config.rounds) {
        room.round += 1
        room.speaker_seat = null
        host('round2')
        nextSpeaker()
      } else {
        const hasHumanAlive = inGame.some(p => p.alive && !p.is_bot)
        setPhase('vote', hasHumanAlive ? config.vote_sec : config.bot_sec)
        host('vote')
      }
      return
    }
    setPhase('speak', next.is_bot ? config.bot_sec : config.speak_sec)
    room.speaker_seat = next.seat
  }

  function startDay() {
    room.day += 1
    room.round = 1
    room.speaker_seat = null
    host(room.day === 1 ? 'day1' : 'day')
    nextSpeaker()
  }

  function checkWin() {
    const alive = players.filter(p => p.in_game && p.alive)
    const m = alive.filter(p => p.role === 'mafia').length
    const z = alive.filter(p => p.role === 'citizen').length
    const w = m === 0 ? 'citizen' : m >= z ? 'mafia' : null
    if (!w) return false
    setPhase('ended', config.ended_sec)
    room.winner = w
    host(`win_${w}`)
    host('reveal')
    return true
  }

  function voteKey(day, phase, voter) {
    return `${day}:${phase}:${voter}`
  }

  function resolveVote() {
    const alive = players.filter(p => p.in_game && p.alive)
    const bySeat = new Map(players.filter(p => p.in_game).map(p => [p.seat, p]))

    // 대역은 자신을 뺀 생존자 중 무작위로 지목
    for (const b of alive.filter(p => p.is_bot)) {
      const k = voteKey(room.day, 'vote', b.seat)
      if (!votes.has(k)) {
        const targets = alive.filter(t => t.seat !== b.seat)
        if (targets.length > 0) {
          const picked = pickOne(targets)
          votes.set(k, { day: room.day, phase: 'vote', voter: b.seat, target: picked.seat })
        }
      }
    }

    const roundVotes = [...votes.values()].filter(v => v.day === room.day && v.phase === 'vote')
    const grouped = new Map()
    for (const v of roundVotes) {
      if (!grouped.has(v.target)) grouped.set(v.target, [])
      grouped.get(v.target).push(v.voter)
    }

    const lines = [...grouped.entries()]
      .map(([targetSeat, voterSeats]) => {
        const t = bySeat.get(targetSeat)
        const voterAliases = voterSeats
          .slice()
          .sort((a, b) => a - b)
          .map(s => bySeat.get(s)?.alias ?? '')
        const line = `${t.alias} ${voterSeats.length}표 (${voterAliases.join(', ')})`
        return { count: voterSeats.length, line, targetSeat }
      })
      .sort((a, b) => b.count - a.count || a.line.localeCompare(b.line, 'ko'))

    addMessage('tally', lines.length > 0 ? lines.map(x => x.line).join('\n') : '아무도 지목하지 않았습니다.')

    const maxCount = lines[0]?.count ?? 0
    const topTies = lines.filter(x => x.count === maxCount)

    if (maxCount === 0 || topTies.length > 1) {
      host('tie')
    } else {
      const out = bySeat.get(topTies[0].targetSeat)
      out.alive = false
      host(`out_${out.role}`, out.alias)
    }
    setPhase('verdict', config.verdict_sec)
  }

  function resolveNight() {
    const roundVotes = [...votes.values()].filter(v => v.day === room.day && v.phase === 'night')
    const counts = new Map()
    for (const v of roundVotes) {
      counts.set(v.target, (counts.get(v.target) ?? 0) + 1)
    }

    let targetSeat = null
    if (counts.size > 0) {
      const maxCount = Math.max(...counts.values())
      const topSeats = [...counts.entries()].filter(([, c]) => c === maxCount).map(([s]) => s)
      targetSeat = pickOne(topSeats)
    } else {
      const aliveCitizens = players.filter(p => p.in_game && p.alive && p.role === 'citizen')
      if (aliveCitizens.length > 0) targetSeat = pickOne(aliveCitizens).seat
    }

    if (targetSeat != null) {
      const victim = players.find(p => p.in_game && p.seat === targetSeat)
      if (victim) {
        victim.alive = false
        host('dawn', victim.alias)
      }
    }
    setPhase('dawn', config.dawn_sec)
  }

  function tickInternal() {
    const now = nowFn()
    const limit = now - config.away_sec * 1000

    const beforeLen = players.length
    players = players.filter(p => p.in_game || p.last_seen >= limit)
    if (players.length !== beforeLen) room.version += 1

    if (room.phase === 'lobby') return

    for (const p of players) {
      if (p.in_game && !p.is_bot && p.last_seen < limit) {
        p.is_bot = true
        room.version += 1
        if (p.alive && room.phase !== 'ended') {
          host('away', p.alias)
          if (room.speaker_seat === p.seat && room.deadline != null) {
            room.deadline = Math.min(room.deadline, now + config.bot_sec * 1000)
          }
        }
      }
    }

    if (!players.some(p => p.in_game && !p.is_bot)) {
      resetRoom()
      return
    }

    if (room.phase === 'vote') {
      const aliveHumans = players.filter(p => p.in_game && p.alive && !p.is_bot)
      if (
        aliveHumans.length > 0 &&
        aliveHumans.every(q => votes.has(voteKey(room.day, 'vote', q.seat)))
      ) {
        resolveVote()
        return
      }
    }

    if (room.deadline == null || room.deadline > now) return

    switch (room.phase) {
      case 'intro':
        startDay()
        break
      case 'speak': {
        const sp = players.find(p => p.in_game && p.seat === room.speaker_seat)
        const key = sp?.is_bot ? 'bot' : 'silent'
        addMessage('say', pickOne(STORY[key]), room.speaker_seat)
        nextSpeaker()
        break
      }
      case 'vote':
        resolveVote()
        break
      case 'verdict':
        if (!checkWin()) {
          if (config.night_enabled) {
            setPhase('night', config.night_sec)
            host('night')
          } else {
            startDay()
          }
        }
        break
      case 'night':
        resolveNight()
        break
      case 'dawn':
        if (!checkWin()) startDay()
        break
      case 'ended':
        resetRoom()
        break
    }
  }

  function withNotify(fn) {
    const before = room.version
    const result = fn()
    if (room.version !== before) onChange(room.version)
    return result
  }

  function requireMe(uid) {
    const p = players.find(x => x.uid === uid)
    if (!p) throw new GameError('먼저 입장해 주십시오.')
    return p
  }

  // ---------------------------------------------------------------- 공개 API
  function tick() {
    return withNotify(() => tickInternal())
  }

  function gameState(uid, pVersion = null) {
    return withNotify(() => {
      const now = nowFn()
      const me = players.find(p => p.uid === uid) ?? null
      if (me) {
        me.last_seen = now
        if (me.is_bot) {
          me.is_bot = false
          room.version += 1
          if (me.alive && room.phase !== 'ended') {
            host('back', me.alias)
          }
        }
      }
      tickInternal()

      const nowIso = new Date(nowFn()).toISOString()
      if (pVersion != null && Number(pVersion) === room.version) {
        return { unchanged: true, version: room.version, now: nowIso }
      }

      const curMe = players.find(p => p.uid === uid) ?? null
      const humans = players.filter(p => !p.is_bot).length
      const base = {
        version: room.version,
        now: nowIso,
        phase: room.phase,
        humans,
        min_players: config.min_players,
        max_players: config.max_players,
      }

      if (curMe) {
        base.me = {
          real_name: curMe.real_name,
          in_game: curMe.in_game,
          alias: curMe.alias,
          seat: curMe.seat,
          role: curMe.role,
          alive: curMe.alive,
        }
        base.waiting = players
          .filter(p => !p.in_game)
          .sort((a, b) => a.joined_at - b.joined_at)
          .map(p => p.real_name)
        base.can_start = (room.phase === 'lobby' || room.phase === 'ended') && humans >= config.min_players
      }

      if (curMe?.in_game) {
        base.day = room.day
        base.round = room.round
        base.rounds = config.rounds
        base.deadline = room.deadline == null ? null : new Date(room.deadline).toISOString()
        base.speaker = room.speaker_seat
        base.winner = room.winner
        base.players = players
          .filter(p => p.in_game)
          .sort((a, b) => a.seat - b.seat)
          .map(p => ({
            seat: p.seat,
            alias: p.alias,
            alive: p.alive,
            bot: p.is_bot,
            role:
              p.uid === curMe.uid ||
              !p.alive ||
              room.phase === 'ended' ||
              (curMe.role === 'mafia' && p.role === 'mafia')
                ? p.role
                : null,
            real_name: room.phase === 'ended' ? p.real_name : null,
          }))
        base.messages = messages.map(m => ({ id: m.id, kind: m.kind, seat: m.seat, body: m.body }))
        base.my_pick = votes.get(voteKey(room.day, room.phase, curMe.seat))?.target ?? null
        base.voted =
          room.phase === 'vote'
            ? [...votes.values()].filter(v => v.day === room.day && v.phase === 'vote').length
            : null
        base.mate_picks =
          room.phase === 'night' && curMe.role === 'mafia'
            ? [...votes.values()]
                .filter(v => v.day === room.day && v.phase === 'night' && v.voter !== curMe.seat)
                .map(v => v.target)
            : null
      }

      return base
    })
  }

  function gameJoin(uid, pName) {
    return withNotify(() => {
      if (!uid) throw new GameError('로그인 정보가 없습니다. 새로고침해 주십시오.')
      const name = String(pName ?? '').replace(/\s+/g, ' ').trim()
      if (name.length < 2 || name.length > 20) {
        throw new GameError('본명을 2자에서 20자 사이로 적어 주십시오.')
      }
      tickInternal()
      if (players.some(p => p.uid === uid)) return
      const humans = players.filter(p => !p.is_bot).length
      if (humans >= config.max_players) {
        throw new GameError('정원이 찼습니다. 자리가 나면 다시 입장해 주십시오.')
      }
      const now = nowFn()
      players.push({
        uid,
        real_name: name,
        alias: null,
        seat: null,
        role: null,
        alive: true,
        in_game: false,
        is_bot: false,
        last_seen: now,
        joined_at: joinSeq++,
      })
      room.version += 1
    })
  }

  function gameLeave(uid) {
    return withNotify(() => {
      const p = players.find(x => x.uid === uid)
      if (!p) return
      if (p.in_game) {
        p.uid = crypto.randomUUID()
        p.is_bot = true
        if (p.alive && room.phase !== 'ended') {
          host('away', p.alias)
          if (room.speaker_seat === p.seat && room.deadline != null) {
            room.deadline = Math.min(room.deadline, nowFn() + config.bot_sec * 1000)
          }
        }
      } else {
        players = players.filter(x => x.uid !== uid)
      }
      room.version += 1
      tickInternal()
    })
  }

  function gameStart(uid) {
    return withNotify(() => {
      const me = requireMe(uid)
      me.last_seen = nowFn()
      tickInternal()
      if (room.phase !== 'lobby' && room.phase !== 'ended') return
      resetRoom()
      const n = Math.min(players.length, config.max_players)
      if (n < config.min_players) {
        throw new GameError(`${config.min_players}명 이상 모여야 시작할 수 있습니다.`)
      }
      const m = n >= config.two_mafia_from ? 2 : 1
      const eligible = players
        .slice()
        .sort((a, b) => a.joined_at - b.joined_at)
        .slice(0, n)

      const seats = shuffle(eligible.map((_, idx) => idx + 1))
      const aliases = shuffle(ALIASES).slice(0, n)
      const roles = shuffle([
        ...Array(m).fill('mafia'),
        ...Array(n - m).fill('citizen'),
      ])

      eligible.forEach((p, i) => {
        p.in_game = true
        p.seat = seats[i]
        p.alias = aliases[i]
        p.role = roles[i]
        p.alive = true
      })

      host('intro')
      host('intro2')
      setPhase('intro', config.intro_sec)
    })
  }

  function gameSay(uid, pText) {
    return withNotify(() => {
      const p = requireMe(uid)
      const text = String(pText ?? '').trim()
      if (
        room.phase !== 'speak' ||
        p.seat !== room.speaker_seat ||
        !p.alive ||
        (room.deadline != null && room.deadline < nowFn())
      ) {
        throw new GameError('지금은 발언 차례가 아닙니다.')
      }
      if (text.length < 1 || text.length > 300) {
        throw new GameError('발언은 1자에서 300자까지 할 수 있습니다.')
      }
      addMessage('say', text, p.seat)
      nextSpeaker()
    })
  }

  function gamePick(uid, pSeat) {
    return withNotify(() => {
      const p = requireMe(uid)
      const seat = Number(pSeat)
      const t = players.find(x => x.in_game && x.alive && x.seat === seat)
      if (
        !p.in_game ||
        !p.alive ||
        (room.phase !== 'vote' && room.phase !== 'night') ||
        (room.deadline != null && room.deadline < nowFn()) ||
        (room.phase === 'night' && p.role !== 'mafia')
      ) {
        throw new GameError('지금은 지목할 수 없습니다.')
      }
      if (!t || t.seat === p.seat || (room.phase === 'night' && t.role === 'mafia')) {
        throw new GameError('지목할 수 없는 대상입니다.')
      }
      votes.set(voteKey(room.day, room.phase, p.seat), {
        day: room.day,
        phase: room.phase,
        voter: p.seat,
        target: t.seat,
      })
      room.version += 1
      tickInternal()
    })
  }

  function gamePing() {
    return `ok:${room.phase}`
  }

  return {
    config,
    room,
    tick,
    gameState,
    gameJoin,
    gameLeave,
    gameStart,
    gameSay,
    gamePick,
    gamePing,
  }
}
