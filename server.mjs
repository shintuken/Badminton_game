import {createServer as httpServer} from 'node:http'
import {createHash, randomBytes, randomInt} from 'node:crypto'
import {createReadStream, readFileSync, realpathSync, statSync} from 'node:fs'
import {extname, resolve, sep} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createAnalyticsService} from './analytics-admin.mjs'
import {createAiConfigService} from './ai-config-service.mjs'

const root = realpathSync(fileURLToPath(new URL('./dist/', import.meta.url)))
const mime = {
 '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css',
 '.jpg':'image/jpeg', '.webp':'image/webp', '.png':'image/png', '.glb':'model/gltf-binary', '.ogg':'audio/ogg',
 '.wav':'audio/wav', '.mp3':'audio/mpeg', '.json':'application/json', '.txt':'text/plain; charset=utf-8',
}
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const graceMs = 15000
const maxPayload = 65536
const UTF8 = new TextDecoder('utf-8', {fatal:true})
const normalize = code => String(code ?? '').trim().toUpperCase()
const validHero = hero => Number.isInteger(hero) && hero >= 0 && hero < 5
const validVenue = venue => Number.isInteger(venue) && venue >= 0 && venue < 4
const validWidth = width => [1.35, 1.45, 1.5].includes(width)

// Production uses one origin and one WebSocket room service; the PC bundle has
// its own entry/game/arena modules. Shared files resolve under either URL prefix.
export function devicePlatform(headers, params){
 if(params.get('mobile')==='1')return 'mobile'
 if(params.get('mobile')==='0')return 'pc'
 return headers['sec-ch-ua-mobile']==='?1'||/Android|iPhone|iPad|iPod|Mobile|Silk|Kindle/i.test(headers['user-agent']||'')?'mobile':'pc'
}
const reviewKeys=['art-review','defense-review','dive-review','charge-review','celebration-review','qa-celebration']
const testPages=new Set(['lab.html','mobile-preview.html'])
const socialPreview = `<meta name="description" content="Game cầu lông 3D miễn phí: đối kháng online, đấu bot, chơi 2 người và luyện tập trên PC hoặc Mobile.">
<meta property="og:type" content="website">
<meta property="og:locale" content="vi_VN">
<meta property="og:site_name" content="SHUTTLE LEGENDS">
<meta property="og:title" content="SHUTTLE LEGENDS – Đại chiến cầu lông">
<meta property="og:description" content="Chọn tướng, tung tuyệt kỹ và thách đấu bạn bè! Chơi miễn phí trên PC và Mobile.">
<meta property="og:url" content="https://shuttle-legends-play.onrender.com/">
<meta property="og:image" content="https://shuttle-legends-play.onrender.com/art/social-preview.jpg?v=2">
<meta property="og:image:url" content="https://shuttle-legends-play.onrender.com/art/social-preview.jpg?v=2">
<meta property="og:image:secure_url" content="https://shuttle-legends-play.onrender.com/art/social-preview.jpg?v=2">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="675">
<meta property="og:image:alt" content="Năm tướng chibi SHUTTLE LEGENDS trên sân cầu lông">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="SHUTTLE LEGENDS – Đại chiến cầu lông">
<meta name="twitter:description" content="Chọn tướng, tung tuyệt kỹ và thách đấu bạn bè! Chơi miễn phí trên PC và Mobile.">
<meta name="twitter:image" content="https://shuttle-legends-play.onrender.com/art/social-preview.jpg?v=2">`
function productHtml(platform,autoDetect){
 const source=readFileSync(resolve(root,platform==='pc'?'pc/index.html':'index.html'),'utf8')
 return source.replace('<html lang="vi">','<html lang="vi" data-release="product" data-platform="'+platform+'">')
  .replace('<head><meta charset="utf-8">','<head><meta charset="utf-8">'+socialPreview+'<base href="/'+platform+'/">'+(autoDetect&&platform==='pc'?'<script>if(navigator.maxTouchPoints>1&&/Macintosh/i.test(navigator.userAgent)&&!new URLSearchParams(location.search).has("mobile"))location.replace("/mobile/"+location.search+location.hash)</script>':''))
  .replace(/<button id="gdHub">.*?<\/button>/,'<button id="feedback" title="Gửi góp ý (tab mới)" style="background:linear-gradient(180deg,#ffe77a,#ffc52e)!important;color:#302000!important;border-color:#9b6500!important;text-shadow:none!important;font-weight:800;box-shadow:0 2px 0 #795000,0 0 8px #ffc52e55!important">Feedback</button>')
  .replace(/<button id="botTuning"[^>]*>.*?<\/button>/,'')
  .replace(/ · (STAGING|MOBILE TEST)/,' · PRODUCT')
}
function staticRequest(req, res, product=false) {
 if (req.method !== 'GET' && req.method !== 'HEAD') {
  res.writeHead(405, {Allow:'GET, HEAD'}).end()
  return
 }
 let file, size
 try {
  const parsed=new URL(req.url,'http://localhost')
  const url=decodeURIComponent(parsed.pathname)
  if(product){
   const route=url.match(/^\/(pc|mobile)(?:\/|$)/)
   const platform=route?.[1]||devicePlatform(req.headers,parsed.searchParams)
   const relative=route?url.slice(route[0].length):url.slice(1)
   if(testPages.has(relative)){res.writeHead(404).end('Not found');return}
   if(!relative||relative==='index.html'){
    if(reviewKeys.some(key=>parsed.searchParams.has(key))){
     reviewKeys.forEach(key=>parsed.searchParams.delete(key))
     res.writeHead(302,{Location:parsed.pathname+parsed.search,'Cache-Control':'no-store'}).end();return
    }
    const body=productHtml(platform,!route)
    res.writeHead(200,{'Content-Type':'text/html; charset=utf-8','Content-Length':Buffer.byteLength(body),'Cache-Control':'no-store',Vary:'User-Agent, Sec-CH-UA-Mobile'})
    res.end(req.method==='HEAD'?undefined:body);return
   }
   // Only allow whitelisted PC overrides; all shared assets live once in dist.
   if(relative.split('/').some(p=>p==='..'||p==='.'||p==='pc'||p==='mobile'))throw new Error('Bad path')
   const override=platform==='pc'&&route&&['game.mjs','arena3d.mjs'].includes(relative)
   file=realpathSync(resolve(root,override?'pc/'+relative:relative))
  }else file=realpathSync(resolve(root, '.' + (url === '/' ? '/index.html' : url)))
  if (!file.startsWith(root + sep)) throw new Error('Outside dist')
  const info = statSync(file)
  if (!info.isFile()) throw new Error('Not a file')
  size = info.size
 } catch {
  res.writeHead(404).end('Not found')
  return
 }
 const ext = extname(file).toLowerCase()
 const headers = {'Content-Type':mime[ext] || 'application/octet-stream', 'Content-Length':size}
 if (['.html','.mjs','.js','.css'].includes(ext)) headers['Cache-Control'] = 'no-store'
 else if (['.jpg','.jpeg','.png','.webp'].includes(ext)) headers['Cache-Control'] = 'public, max-age=86400'
 res.writeHead(200, headers)
 if (req.method === 'HEAD') res.end()
 else createReadStream(file).on('error', () => res.destroy()).pipe(res)
}

