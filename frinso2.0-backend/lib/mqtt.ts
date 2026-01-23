import mqtt from 'mqtt'
import { PrismaClient } from '@prisma/client'
import { emitMqttMessage } from '@/lib/socket'

const prisma = new PrismaClient()

const mqttClient = mqtt.connect(process.env.MQTT_BROKER_URL!, {
  clientId: `frinso-${process.pid}`,
  reconnectPeriod: 5000,
  keepalive: 60,
  connectTimeout: 4000,
})

// ========== CONNECTION EVENTS ==========
mqttClient.on('connect', () => {
  console.log('✅ MQTT connected')
  
  // Subscribe to data topics
  mqttClient.subscribe(process.env.MQTT_TOPIC!)
  
  // Subscribe to Modbus command responses
  mqttClient.subscribe('nanopi/gateway/response/#')
  
  console.log('📡 Subscribed to MQTT topics')
})

mqttClient.on('error', (error) => {
  console.error('❌ MQTT Error:', error.message)
})

mqttClient.on('offline', () => {
  console.warn('⚠️ MQTT Offline - Will attempt reconnection...')
})

mqttClient.on('reconnect', () => {
  console.log('🔄 MQTT Attempting to reconnect...')
})

mqttClient.on('disconnect', () => {
  console.log('📴 MQTT Disconnected')
})

// ========== MESSAGE HANDLER ==========
mqttClient.on('message', async (topic, payload) => {
  let data: any

  try {
    data = JSON.parse(payload.toString())
  } catch {
    return
  }

  // 🔥 HANDLE DEVICE DATA MESSAGES
  if (topic === process.env.MQTT_TOPIC) {
    const imei = data['Device Id']
    if (!imei) return

    try {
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
            organizationId: 1, // existing org
          },
        })

        console.log(`✅ Device inserted: ${imei}`)
      } else {
        // Update device status
        await prisma.device.update({
          where: { deviceId: imei },
          data: {
            isOnline: true,
            lastSeen: new Date(),
            rssi: data.RSSI ? String(data.RSSI) : null,
          },
        })
      }
    } catch (err) {
      console.error('❌ Device insert/update failed:', err)
    }

    // 🔥 frontend live emit
    emitMqttMessage({
      topic,
      payload: data,
      timestamp: new Date().toISOString(),
    })
  }

  // 🔥 HANDLE MODBUS RESPONSE MESSAGES
  if (topic.includes('nanopi/gateway/response')) {
    console.log(`📨 Modbus Response received on ${topic}:`, data)
    
    // Extract IMEI from topic or payload
    const imei = data.deviceId || data['Device Id']
    if (!imei) return

    try {
      // Find device provision
      const device = await prisma.deviceProvision.findFirst({
        where: { imeiNumber: imei },
      })

      if (!device) return

      // Update Modbus config status
      if (data.status) {
        await prisma.modbusConfig.update({
          where: { deviceId: device.id },
          data: {
            status: data.status, // ACTIVE, FAILED, etc.
            lastAppliedAt: new Date(),
            failureReason: data.failureReason || null,
          },
        })

        console.log(`✅ Modbus config status updated for device ${imei}: ${data.status}`)
      }
    } catch (err) {
      console.error('❌ Modbus response handling failed:', err)
    }

    // Emit to frontend
    emitMqttMessage({
      topic,
      payload: data,
      timestamp: new Date().toISOString(),
    })
  }
})

// ========== EXPORT FUNCTIONS ==========

/**
 * Publish Modbus configuration to device
 * @param imei Device IMEI number
 * @param config Modbus configuration object
 * @returns true if published, false if not connected
 */
export function publishModbusConfig(
  imei: string,
  config: {
    type: 'rtu' | 'tcp'
    config: Record<string, any>
    sensors: Record<string, any>[]
  }
): boolean {
  const topic = `nanopi/gateway/command/${imei}`
  
  if (!mqttClient.connected) {
    console.warn(`⚠️ MQTT not connected. Cannot publish to ${topic}`)
    return false
  }

  const payload = JSON.stringify({
    type: config.type,
    config: config.config,
    sensors: config.sensors,
    publishedAt: new Date().toISOString(),
  })

  // 🔥 FIX: qos must be 0 or 1, not object
  mqttClient.publish(topic, payload, { qos: 1, retain: true }, (error) => {
    if (error) {
      console.error(`❌ Failed to publish to ${topic}:`, error.message)
    } else {
      console.log(`✅ Modbus config published to ${topic}`)
      console.log(`📦 Payload:`, JSON.stringify(config, null, 2))
    }
  })

  return true
}

/**
 * Check if MQTT client is connected
 */
export function isConnected(): boolean {
  return mqttClient.connected
}

/**
 * Get MQTT client instance
 */
export function getMQTTClientInstance() {
  return mqttClient
}

/**
 * Subscribe to additional topics
 */
export function subscribeTopic(topic: string): void {
  if (!mqttClient.connected) {
    console.warn(`⚠️ MQTT not connected. Cannot subscribe to ${topic}`)
    return
  }

  // 🔥 FIX: qos as number, not object
  mqttClient.subscribe(topic, { qos: 1 }, (error) => {
    if (error) {
      console.error(`❌ Failed to subscribe to ${topic}:`, error.message)
    } else {
      console.log(`✅ Subscribed to ${topic}`)
    }
  })
}

/**
 * Publish to arbitrary topic
 */
export function publishMessage(
  topic: string,
  message: Record<string, any> | string,
  options?: { qos?: 0 | 1; retain?: boolean }
): boolean {
  if (!mqttClient.connected) {
    console.warn(`⚠️ MQTT not connected. Cannot publish to ${topic}`)
    return false
  }

  const payload = typeof message === 'string' ? message : JSON.stringify(message)

  // 🔥 FIX: Default options with proper types
  const publishOptions = {
    qos: (options?.qos ?? 1) as 0 | 1,
    retain: options?.retain ?? false,
  }

  mqttClient.publish(topic, payload, publishOptions, (error) => {
    if (error) {
      console.error(`❌ Failed to publish to ${topic}:`, error.message)
    } else {
      console.log(`✅ Published to ${topic}`)
    }
  })

  return true
}

export default mqttClient