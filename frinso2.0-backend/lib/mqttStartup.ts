// ==========================================
// lib/mqttStartup.ts
// MQTT LISTENER STARTUP - RUNS ON SERVER INITIALIZATION
// ==========================================

import mqtt from '@/lib/mqtt'

let initialized = false

/**
 * Initialize MQTT listener on server startup.
 * Call this from instrumentation.ts or a middleware.
 * 
 * This ensures MQTT connection persists and listens for:
 * - Device status updates
 * - Modbus configuration progress
 * - Sensor data
 */
export async function initializeMqttListener() {
  if (initialized) {
    console.log('✅ MQTT listener already initialized')
    return
  }

  try {
    console.log('\n' + '═'.repeat(50))
    console.log('🚀 INITIALIZING MQTT LISTENER SERVICE')
    console.log('═'.repeat(50))

    await mqtt.connect()

    initialized = true

    console.log('✅ MQTT listener service started successfully')
    console.log('   Listening for:')
    console.log('   - frinsocloud/device_status (command responses)')
    console.log('   - frinsocloud/response (AT command responses)')
    console.log('   - frinsocloud/mod_err (debug data)')
    console.log('   - Config_values/# (config dumps)')
    console.log('   - publish/frinsocloud1200 (sensor data)')
    console.log('═'.repeat(50) + '\n')
  } catch (err) {
    console.error('❌ Failed to initialize MQTT listener:', err)
  }
}

/**
 * Check if MQTT listener is initialized
 */
export function isMqttInitialized() {
  return initialized && mqtt.isConnected()
}

/**
 * Get MQTT connection status
 */
export function getMqttStatus() {
  return {
    initialized,
    connected: mqtt.isConnected(),
  }
}