function frame(opcode, data) {
 const head = Buffer.alloc(data.length < 126 ? 2 : data.length < 65536 ? 4 : 10)
 head[0] = 0x80 | opcode
 head[1] = head.length === 2 ? data.length : head.length === 4 ? 126 : 127
 if (head.length === 4) head.writeUInt16BE(data.length, 2)
 if (head.length === 10) head.writeBigUInt64BE(BigInt(data.length), 2)
 return Buffer.concat([head, data])
}

function websocket(socket, onMessage, onClose) {
 let buffer = Buffer.alloc(0), parts = [], length = 0, fragmented = false, closing = false
 function write(op, payload) {
  if (!socket.writable || closing) return
  if (socket.writableLength > maxPayload * 4) socket.destroy()
  else socket.write(frame(op, payload))
 }
 function close(payload) {
  if (closing) return
  closing = true
  socket.end(frame(8, payload))
 }
 function fail(code) {
  const reason = Buffer.alloc(2)
  reason.writeUInt16BE(code)
  close(reason)
 }
 function receive(chunk) {
  buffer = buffer.length ? Buffer.concat([buffer, chunk]) : chunk
  while (!closing && buffer.length >= 2) {
   const fin = !!(buffer[0] & 128), op = buffer[0] & 15, control = op >= 8
   if ((buffer[0] & 112) || !(buffer[1] & 128) || ![0,1,2,8,9,10].includes(op)) return fail(1002)
   let size = buffer[1] & 127, offset = 2
   if (control && (!fin || size > 125)) return fail(1002)
   if (size === 126) {
    if (buffer.length < 4) return
    size = buffer.readUInt16BE(2)
    if (size < 126) return fail(1002)
    offset = 4
   } else if (size === 127) {
    if (buffer.length < 10) return
    const wide = buffer.readBigUInt64BE(2)
    if (wide < 65536n || wide >> 63n) return fail(1002)
    if (wide > BigInt(maxPayload)) return fail(1009)
    size = Number(wide)
    offset = 10
   }
   if (size > maxPayload || (!control && length + size > maxPayload)) return fail(1009)
   if (buffer.length < offset + 4 + size) return
   const mask = buffer.subarray(offset, offset + 4)
   const data = buffer.subarray(offset + 4, offset + 4 + size)
   buffer = buffer.subarray(offset + 4 + size)
   for (let i = 0; i < size; i++) data[i] ^= mask[i % 4]
   if (op === 8) {
    if (size === 1) return fail(1002)
    if (size >= 2) {
     const code = data.readUInt16BE(0)
     if (code < 1000 || code >= 5000 || [1004,1005,1006,1015].includes(code) || (code >= 1016 && code < 3000)) return fail(1002)
     try { UTF8.decode(data.subarray(2)) } catch { return fail(1007) }
    }
    close(data)
   } else if (op === 9) write(10, data)
   else if (op !== 10) {
    if ((op === 0) !== fragmented) return fail(1002)
    if (op === 2) return fail(1003)
    parts.push(data)
    length += size
    fragmented = !fin
    if (!fin) continue
    let message
    try { message = UTF8.decode(Buffer.concat(parts, length)) } catch { return fail(1007) }
    parts = []
    length = 0
    onMessage(message)
   }
  }
 }
 socket.on('data', receive)
 socket.on('error', () => socket.destroy())
 socket.on('end', () => socket.end())
 socket.once('close', onClose)
 return {receive, send: message => write(1, Buffer.from(JSON.stringify(message)))}
}

