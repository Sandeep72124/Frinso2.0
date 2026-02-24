require('dotenv').config()
const mqtt = require('mqtt')
const axios = require('axios')
const prisma = require('./prisma')
const HwraEncryption = require('./encryption')

/* ================= MQTT CONNECT ================= */

const mqttClient = mqtt.connect(process.env.MQTT_BROKER_URL, {
  username: process.env.MQTT_USERNAME,
  password: process.env.MQTT_PASSWORD,
  clientId: `${process.env.MQTT_CLIENT_ID}_hwra_forwarder`,
  clean: true,
})

mqttClient.on('connect', () => {
  console.log('✅ HWRA Forwarder connected to MQTT')
  mqttClient.subscribe(process.env.MQTT_SUBSCRIBE_TOPIC)
})

mqttClient.on('error', (err) => {
  console.error('❌ MQTT connection error:', err.message)
})

/* ================= PARAMETER MAPPING ================= */

// Map your MQTT fields to ODAMS parameter keys
const PARAMETER_MAP = {
  flow: 'flow_inlet',
  totalizer: 'flow_inlet_totalizer',
  ph: 'ph',
  tds: 'tds',
  temperature: 'temperature',
  cod: 'cod',
  bod: 'bod',
  tss: 'tss',
  do: 'do',
  // Add more mappings as needed
}

const UNIT_MAP = {
  flow: 'm³/hr',
  totalizer: 'm³',
  ph: 'pH',
  tds: 'mg/L',
  temperature: '°C',
  cod: 'mg/L',
  bod: 'mg/L',
  tss: 'mg/L',
  do: 'mg/L',
}

/* ================= MESSAGE HANDLER ================= */

mqttClient.on('message', async (topic, message) => {
  try {
    const payload = JSON.parse(message.toString())
    const imei = payload.imei || payload.imeiNumber

    if (!imei) {
      console.log('⚠️ No IMEI in payload')
      return
    }

    /* 🔍 FETCH DEVICE + HWRA CONFIG */
    const device = await prisma.deviceProvision.findUnique({
      where: { imeiNumber: imei },
      include: { hwraConfig: true }
    })

    if (!device) {
      console.log(`⚠️ Device not found: ${imei}`)
      return
    }

    if (!device.hwraConfig) {
      console.log(`⚠️ No HWRA config for device: ${imei}`)
      return
    }

    if (!device.hwraConfig.isActive) {
      console.log(`⚠️ HWRA forwarding disabled for device: ${imei}`)
      return
    }

    const config = device.hwraConfig

    /* 🎯 ROUTE TO CORRECT TARGET */
    switch (config.targetType) {
      case 'CPCB':
        await forwardToCPCB(device, payload, config)
        break
      case 'HTTP':
        await forwardToHTTP(device, payload, config)
        break
      case 'MQTT':
        await forwardToMQTT(device, payload, config)
        break
      default:
        console.log(`⚠️ Unknown target type: ${config.targetType}`)
    }

  } catch (err) {
    console.error('❌ HWRA forward error:', err.message)
  }
})

/* ================= CPCB / ODAMS FORWARDER ================= */

async function forwardToCPCB(device, payload, config) {
  try {
    if (!config.userKey) {
      throw new Error('Missing userKey for CPCB integration')
    }

    // Get public key from config (you should store this in DB)
    const publicKey = config.targetHttpHeaders?.publicKey || process.env.CPCB_PUBLIC_KEY
    
    if (!publicKey) {
      throw new Error('Missing CPCB public key')
    }

    const encryption = new HwraEncryption(publicKey, config.userKey)

    // Build ODAMS compliant payload
    const timestamp = new Date(payload.timestamp || Date.now()).getTime()

    const params = []
    
    // Map your MQTT fields to ODAMS parameters
    for (const [key, value] of Object.entries(payload)) {
      if (PARAMETER_MAP[key] && value !== null && value !== undefined) {
        params.push({
          parameter: PARAMETER_MAP[key],
          value: parseFloat(value),
          unit: UNIT_MAP[key] || 'mg/L',
          timestamp: timestamp,
          flag: payload.mode === 'calibration' ? 'C' : 'U' // U=Normal, C=Calibration
        })
      }
    }

    if (params.length === 0) {
      console.log(`⚠️ No valid parameters to send for device ${device.imeiNumber}`)
      return
    }

    const odamsPayload = {
      data: [
        {
          stationId: config.abstractionStructureNumber || device.imeiNumber,
          device_data: [
            {
              deviceId: device.imeiNumber,
              params: params
            }
          ],
          latitude: parseFloat(device.latitude || payload.latitude || 0),
          longitude: parseFloat(device.longitude || payload.longitude || 0)
        }
      ]
    }

    // Encrypt and build request
    const apiRequest = encryption.buildApiRequest(
      odamsPayload, 
      config.abstractionStructureNumber || device.imeiNumber
    )

    // Send to CPCB
    const url = config.targetHttpUrl || 'https://cems.cpcb.gov.in/v1.0/industry/data'
    
    const response = await axios.post(url, apiRequest.body, {
      headers: apiRequest.headers,
      timeout: 15000
    })

    console.log(`✅ CPCB | IMEI=${device.imeiNumber} | Status=${response.status} | Response=${JSON.stringify(response.data)}`)

    // Log success to database
    await logForwardingEvent(device.id, 'CPCB', 'SUCCESS', response.data)

  } catch (error) {
    console.error(`❌ CPCB forward failed | IMEI=${device.imeiNumber} | Error=${error.message}`)
    
    // Log failure
    await logForwardingEvent(device.id, 'CPCB', 'FAILED', {
      error: error.message,
      response: error.response?.data
    })
  }
}

