// ==========================================
// instrumentation.ts
// NEXT.JS INSTRUMENTATION - RUNS ON SERVER START
// ==========================================

/**
 * This file is automatically loaded by Next.js on server startup.
 * It initializes the MQTT listener service.
 * 
 * Place this file in the root of your project (next to package.json)
 * or in the src directory if using src/ folder structure.
 */

export async function register() {
  // Only run on server side (not edge runtime)
  if (process.env.NEXT_RUNTIME === 'nodejs') {
    console.log('\n🔧 Running Next.js instrumentation...')
    
    // Dynamically import to avoid bundling issues
    const { initializeMqttListener } = await import('@/lib/mqttStartup')
    
    // Initialize MQTT listener
    await initializeMqttListener()
  }
}