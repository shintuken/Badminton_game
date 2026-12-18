export class OnlineClient {
 constructor(onMessage = () => {}) {
  this.onMessage = onMessage
  this.clearRoom()
 }
 clearRoom() {
  this.code = this.token = this.role = null
  this.rtt = null
 }
 connect() {
  if (this.socket?.readyState === WebSocket.OPEN) return Promise.resolve()
  if (this.opening) return this.opening
  const protocol = location.protocol === 'https:' ? 'wss://' : 'ws://'
  const ws = new WebSocket(protocol + location.host + '/ws')
  this.socket = ws
  this.opening = new Promise((resolve, reject) => {
   ws.addEventListener('open', () => {
    if (this.socket !== ws) return reject(new Error('Đã hủy kết nối'))
    this.opening = null
    this.ping()
    this.pings = setInterval(() => this.ping(), 2000)
    resolve()
   }, {once:true})
   ws.addEventListener('close', () => {
    reject(new Error('Không thể kết nối máy chủ'))
    if (this.socket !== ws) return
    this.socket = this.opening = null
    clearInterval(this.pings)
    if (this.code && this.token) {
     if (!this.reconnectUntil) {
      this.reconnectUntil = performance.now() + 15000
      this.onMessage({type:'connection_lost', graceMs:15000})
     }
     this.scheduleReconnect()
    }
   }, {once:true})
  })
  ws.addEventListener('message', ({data}) => {
   if (this.socket !== ws) return
   const msg = JSON.parse(data)
   if (['room_created','room_joined','rejoined'].includes(msg.type)) {
    Object.assign(this, {code:msg.code, token:msg.token, role:msg.role})
    this.reconnectUntil = 0
   }
   if (msg.type === 'pong' && Number.isFinite(msg.t)) this.rtt = Math.max(0, performance.now() - msg.t)
   if (msg.type === 'room_closed' || (msg.type === 'peer_left' && this.role === 'guest')) this.clearRoom()
   if (msg.type === 'error' && this.reconnectUntil) {
    this.leave()
    this.onMessage({type:'room_closed', reason:'timeout'})
    return
   }
   this.onMessage(msg)
  })
  return this.opening
 }
 scheduleReconnect() {
  if (!this.code || !this.reconnectUntil) return
  clearTimeout(this.retry)
  if (performance.now() >= this.reconnectUntil) {
   this.leave()
   this.onMessage({type:'room_closed', reason:'timeout'})
   return
  }
  this.retry = setTimeout(() => {
   this.rejoinRoom(this.code, this.token).catch(() => this.scheduleReconnect())
  }, 500)
 }
 send(type, fields = {}) {
  if (this.socket?.readyState !== WebSocket.OPEN) return false
  this.socket.send(JSON.stringify({...fields, type}))
  return true
 }
 ping() { this.send('ping', {t:performance.now()}) }
 async request(type, fields) { await this.connect(); this.send(type, fields) }
 createRoom(fields) { return this.request('create_room', fields) }
 joinRoom(fields) { return this.request('join_room', fields) }
 rejoinRoom(code, token) { return this.request('rejoin_room', {code, token}) }
 updateLobby(fields) { return this.send('lobby_update', fields) }
 sendInput(fields) { return this.send('input', fields) }
 sendSnapshot(state) {
  if (this.socket?.bufferedAmount < 32768) return this.send('snapshot', {state})
  return false
 }
 sendEvent(name, player, data, state) { return this.send('event', {name, player, data, state}) }
 skipFlow() { return this.send('flow_skip') }
 leave() {
  this.send('leave_room')
  clearInterval(this.pings)
  clearTimeout(this.retry)
  this.reconnectUntil = 0
  const ws = this.socket
  this.socket = this.opening = null
  this.clearRoom()
  ws?.close()
 }
}
