import { Server as IOServer } from 'socket.io'

let io: IOServer | null = null

export function initSocket(server: any) {
  io = new IOServer(server, {
    path: '/api/socket',
    cors: { origin: '*' },
    transports: ['websocket'],
  })

  io.on('connection', (socket) => {
    console.log('🔌 WebSocket connected:', socket.id)

    socket.on('disconnect', () => {
      console.log('🔴 WebSocket disconnected:', socket.id)
    })
  })

  return io
}

export function emitMqttMessage(data: any) {
  if (!io) {
    console.warn('⚠️ Socket not initialized')
    return
  }

  io.emit('mqtt_message', data)
}
