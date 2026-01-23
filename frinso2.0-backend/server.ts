import 'dotenv/config'
import { createServer } from 'http'
import next from 'next'
import { Server as IOServer } from 'socket.io'
import mqtt from 'mqtt'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const dev = true
const app = next({ dev })
const handle = app.getRequestHandler()

app.prepare().then(() => {
  // 🔹 HTTP + Next
  const server = createServer((req, res) => {
    handle(req, res)
  })

  // 🔹 Socket.IO
  const io = new IOServer(server, {
    path: '/api/socket',
    cors: { origin: '*' },
    transports: ['websocket'],
  })

  io.on('connection', (socket) => {
    console.log('🔌 WebSocket connected:', socket.id)
  })

  // 🔹 MQTT
  const mqttClient = mqtt.connect(process.env.MQTT_BROKER_URL!, {
    clientId: `frinso-${Date.now()}`,
    clean: true,
  })

  mqttClient.on('connect', () => {
    console.log('✅ MQTT connected')

    mqttClient.subscribe(process.env.MQTT_SUBSCRIBE_TOPIC!, (err) => {
      if (err) {
        console.error('❌ MQTT subscribe failed', err)
      } else {
        console.log('📡 Subscribed to', process.env.MQTT_SUBSCRIBE_TOPIC)
      }
    })
  })

  mqttClient.on('error', (err) => {
    console.error('❌ MQTT error', err)
  })

  mqttClient.on('message', async (topic, payload) => {
    console.log('📥 MQTT MESSAGE RECEIVED ON', topic)

    let data: any
    try {
      data = JSON.parse(payload.toString())
    } catch {
      console.error('❌ Invalid JSON payload')
      return
    }

    const imei = data['Device Id']
    if (!imei) {
      console.warn('⚠️ IMEI missing in payload')
      return
    }

    try {
      // 1️⃣ Update Device table (isOnline status)
      const exists = await prisma.device.findUnique({
        where: { deviceId: imei },
      })

      if (!exists) {
        await prisma.device.create({
          data: {
            deviceId: imei,
            isOnline: true,
            lastSeen: new Date(),
            rssi: data.RSSI ? String(data.RSSI) : null,
            organizationId: 1, // must exist
          },
        })

        console.log('✅ Device inserted:', imei)
      } else {
        await prisma.device.update({
          where: { deviceId: imei },
          data: {
            isOnline: true,
            lastSeen: new Date(),
            rssi: data.RSSI ? String(data.RSSI) : null,
          },
        })
      }

      // 2️⃣ 🔥 Find DeviceProvision record (for foreign key)
      const deviceProvision = await prisma.deviceProvision.findUnique({
        where: { imeiNumber: imei },
      })

      if (deviceProvision) {
        // 3️⃣ 🔥 Save MQTT data to DeviceData table
        await prisma.deviceData.create({
          data: {
            deviceId: deviceProvision.id, // Foreign key to DeviceProvision
            timestamp: new Date(),
            rssi: data.RSSI ? parseFloat(data.RSSI) : null,
            firmwareVersion: data.Firm_Ver || null,
            rawPayload: data, // 🔥 Store complete MQTT payload (including Int_val)
          },
        })

        console.log('✅ MQTT data saved to DeviceData for device:', imei)
      } else {
        console.warn(`⚠️ DeviceProvision not found for IMEI: ${imei}`)
      }
    } catch (e) {
      console.error('❌ Database error:', e)
    }

    // 4️⃣ 🔥 Emit to frontend
    io.emit('mqtt_message', {
      topic,
      payload: data,
      timestamp: new Date().toISOString(),
    })
  })

  // ================= DEVICE OFFLINE WATCHDOG =================

  // ⏱️ 5 minutes threshold
  const OFFLINE_AFTER_MS = 5 * 60 * 1000

  setInterval(async () => {
    try {
      const now = new Date()

      const expiredDevices = await prisma.device.findMany({
        where: {
          isOnline: true,
          lastSeen: {
            lt: new Date(Date.now() - OFFLINE_AFTER_MS),
          },
        },
        select: {
          deviceId: true,
        },
      })

      if (expiredDevices.length === 0) return

      for (const d of expiredDevices) {
        await prisma.device.update({
          where: { deviceId: d.deviceId },
          data: {
            isOnline: false,
          },
        })

        // 🔥 notify frontend about OFFLINE
        io.emit('device_status', {
          deviceId: d.deviceId,
          isOnline: false,
          timestamp: now.toISOString(),
        })

        console.log('🔴 Device marked OFFLINE:', d.deviceId)
      }
    } catch (err) {
      console.error('❌ Offline watchdog error:', err)
    }
  }, 60 * 1000) // run every 1 minute

  // 🔹 START
  server.listen(3000, () => {
    console.log('🚀 Server running on http://localhost:3000')
  })
})