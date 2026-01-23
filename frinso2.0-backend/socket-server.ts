// import { createServer } from 'http'
// import { Server as IOServer } from 'socket.io'
// import mqtt from 'mqtt'
// import { PrismaClient } from '@prisma/client'

// const prisma = new PrismaClient()

// const httpServer = createServer()

// const io = new IOServer(httpServer, {
//   path: '/api/socket',
//   cors: {
//     origin: '*',
//   },
//   transports: ['websocket'],
// })

// io.on('connection', (socket) => {
//   console.log('🔌 WebSocket connected:', socket.id)

//   socket.on('disconnect', () => {
//     console.log('🔴 WebSocket disconnected:', socket.id)
//   })
// })

// // ================= MQTT =================

// const mqttClient = mqtt.connect('mqtt://device.frinso.io:1883', {
//   clientId: `frinso-backend-${process.pid}`,
//   clean: false,
// })

// mqttClient.on('connect', () => {
//   console.log('✅ MQTT connected')

//   mqttClient.subscribe('publish/frinsocloud1200')
// })

// mqttClient.on('message', (topic, payload) => {
//   console.log('📥 MQTT MESSAGE ARRIVED')

//   let data: any
//   try {
//     data = JSON.parse(payload.toString())
//   } catch {
//     data = payload.toString()
//   }

//   io.emit('mqtt_message', {
//     topic,
//     payload: data,
//     timestamp: new Date().toISOString(),
//   })
// })

// // ================= START =================

// httpServer.listen(3000, () => {
//   console.log('🚀 Socket + MQTT server running on http://localhost:3000')
// })