const keepAliveState = {
 enabled: false,
 targetUrl: (process.env.RENDER_EXTERNAL_URL || 'https://shuttle-legends-play.onrender.com').replace(/\/+$/, '') + '/api/healthz',
 intervalSec: 240,
 activeWindowGmt7: '06:00-02:00',
 startedAt: Date.now(),
 pingCount: 0,
 lastPingAt: null,
 lastHttpStatus: null,
 lastLatencyMs: null,
 lastRenderEdgeId: null,
 lastError: null,
 recentPings: [],
}

function fmtHcmc(ts) {
 if (!ts) return null
 try { return new Date(ts).toLocaleString('sv-SE', {timeZone: 'Asia/Ho_Chi_Minh'}) + ' GMT+7' } catch { return new Date(ts).toISOString() }
}

function isKeepAliveWindowNow(now = Date.now()) {
 const hcmcHour = (new Date(now).getUTCHours() + 7) % 24
 return hcmcHour >= 6 || hcmcHour < 2
}

async function runKeepAlivePing() {
 if (!isKeepAliveWindowNow()) return
 const t0 = Date.now()
 try {
  const res = await fetch(keepAliveState.targetUrl + '?t=' + t0, {
   method: 'GET',
   headers: {'User-Agent': 'ShuttleLegends-ProdKeepAlive/1.0', 'Cache-Control': 'no-cache'},
   signal: AbortSignal.timeout(20_000),
  })
  await res.arrayBuffer().catch(() => {})
  const latencyMs = Date.now() - t0
  const edgeId = res.headers.get('rndr-id') || res.headers.get('cf-ray') || null
  keepAliveState.pingCount++
  keepAliveState.lastPingAt = Date.now()
  keepAliveState.lastHttpStatus = res.status
  keepAliveState.lastLatencyMs = latencyMs
  keepAliveState.lastRenderEdgeId = edgeId
  keepAliveState.lastError = null
  keepAliveState.recentPings.unshift({
   atHcmc: fmtHcmc(keepAliveState.lastPingAt),
   status: res.status,
   latencyMs,
   edgeId,
  })
  if (keepAliveState.recentPings.length > 10) keepAliveState.recentPings.length = 10
 } catch (err) {
  keepAliveState.lastPingAt = Date.now()
  keepAliveState.lastError = String(err?.message || err)
 }
}

