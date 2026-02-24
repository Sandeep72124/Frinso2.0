import mqtt from 'mqtt'
import { prisma } from '@/lib/prisma'
import { normalizeKey } from './normalize'
import { processRealTimeAlerts } from '@/lib/alert-engine'
const client = mqtt.connect('mqtt://device.frinso.io:1883')

client.on('connect', () => {
  console.log('✅ MQTT Subscriber Connected')
  client.subscribe('publish/frinsocloud1200')
})

client.on('message', async (topic, message) => {
  try {
    const payload = JSON.parse(message.toString())
    const intVal = payload.Int_val || {}

    const imei = payload['Device Id']
    if (!imei) return

    // 1️⃣ Find device
    const device = await prisma.deviceProvision.findUnique({
      where: { imeiNumber: imei },
      include: { template: { include: { solution: true } } }
    })
    if (!device || !device.template?.solutionId) return

    // 2️⃣ Load solution parameters
    const params = await prisma.solutionParameter.findMany({
      where: { solutionId: device.template.solutionId }
    })

    // 3️⃣ Map incoming → standard names
    const mappedPayload: Record<string, number> = {}

    for (const param of params) {
      const paramKey = normalizeKey(param.name)

      for (const incomingKey of Object.keys(intVal)) {
        if (normalizeKey(incomingKey) === paramKey) {
          mappedPayload[param.name] =
            parseFloat(intVal[incomingKey]) * (param.scaling || 1)
        }
      }
    }

    // 4️⃣ Save to DB
    await prisma.deviceData.create({
      data: {
        deviceId: device.id,
        firmwareVersion: payload.Firm_Ver,
        rssi: payload.RSSI,
        rawPayload: payload,         // ORIGINAL
        mqttPayload: mappedPayload,  // CLEAN
        mqttTopic: topic
      }
    })
await processRealTimeAlerts(device, mappedPayload)
    // 5️⃣ Update device heartbeat
    await prisma.deviceProvision.update({
      where: { id: device.id },
      data: {
        isOnline: true,
        lastMqttDataAt: new Date()
      }
    })

    console.log(`📥 Data saved for ${imei}`, mappedPayload)

  } catch (err) {
    console.error('❌ MQTT ingest error', err)
  }
})
