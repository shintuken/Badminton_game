import assert from 'node:assert/strict'
import {once} from 'node:events'
import {createConnection} from 'node:net'
import {OnlineClient} from './dist/net.mjs'
import {createServer} from './server.mjs'

const server = createServer({product:true})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
const base = 'http://127.0.0.1:' + server.address().port
const clients = new Set()

async function connect() {
 const ws = new WebSocket(base.replace('http:', 'ws:') + '/ws')
 clients.add(ws)
 const queue = []
 let wake
 ws.addEventListener('message', ({data}) => {
  queue.push(JSON.parse(data))
  wake?.()
 })
 const signal = AbortSignal.timeout(3000)
 await once(ws, 'open', {signal})
 return {
  ws,
  send(type, fields = {}) { ws.send(JSON.stringify({...fields, type})) },
  async take(type, timeout = 3000) {
   const deadline = Date.now() + timeout
   let index
   while ((index = queue.findIndex(msg => msg.type === type)) < 0) {
    const remaining = deadline - Date.now()
    assert.ok(remaining > 0, 'Timed out waiting for ' + type)
    await new Promise(resolve => {
     const timer = setTimeout(resolve, remaining)
     wake = () => {clearTimeout(timer); resolve()}
    })
    wake = null
   }
   return queue.splice(index, 1)[0]
  },
 }
}


async function checkSplitFrames() {
 const socket = createConnection({host:'127.0.0.1', port:server.address().port})
 let received = Buffer.alloc(0), upgraded = false
 const replies = []
 const done = new Promise((resolve,reject) => {
  const timer = setTimeout(() => reject(new Error('Raw WebSocket frame test timed out')), 3000)
  socket.on('error', error => {clearTimeout(timer); reject(error)})
  socket.on('data', chunk => {
   received = Buffer.concat([received,chunk])
   if(!upgraded){
    const end = received.indexOf('\r\n\r\n')
    if(end < 0)return
    assert.match(received.subarray(0,end).toString(), /^HTTP\/1.1 101 /)
    received = received.subarray(end+4)
    upgraded = true
   }
   while(received.length >= 2 && received.length >= 2+received[1]){
    const opcode = received[0]&15, size = received[1]
    replies.push([opcode,received.subarray(2,2+size).toString()])
    received = received.subarray(2+size)
   }
   if(replies.length === 4){clearTimeout(timer);resolve()}
  })
 })
 function masked(opcode,payload,fin=true){
  const mask = Buffer.from([19,37,53,71])
  const bytes = Buffer.from(payload)
  for(let i=0;i<bytes.length;i++)bytes[i]^=mask[i%4]
  return Buffer.concat([Buffer.from([(fin?128:0)|opcode,128|bytes.length]),mask,bytes])
 }
 try {
  await once(socket,'connect')
  const partial = masked(1,'{"type":"pi',false)
  socket.write(Buffer.concat([
   Buffer.from('GET /ws HTTP/1.1\r\nHost: localhost\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Version: 13\r\nSec-WebSocket-Key: dGhlIHNhbXBsZSBub25jZQ==\r\n\r\n'),
   partial.subarray(0,3),
  ]))
  socket.write(Buffer.concat([
   partial.subarray(3), masked(9,'alive'), masked(0,'ng","t":1}'),
   masked(1,'{"type":"ping","t":2}'), masked(8,Buffer.from([3,232])),
  ]))
  await done
  assert.deepEqual(replies,[[10,'alive'],[1,'{"type":"pong","t":1}'],[1,'{"type":"pong","t":2}'],[8,Buffer.from([3,232]).toString()]])
 } finally { socket.destroy() }
}

async function checkOnlineClient() {
 globalThis.location = new URL(base)
 function client(){
  const events = new EventTarget()
  const online = new OnlineClient(msg => events.dispatchEvent(new MessageEvent(msg.type,{data:msg})))
  return {online, next:async type => (await once(events,type,{signal:AbortSignal.timeout(4000)}))[0].data}
 }
 const host = client(), guest = client()
 try {
  const created = host.next('room_created')
  await host.online.createRoom({hero:0})
  const {code} = await created
  const joined = guest.next('room_joined')
  await guest.online.joinRoom({code,hero:1})
  await joined
  const started = host.next('match_start')
  host.online.updateLobby({ready:true});guest.online.updateLobby({ready:true})
  await started
  const lost = guest.next('connection_lost')
  const restored = guest.next('rejoined')
  const peer = host.next('peer_reconnected')
  guest.online.socket.close()
  assert.equal((await lost).graceMs,15000)
  assert.equal((await restored).token,guest.online.token)
  await peer
 } finally {
  guest.online.leave();host.online.leave()
  delete globalThis.location
 }
}

