// ==========================================
// lib/mqtt.ts
// SINGLETON MQTT SERVICE
// ==========================================

import mqtt, { MqttClient, IClientOptions } from 'mqtt'

const MQTT_BROKER_URL = process.env.MQTT_BROKER_URL || 'mqtt://device.frinso.io:1883'
const MQTT_USERNAME = process.env.MQTT_USERNAME || 'frinso'
const MQTT_PASSWORD = process.env.MQTT_PASSWORD || 'frinso2024'
const MQTT_CLIENT_ID = `frinso-backend-${process.pid}-${Date.now()}`

let client: MqttClient | null = null
let connected = false
let connecting = false

const mqttOptions: IClientOptions = {
  clientId: MQTT_CLIENT_ID,
  username: MQTT_USERNAME,
  password: MQTT_PASSWORD,
  clean: true,
  keepalive: 60,
  reconnectPeriod: 5000,
  connectTimeout: 30000,
}

async function connect(): Promise<MqttClient> {
  if (client && connected) {
    return client
  }

  if (connecting) {
    return new Promise((resolve, reject) => {
      const maxWait = 30000
      const startTime = Date.now()
      const checkInterval = setInterval(() => {
        if (connected && client) {
          clearInterval(checkInterval)
          resolve(client)
        }
        if (Date.now() - startTime > maxWait) {
          clearInterval(checkInterval)
          reject(new Error('Connection timeout'))
        }
      }, 100)
    })
  }

  connecting = true

  return new Promise((resolve, reject) => {
    console.log(`🔌 MQTT: Connecting to ${MQTT_BROKER_URL}...`)
    
    client = mqtt.connect(MQTT_BROKER_URL, mqttOptions)

    const timeout = setTimeout(() => {
      connecting = false
      reject(new Error('Connection timeout'))
    }, 30000)

    client.on('connect', () => {
      clearTimeout(timeout)
      connected = true
      connecting = false
      console.log('✅ MQTT: Connected')
      resolve(client!)
    })

    client.on('error', (err) => {
      clearTimeout(timeout)
      console.error('❌ MQTT Error:', err.message)
      connected = false
      connecting = false
      reject(err)
    })

    client.on('close', () => {
      connected = false
    })

    client.on('reconnect', () => {
      console.log('🔄 MQTT: Reconnecting...')
    })
  })
}

async function publish(topic: string, payload: any): Promise<void> {
  if (!client || !connected) {
    await connect()
  }

  return new Promise((resolve, reject) => {
    const message = typeof payload === 'string' ? payload : JSON.stringify(payload)
    
    console.log(`📤 MQTT PUBLISH to ${topic}`)
    console.log(`   Size: ${message.length} bytes`)

    client!.publish(topic, message, { qos: 1 }, (err) => {
      if (err) {
        console.error(`❌ Publish failed: ${err.message}`)
        reject(err)
      } else {
        console.log(`✅ Published successfully`)
        resolve()
      }
    })
  })
}

function isConnected(): boolean {
  return connected && client !== null && client.connected
}

async function disconnect(): Promise<void> {
  if (client) {
    return new Promise((resolve) => {
      client!.end(true, {}, () => {
        client = null
        connected = false
        resolve()
      })
    })
  }
}

export default {
  connect,
  publish,
  isConnected,
  disconnect,
}