#!/usr/bin/env node

/**
 * Test Script for HWRA Integration
 * Usage: node test-hwra.js [deviceImei]
 */

const mqtt = require('mqtt')

const MQTT_BROKER = process.env.MQTT_BROKER_URL || 'mqtt://localhost:1883'
const MQTT_USERNAME = process.env.MQTT_USERNAME || 'admin'
const MQTT_PASSWORD = process.env.MQTT_PASSWORD || 'password'

const deviceImei = process.argv[2] || '862360077743198'

// Sample test data
const testData = {
  imei: deviceImei,
  timestamp: new Date().toISOString(),
  flow: 125.5,
  totalizer: 5000.0,
  ph: 7.2,
  tds: 450,
  temperature: 28.5,
  cod: 80,
  bod: 30,
  tss: 50,
  do: 6.5,
  latitude: 19.0760,
  longitude: 72.8777,
  mode: 'normal', // or 'calibration'
}

console.log('🧪 HWRA Integration Test')
console.log('========================')
console.log(`Broker: ${MQTT_BROKER}`)
console.log(`Device IMEI: ${deviceImei}`)
console.log('\n📤 Publishing test data...\n')
console.log(JSON.stringify(testData, null, 2))

const client = mqtt.connect(MQTT_BROKER, {
  username: MQTT_USERNAME,
  password: MQTT_PASSWORD,
  clientId: `hwra_test_${Date.now()}`,
})

client.on('connect', () => {
  console.log('\n✅ Connected to MQTT broker')
  
  const topic = `device/${deviceImei}/data`
  
  client.publish(
    topic,
    JSON.stringify(testData),
    { qos: 1 },
    (err) => {
      if (err) {
        console.error('❌ Publish failed:', err.message)
      } else {
        console.log(`✅ Published to topic: ${topic}`)
        console.log('\n📋 Next steps:')
        console.log('1. Check HWRA forwarder service logs')
        console.log('2. Verify data was forwarded to target')
        console.log('3. Check EventLog in database for forwarding status')
      }
      
      client.end()
    }
  )
})

client.on('error', (err) => {
  console.error('❌ MQTT Error:', err.message)
  process.exit(1)
})