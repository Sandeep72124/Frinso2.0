import mqtt from 'mqtt'
import { handleMqttMessage } from '@/lib/mqttIngest'

const client = mqtt.connect(process.env.MQTT_BROKER_URL!)

client.on('connect', () => {
  console.log('✅ MQTT Connected')
  client.subscribe('publish/frinsocloud1200')
})

client.on('message', async (topic, message) => {
  try {
    const payload = JSON.parse(message.toString())
    await handleMqttMessage(topic, payload)
  } catch (err) {
    console.error('MQTT parse error', err)
  }
})

export default client