export function createServer({product=process.env.SHUTTLE_RELEASE!=='staging',analytics:analyticsOpts={},aiConfig:aiConfigOpts={}}={}) {
 const rooms = new Map(), sockets = new Set()
 const analytics = createAnalyticsService({
  env: process.env.ANALYTICS_ENV || (product ? 'prod' : 'stg-pc'),
  ...analyticsOpts,
 })
 const aiConfig = createAiConfigService({
  env: 'prod',
  seedFilePath: resolve(root, 'ai-profiles.json'),
  ...aiConfigOpts,
 })
 const server = httpServer(async (req,res)=>{
  const pathname = (req.url || '/').split('?')[0]
  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/api/healthz') {
   const body = JSON.stringify({
    ok: true,
    service: 'shuttle-legends-prod',
    commit: process.env.RENDER_GIT_COMMIT || null,
    uptimeSec: Math.round(process.uptime()),
    ts: Date.now(),
   })
   res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store'})
   res.end(req.method === 'HEAD' ? undefined : body)
   return
  }
  if ((req.method === 'GET' || req.method === 'HEAD') && pathname === '/api/keep-alive-status') {
   const body = JSON.stringify({
    ok: true,
    enabled: keepAliveState.enabled,
    targetUrl: keepAliveState.targetUrl,
    intervalSec: keepAliveState.intervalSec,
    activeWindowGmt7: keepAliveState.activeWindowGmt7,
    inActiveWindowNow: isKeepAliveWindowNow(),
    commit: process.env.RENDER_GIT_COMMIT || null,
    serverStartedAtHcmc: fmtHcmc(keepAliveState.startedAt),
    uptimeSec: Math.round(process.uptime()),
    pingCount: keepAliveState.pingCount,
    lastPingAtHcmc: fmtHcmc(keepAliveState.lastPingAt),
    lastHttpStatus: keepAliveState.lastHttpStatus,
    lastLatencyMs: keepAliveState.lastLatencyMs,
    lastRenderEdgeId: keepAliveState.lastRenderEdgeId,
    lastError: keepAliveState.lastError,
    recentPings: keepAliveState.recentPings,
   }, null, 2)
   res.writeHead(200, {'Content-Type': 'application/json; charset=utf-8', 'Content-Length': Buffer.byteLength(body), 'Cache-Control': 'no-store'})
   res.end(req.method === 'HEAD' ? undefined : body)
   return
  }
  if (await analytics.handleHttp(req, res)) return
  if (await aiConfig.handleHttp(req, res, {checkCookieAuth: analytics.checkAdminAuth})) return
  staticRequest(req,res,product)
 })
 server.analytics = analytics
 server.aiConfig = aiConfig
 const send = (member, message) => member?.client?.wire.send(message)
 const other = role => role === 'host' ? 'guest' : 'host'
 const state = room => ({
  hostHero:room.host.hero, guestHero:room.guest?.hero ?? 1,
  hostReady:room.host.ready, guestReady:room.guest?.ready ?? false,
  venue:room.venue, courtWidth:room.courtWidth,
 })
 function both(room, message) {
  send(room.host, message)
  send(room.guest, message)
 }
 function removeRoom(room, message) {
  if (room.state === 'playing') {
   analytics.onOnlineMatchEnd(room, message?.reason === 'timeout' ? 'disconnect_timeout' : 'quit_active')
  }
  rooms.delete(room.code)
  for (const member of [room.host, room.guest]) {
   if (!member) continue
   clearTimeout(member.timer)
   send(member, message)
   if (member.client) member.client.room = null
  }
 }
 function leave(client, dropped) {
  const {room, role} = client
  if (!room) return
  client.room = null
  const member = room[role]
  member.client = null
  if (dropped && room.state === 'playing') {
   member.until = Date.now() + graceMs
   member.timer = setTimeout(() => removeRoom(room, {type:'room_closed', reason:'timeout'}), graceMs)
   member.timer.unref()
   send(room[other(role)], {type:'peer_disconnected', graceMs})
  } else if (role === 'host' || room.state === 'playing') {
   removeRoom(room, {type:'peer_left'})
  } else {
   room.guest = null
   room.host.ready = false
   send(room.host, {type:'peer_left'})
  }
 }
 function attach(client, room, role, member, type) {
  Object.assign(client, {room, role})
  member.client = client
  analytics.onRoomAttached(client, room, role, type)
  const message = {type, code:room.code, role, token:member.token, ...state(room)}
  if (type === 'rejoined') {
   const peer = room[other(role)]
   message.playing = room.state === 'playing'
   message.connected = !!peer?.client
   message.graceMs = Math.max(0, (peer?.until || 0) - Date.now())
  }
  client.wire.send(message)
 }
 function message(client, raw) {
  let data
  try { data = JSON.parse(raw) } catch { return }
  if (!data || typeof data !== 'object') return
  const {type} = data, {room, role, wire} = client
  if (data.analytics) analytics.attachClientMeta(client, data.analytics)
  if (type === 'analytics_hello') { analytics.attachClientMeta(client, data); return }
  const roomAction = type === 'create_room' ? 'create' : type === 'rejoin_room' ? 'rejoin' : 'join'
  const error = message => { analytics.onRoomError(client, message, roomAction); wire.send({type:'error', message}) }
  if (type === 'ping') return wire.send({type:'pong', t:data.t})
  if (type === 'leave_room') return leave(client, false)
  if (['create_room','join_room','rejoin_room'].includes(type)) {
   if (room) return error('Bạn đã ở trong phòng')
   if (type === 'create_room') {
    if (rooms.size >= alphabet.length ** 4) return error('Đã hết mã phòng')
    let code
    do { code = Array.from({length:4}, () => alphabet[randomInt(alphabet.length)]).join('') } while (rooms.has(code))
    const host = {token:randomBytes(24).toString('hex'), hero:validHero(data.hero) ? data.hero : 0, ready:false}
    const created = {code, host, guest:null, state:'lobby',
     venue:validVenue(data.venue) ? data.venue : 0, courtWidth:validWidth(data.courtWidth) ? data.courtWidth : 1.45}
    rooms.set(code, created)
    return attach(client, created, 'host', host, 'room_created')
   }
   const found = rooms.get(normalize(data.code))
   if (!found) return error('Không tìm thấy phòng')
   if (type === 'join_room') {
    if (found.guest) return error('Phòng đã đầy')
    const guest = {token:randomBytes(24).toString('hex'), hero:validHero(data.hero) ? data.hero : 1, ready:false}
    found.guest = guest
    attach(client, found, 'guest', guest, 'room_joined')
    return send(found.host, {type:'peer_joined', guestHero:guest.hero})
   }
   for (const side of ['host','guest']) {
    const member = found[side]
    if (!member || member.client || data.token !== member.token || Date.now() >= member.until) continue
    clearTimeout(member.timer)
    member.until = 0
    attach(client, found, side, member, 'rejoined')
    return send(found[other(side)], {type:'peer_reconnected'})
   }
   return error('Phiên kết nối đã hết hạn')
  }
  if (!room) return
  const peer = room[other(role)]
  if (type === 'lobby_update' && room.state === 'lobby') {
   const member = room[role]
   if (validHero(data.hero)) member.hero = data.hero
   if (typeof data.ready === 'boolean') member.ready = data.ready
   if (role === 'host') {
    if (validVenue(data.venue)) room.venue = data.venue
    if (validWidth(data.courtWidth)) room.courtWidth = data.courtWidth
   }
   both(room, {type:'lobby_state', ...state(room)})
   if (room.host.ready && room.guest?.ready && peer?.client) {
    room.state = 'playing'
    room.finished = false; room.rematch = {host:false,guest:false}
    room.host.ready = room.guest.ready = false
    const matchId = analytics.onOnlineMatchStart(room)
    both(room, {type:'match_start', matchId, seed:Date.now() & 0x7fffffff,
     picks:[room.host.hero, room.guest.hero], venue:room.venue, courtWidth:room.courtWidth})
   }
  }
  if (room.state !== 'playing') return
  const isFirstRallyHit = role === 'host' && type === 'event' && data.name === 'hit' && data.state?.phase === 'rally'
  if (['input', 'snapshot', 'event', 'flow_skip'].includes(type)) {
   analytics.onOnlineMatchActivity(room, isFirstRallyHit)
  }
  // Only the authoritative host can mark a completed match; both peers must request another.
  if (role === 'host' && type === 'event' && data.name === 'over' && data.state?.phase === 'over') {
   room.finished = true
   const p0Sets = data.state?.p?.[0]?.sets ?? 0, p1Sets = data.state?.p?.[1]?.sets ?? 0
   const winnerSlot = p0Sets >= p1Sets ? 0 : 1
   analytics.onOnlineMatchEnd(room, 'completed', {winnerSlot, maxRally: data.state?.maxRally})
  }
  if (type === 'rematch' && room.finished && peer?.client) {
   room.rematch[role] = true
   both(room, {type:'rematch_status', ...room.rematch})
   if (room.rematch.host && room.rematch.guest) {
    room.finished = false; room.rematch = {host:false,guest:false}
    const matchId = analytics.onOnlineMatchStart(room, {isRematch: true})
    both(room, {type:'match_start', matchId, seed:Date.now() & 0x7fffffff,
     picks:[room.host.hero, room.guest.hero], venue:room.venue, courtWidth:room.courtWidth})
   }
   return
  }
  if (type === 'flow_skip' || (role === 'guest' && type === 'input') ||
      (role === 'host' && (type === 'snapshot' || type === 'event'))) send(peer, data)
 }
 server.on('upgrade', (req, socket, head) => {
  const key = req.headers['sec-websocket-key']
  if (req.url !== '/ws' || req.method !== 'GET' ||
      req.headers.upgrade?.toLowerCase() !== 'websocket' ||
      !req.headers.connection?.toLowerCase().split(',').some(value => value.trim() === 'upgrade') ||
      req.headers['sec-websocket-version'] !== '13' ||
      typeof key !== 'string' || !/^[A-Za-z0-9+/]{22}==$/.test(key)) {
   socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n')
   return
  }
  const accept = createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64')
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n')
  socket.setNoDelay(true)
  sockets.add(socket)
  const client = {}
  client.wire = websocket(socket, raw => message(client, raw), () => {
   sockets.delete(socket)
   leave(client, true)
  })
  if (head.length) client.wire.receive(head)
 })
 const close = server.close.bind(server)
 server.close = callback => {
  for (const room of rooms.values()) removeRoom(room, {type:'room_closed', reason:'shutdown'})
  for (const socket of sockets) socket.destroy()
  return close(callback)
 }
 return server
}

if (process.argv[1] && realpathSync(process.argv[1]).toLowerCase() === realpathSync(fileURLToPath(import.meta.url)).toLowerCase()) {
 const server = createServer()
 server.listen(Number(process.env.PORT || 8000), '0.0.0.0', () => {
  const {port} = server.address()
  const host = process.env.LAN_HOST || process.env.COMPUTERNAME || process.env.HOSTNAME || '0.0.0.0'
  console.log('Local  http://localhost:' + port + '/')
  console.log('LAN    http://' + host + ':' + port + '/')
  if (process.env.KEEP_ALIVE_PROD !== '0' && (process.env.RENDER || process.env.KEEP_ALIVE_PROD === '1')) {
   keepAliveState.enabled = true
   setTimeout(runKeepAlivePing, 8_000).unref()
   setInterval(runKeepAlivePing, keepAliveState.intervalSec * 1000).unref()
   console.log('KeepAlive enabled -> ' + keepAliveState.targetUrl + ' every ' + keepAliveState.intervalSec + 's (06:00-02:00 GMT+7)')
  }
 })
}