/* ================= HTTP FORWARDER ================= */

async function forwardToHTTP(device, payload, config) {
  try {
    if (!config.targetHttpUrl) {
      throw new Error('Missing targetHttpUrl')
    }

    // Build simple HTTP payload
    const httpPayload = {
      deviceId: device.imeiNumber,
      deviceName: device.deviceName,
      timestamp: payload.timestamp || new Date().toISOString(),
      data: payload
    }

    const headers = {
      'Content-Type': 'application/json',
      ...(config.targetHttpHeaders || {})
    }

    const response = await axios.post(
      config.targetHttpUrl,
      httpPayload,
      { headers, timeout: 10000 }
    )

    console.log(`✅ HTTP | IMEI=${device.imeiNumber} | URL=${config.targetHttpUrl} | Status=${response.status}`)

    await logForwardingEvent(device.id, 'HTTP', 'SUCCESS', response.data)

  } catch (error) {
    console.error(`❌ HTTP forward failed | IMEI=${device.imeiNumber} | Error=${error.message}`)
    await logForwardingEvent(device.id, 'HTTP', 'FAILED', { error: error.message })
  }
}

/* ================= MQTT FORWARDER ================= */

const externalMqttClients = new Map()

async function forwardToMQTT(device, payload, config) {
  try {
    if (!config.targetMqttBroker || !config.targetMqttTopic) {
      throw new Error('Missing MQTT broker or topic')
    }

    const clientKey = `${config.targetMqttBroker}_${config.targetMqttTopic}`

    // Reuse existing connection or create new
    let client = externalMqttClients.get(clientKey)
    
    if (!client || !client.connected) {
      client = mqtt.connect(config.targetMqttBroker, {
        username: config.targetMqttUsername,
        password: config.targetMqttPassword,
        clientId: `hwra_fwd_${device.imeiNumber}`,
        clean: true,
      })

      externalMqttClients.set(clientKey, client)

      await new Promise((resolve, reject) => {
        client.once('connect', resolve)
        client.once('error', reject)
        setTimeout(() => reject(new Error('Connection timeout')), 5000)
      })
    }

    const mqttPayload = {
      deviceId: device.imeiNumber,
      deviceName: device.deviceName,
      timestamp: payload.timestamp || new Date().toISOString(),
      ...payload
    }

    client.publish(
      config.targetMqttTopic,
      JSON.stringify(mqttPayload),
      { qos: 1 }
    )

    console.log(`✅ MQTT | IMEI=${device.imeiNumber} | Broker=${config.targetMqttBroker} | Topic=${config.targetMqttTopic}`)

    await logForwardingEvent(device.id, 'MQTT', 'SUCCESS', { topic: config.targetMqttTopic })

  } catch (error) {
    console.error(`❌ MQTT forward failed | IMEI=${device.imeiNumber} | Error=${error.message}`)
    await logForwardingEvent(device.id, 'MQTT', 'FAILED', { error: error.message })
  }
}

/* ================= LOGGING ================= */

async function logForwardingEvent(deviceId, targetType, status, details) {
  try {
    await prisma.eventLog.create({
      data: {
        eventType: 'HWRA_FORWARD',
        user: 'system',
        deviceName: `Device_${deviceId}`,
        description: `${targetType} forward: ${status}`,
        status: status === 'SUCCESS' ? 'success' : 'failed',
      }
    })
  } catch (err) {
    console.error('Failed to log event:', err.message)
  }
}

/* ================= GRACEFUL SHUTDOWN ================= */

process.on('SIGINT', async () => {
  console.log('\n⏹️ Shutting down HWRA forwarder...')
  mqttClient.end()
  
  for (const client of externalMqttClients.values()) {
    client.end()
  }
  
  await prisma.$disconnect()
  process.exit(0)
})

console.log('🚀 HWRA Forwarder Service Started')