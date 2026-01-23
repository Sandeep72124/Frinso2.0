require('dotenv').config()
const mqtt = require('mqtt')

const client = mqtt.connect(process.env.MQTT_BROKER_URL, {
  username: process.env.MQTT_USERNAME,
  password: process.env.MQTT_PASSWORD,
  clientId: 'frinso-backend-test', // 👈 IMPORTANT
  clean: true,
})

client.on('connect', () => {
  console.log('✅ Connected to broker')

  client.subscribe(process.env.MQTT_SUBSCRIBE_TOPIC, (err) => {
    if (err) {
      console.error('❌ Subscribe error:', err)
    } else {
      console.log('📡 Subscribed OK')
    }
  })
})
