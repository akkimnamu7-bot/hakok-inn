import test from 'node:test'
import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { createEngine } from '../server/engine.js'
import { createAppServer } from '../server/index.js'

function makeClock(start = 1_700_000_000_000) {
  let t = start
  return {
    now: () => t,
    advanceSec: sec => { t += sec * 1000 },
  }
}

test('학옥 여관: 5명 입장 → 시작 → 제목·신분 비밀 유지 확인', () => {
  const clock = makeClock()
  const engine = createEngine({}, { now: clock.now })
  const uids = Array.from({ length: 5 }, () => crypto.randomUUID())

  uids.forEach((uid, i) => engine.gameJoin(uid, `손님${i + 1}`))
  assert.equal(engine.gameState(uids[0]).can_start, true)

  engine.gameStart(uids[0])
  const st0 = engine.gameState(uids[0])
  assert.equal(st0.phase, 'intro')
  assert.ok(st0.messages[0].body.includes('학옥 여관'))
  assert.equal(st0.players.length, 5)

  // 비밀 유지: 본명 숨김, 본인 외 생존자 신분 숨김(5명이라 마피아 1명)
  for (const p of st0.players) {
    assert.equal(p.real_name, null)
    if (p.seat !== st0.me.seat) {
      assert.equal(p.role, null)
    }
  }
})

test('학옥 여관: 7명 시작 시 마피아 2명 배정 및 마피아끼리 서로 인식', () => {
  const clock = makeClock()
  const engine = createEngine({}, { now: clock.now })
  const uids = Array.from({ length: 7 }, () => crypto.randomUUID())
  uids.forEach((uid, i) => engine.gameJoin(uid, `손님${i + 1}`))
  engine.gameStart(uids[0])

  const states = uids.map(u => engine.gameState(u))
  const mafias = states.filter(s => s.me.role === 'mafia')
  assert.equal(mafias.length, 2)

  // 마피아는 동료 마피아 역할이 보여야 함
  const visibleMafias = mafias[0].players.filter(p => p.role === 'mafia')
  assert.equal(visibleMafias.length, 2)

  // 시민은 다른 사람 역할이 전혀 안 보여야 함
  const citizen = states.find(s => s.me.role === 'citizen')
  assert.equal(citizen.players.filter(p => p.role != null).length, 1)
})

test('학옥 여관: 발언 2바퀴 → 지목 전원 투표 시 즉시 개표 → 마피아 탈락 → 시민 승리 및 본명 공개', () => {
  const clock = makeClock()
  const engine = createEngine({}, { now: clock.now })
  const uids = Array.from({ length: 5 }, () => crypto.randomUUID())
  uids.forEach((uid, i) => engine.gameJoin(uid, `참가자${i + 1}`))
  engine.gameStart(uids[0])

  // intro 종료 → 1일째 낮
  clock.advanceSec(21)
  engine.tick()
  assert.equal(engine.room.phase, 'speak')

  // 2바퀴(총 10회 발언)
  for (let turn = 0; turn < 10; turn++) {
    const curSeat = engine.room.speaker_seat
    const speakerUid = uids.find(u => engine.gameState(u).me.seat === curSeat)
    engine.gameSay(speakerUid, `발언 ${turn + 1}`)
  }
  assert.equal(engine.room.phase, 'vote')

  // 마피아 찾아서 시민 4명 + 마피아 1명 전원 투표
  const mafiaUid = uids.find(u => engine.gameState(u).me.role === 'mafia')
  const mafiaSeat = engine.gameState(mafiaUid).me.seat
  const citizenUids = uids.filter(u => u !== mafiaUid)
  const firstCitizenSeat = engine.gameState(citizenUids[0]).me.seat

  for (const u of citizenUids) engine.gamePick(u, mafiaSeat)
  engine.gamePick(mafiaUid, firstCitizenSeat)

  // 전원 투표 완료로 즉시 verdict 전환
  assert.equal(engine.room.phase, 'verdict')

  // verdict 종료 → 시민 승리
  clock.advanceSec(10)
  engine.tick()
  assert.equal(engine.room.phase, 'ended')
  assert.equal(engine.room.winner, 'citizen')

  // 종료 시 본명 및 신분 전원 공개
  const endSt = engine.gameState(uids[0])
  assert.ok(endSt.players.every(p => p.real_name && p.role))

  // 종료 후 120초 경과 → 대기실 초기화 및 기록 삭제
  clock.advanceSec(121)
  engine.tick()
  assert.equal(engine.room.phase, 'lobby')
  assert.equal(engine.gameState(uids[0]).messages, undefined)
})

test('학옥 여관: 이탈 시 대역 투입 및 복귀, 나가기 처리', () => {
  const clock = makeClock()
  const engine = createEngine({}, { now: clock.now })
  const uids = Array.from({ length: 5 }, () => crypto.randomUUID())
  uids.forEach((uid, i) => engine.gameJoin(uid, `게스트${i + 1}`))
  engine.gameStart(uids[0])

  // 45초 동안 0번만 접속 유지하고 1번은 신호 끊김 → 대역 투입
  clock.advanceSec(20)
  uids.forEach((u, i) => { if (i !== 1) engine.gameState(u) })
  clock.advanceSec(30)
  uids.forEach((u, i) => { if (i !== 1) engine.gameState(u) })

  const st0 = engine.gameState(uids[0])
  const p1Seat = engine.gameState(uids[0]).players.find(p => p.bot)?.seat
  assert.ok(p1Seat != null)

  // 1번 복귀 시 대역 해제
  engine.gameState(uids[1])
  assert.equal(engine.gameState(uids[0]).players.some(p => p.bot), false)

  // 나가기 누르면 대역 고정, 본인은 대기 상태(비입장)
  engine.gameLeave(uids[2])
  assert.equal(engine.gameState(uids[2]).me, undefined)
  assert.equal(engine.gameState(uids[0]).players.some(p => p.bot), true)
})

test('HTTP + WebSocket 서버 통합 검증', async () => {
  const app = createAppServer()
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve))
  const { port } = app.server.address()
  const base = `http://127.0.0.1:${port}`

  try {
    const health = await fetch(`${base}/healthz`).then(r => r.json())
    assert.equal(health.ok, true)
    assert.equal(health.status, 'ok:lobby')

    const uid = crypto.randomUUID()
    const joinRes = await fetch(`${base}/api/game_join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Id': uid },
      body: JSON.stringify({ p_name: '대장님' }),
    })
    assert.equal(joinRes.status, 200)

    const state = await fetch(`${base}/api/game_state`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'X-Player-Id': uid },
      body: JSON.stringify({}),
    }).then(r => r.json())
    assert.equal(state.me.real_name, '대장님')
    assert.equal(state.humans, 1)
  } finally {
    await app.close()
  }
})