try {
 await checkSplitFrames()
 await checkOnlineClient()
 const page = await fetch(base)
 assert.equal(page.headers.get('cache-control'), 'no-store')
 assert.match(await page.text(), /V4\.11\.4 · PRODUCT/)
 const script = await fetch(base + '/net.mjs', {method:'HEAD'})
 assert.equal(script.headers.get('content-type'), 'text/javascript')
 assert.equal(script.headers.get('cache-control'), 'no-store')

 const host = await connect(), guest = await connect()
 host.send('create_room', {pass:' rally ', venue:2, courtWidth:1.5, hero:0})
 const created = await host.take('room_created')
 const {code} = created
 assert.match(code, /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{4}$/)
 assert.equal(created.role, 'host')
 assert.ok(created.token)
 assert.equal(created.hostReady, false)
 assert.equal(created.guestReady, false)

 guest.send('join_room', {code:code.toLowerCase(), hero:1})
 const joined = await guest.take('room_joined')
 assert.notEqual(joined.token, created.token)
 assert.equal(joined.role, 'guest')
 assert.equal(joined.courtWidth, 1.5)
 assert.equal((await host.take('peer_joined')).guestHero, 1)

 host.send('lobby_update', {hero:4, ready:true, venue:3, courtWidth:1.35})
 const hostUpdate = await guest.take('lobby_state')
 assert.equal(hostUpdate.hostHero, 4)
 assert.equal(hostUpdate.hostReady, true)
 assert.equal(hostUpdate.venue, 3)
 assert.equal(hostUpdate.courtWidth, 1.35)
 assert.deepEqual(await host.take('lobby_state'), hostUpdate)

 guest.send('lobby_update', {hero:2, ready:true, venue:0, courtWidth:1.5})
 const guestUpdate = await host.take('lobby_state')
 assert.equal(guestUpdate.guestHero, 2)
 assert.equal(guestUpdate.guestReady, true)
 assert.equal(guestUpdate.venue, 3)
 assert.deepEqual(await guest.take('lobby_state'), guestUpdate)
 const start = await host.take('match_start')
 assert.deepEqual(start.picks, [4,2])
 assert.equal(start.venue, 3)
 assert.equal(start.courtWidth, 1.35)
 assert.ok(Number.isInteger(start.seed))
 assert.deepEqual(await guest.take('match_start'), start)

 const input = {dx:-1, dz:1, action:'press', key:4}
 guest.send('input', input)
 assert.deepEqual(await host.take('input'), {...input,type:'input'})
 const state = {time:1/60, p:[{x:0,z:4},{x:0,z:-4}], ball:{t:.1}}
 host.send('snapshot', {state})
 assert.deepEqual(await guest.take('snapshot'), {state,type:'snapshot'})
 host.send('event', {name:'dash', player:1})
 assert.equal((await guest.take('event')).name, 'dash')
 const cinematic={i:1,t:.15}
 host.send('event',{name:'ultimate',player:1,state:{...state,cinematic}})
 assert.deepEqual((await guest.take('event')).state.cinematic,cinematic)
 host.send('snapshot',{state:{...state,cinematic:null}})
 assert.equal((await guest.take('snapshot')).state.cinematic,null)
 guest.send('flow_skip')
 await host.take('flow_skip')

 // Online rematch is only available after host reports match over, and requires both votes.
 host.send('event', {name:'over', player:0, state:{phase:'over'}})
 await guest.take('event')
 host.send('rematch')
 assert.deepEqual(await host.take('rematch_status'), {type:'rematch_status', host:true, guest:false})
 await guest.take('rematch_status')
 guest.send('rematch')
 await host.take('rematch_status'); await guest.take('rematch_status')
 assert.deepEqual((await host.take('match_start')).picks,[4,2])
 await guest.take('match_start')

 // Exercise medium and 64-bit payload lengths, in addition to short frames.
 for (const size of [256, 65514]) {
  const t = 'x'.repeat(size)
  host.send('ping', {t})
  assert.equal((await host.take('pong')).t, t)
 }

 guest.ws.close()
 const disconnected = await host.take('peer_disconnected')
 assert.equal(disconnected.graceMs, 15000)
 const resumed = await connect()
 resumed.send('rejoin_room', {code, token:'wrong'})
 await resumed.take('error')
 resumed.send('rejoin_room', {code, token:joined.token})
 const restored = await resumed.take('rejoined')
 assert.equal(restored.role, 'guest')
 assert.equal(restored.playing, true)
 assert.equal(restored.token, joined.token)
 await host.take('peer_reconnected')
 resumed.send('ping', {t:123.45})
 assert.deepEqual(await resumed.take('pong'), {type:'pong',t:123.45})

 // Exercise the other role, then prove an abandoned slot expires.
 host.ws.close()
 assert.equal((await resumed.take('peer_disconnected')).graceMs, 15000)
 const replacementHost = await connect()
 replacementHost.send('rejoin_room', {code, token:created.token})
 assert.equal((await replacementHost.take('rejoined')).role, 'host')
 await resumed.take('peer_reconnected')
 replacementHost.ws.close()
 await resumed.take('peer_disconnected')
 const ended = await resumed.take('room_closed', 18000)
 assert.deepEqual(ended, {type:'room_closed',reason:'timeout'})
 resumed.send('rejoin_room', {code, token:created.token})
 assert.equal((await resumed.take('error')).message, 'Không tìm thấy phòng')

 console.log('PASS V4.0 static hosting, code-only rooms, lobby sync, relay, RFC framing, automatic rejoin and grace expiry')
} finally {
 for (const ws of clients)ws.close()
 await new Promise(resolve => server.close(resolve))
}

