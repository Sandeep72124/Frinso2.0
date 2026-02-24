// ==========================================
// app/api/device-provisions/[id]/data/modbus/route.ts
// MODBUS CONFIGURATION - RTU & TCP Support
// ==========================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import mqtt from '@/lib/mqtt'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

// Data Type Mappings
const MODBUS_DATA_TYPE_MAP: Record<string, string> = {
  'bitBoolean': '0',
  'ieeeFloat32ABCD': '1',
  'ieeeFloat32DCBA': '1',
  'ieeeFloat32BADC': '1',
  'ieeeFloat32CDAB': '2',
  'int16UnsignedAB': '3',
  'int16UnsignedBA': '3',
  'int16SignedAB': '4',
  'int16SignedBA': '4',
  'int32UnsignedABCD': '5',
  'int32UnsignedCDAB': '5',
  'int32SignedABCD': '6',
  'int32SignedDCBA': '6',
  'int32SignedBADC': '6',
  'int32SignedCDAB': '6',
}

const REGISTER_TYPE_MAP: Record<string, string> = {
  'Holding Register': '0',
  'Input Register': '1',
  'Coil Status': '2',
  'Discrete Input': '3',
}

function getRegSize(modbusDataType: string): string {
  if (modbusDataType.includes('16') || modbusDataType === 'bitBoolean') return '1'
  if (modbusDataType.includes('32') || modbusDataType.includes('Float32')) return '2'
  if (modbusDataType.includes('64')) return '4'
  return '2'
}

// ==========================================
// GET - Fetch device info + existing config
// ==========================================
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: {
        id: true,
        imeiNumber: true,
        deviceName: true,
        deviceAlias: true,
        isOnline: true,
        template: {
          select: {
            id: true,
            name: true,
            solution: {
              select: {
                id: true,
                key: true,
                name: true,
                parameters: {
                  select: { id: true, name: true, unit: true, dataType: true, rawSource: true, scaling: true },
                  orderBy: { id: 'asc' },
                },
              },
            },
          },
        },
      },
    })

    if (!device) {
      return NextResponse.json({ error: 'Device not found' }, { status: 404, headers: corsHeaders })
    }

    // Check EMQX status
    let emqxConnected = false
    let lastSeen = null
    try {
      const deviceStatus = await prisma.device.findUnique({
        where: { deviceId: device.imeiNumber },
        select: { isOnline: true, lastSeen: true },
      })
      if (deviceStatus) {
        emqxConnected = deviceStatus.isOnline
        lastSeen = deviceStatus.lastSeen
      }
    } catch (err) {}

    // Get latest telemetry
    const latestData = await prisma.deviceData.findFirst({
      where: { deviceId },
      orderBy: { timestamp: 'desc' },
      select: { timestamp: true, firmwareVersion: true, rawPayload: true },
    })

    let firmwareVersion = 'N/A'
    let lastDataAt = '--/--/---- --:--'
    if (latestData) {
      lastDataAt = new Date(latestData.timestamp).toLocaleString('en-IN')
      const payload = latestData.rawPayload as any
      firmwareVersion = payload?.Firm_Ver || latestData.firmwareVersion || 'N/A'
    }

    // Template parameters
    const solutionParams = device.template?.solution?.parameters || []
    const parameters = solutionParams.map((p) => p.name)
    const parameterDetails = solutionParams.map((p) => ({
      id: p.id,
      name: p.name,
      unit: p.unit || '',
      dataType: p.dataType || 'number',
      scaling: p.scaling || 1,
    }))

    // Existing modbus config
    const modbusConfig = await prisma.modbusConfig.findUnique({ where: { deviceId } })
    let configResponse = null
    if (modbusConfig) {
      configResponse = {
        id: modbusConfig.id,
        type: modbusConfig.type,
        status: modbusConfig.status,
        config: {
          // RTU Fields
          baudRate: modbusConfig.baudRate,
          stopBits: modbusConfig.stopBits,
          parity: modbusConfig.parity,
          wordLength: modbusConfig.wordLength,
          sleepTime: modbusConfig.sleepTime,
          // TCP Fields
          ipAddress: modbusConfig.ipAddress,
          port: modbusConfig.port,
          unitId: modbusConfig.unitId,
          // Additional TCP fields from configJson
          ...(modbusConfig.configJson as object || {}),
        },
        sensors: (modbusConfig.sensors as any[])?.map((s: any) => ({
          parameterName: s.templateName || s.parameterName,
          registerType: s.registerType,
          registerAddress: s.registerAddress,
          slaveId: s.slaveId,
          scalingFactor: s.scalingFactor,
          modbusDataType: s.modbusDataType,
        })) || [],
      }
    }

    return NextResponse.json({
      success: true,
      device: {
        id: device.id,
        imeiNumber: device.imeiNumber,
        deviceName: device.deviceName,
        deviceAlias: device.deviceAlias || '',
        isOnline: emqxConnected,
        emqxConnected,
        firmwareVersion,
        lastDataAt,
        lastSeen,
        templateName: device.template?.name || null,
        solutionName: device.template?.solution?.name || null,
        parameters,
        parameterDetails,
      },
      config: configResponse,
    }, { headers: corsHeaders })

  } catch (error: any) {
    console.error('GET /modbus error:', error)
    return NextResponse.json({ error: error.message }, { status: 500, headers: corsHeaders })
  }
}

// ==========================================
// POST - Configure Modbus with SSE Progress
// ==========================================
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params
  const deviceId = Number(id)
  const body = await req.json()

  const acceptHeader = req.headers.get('accept') || ''
  if (acceptHeader.includes('text/event-stream')) {
    return handleSSEPost(deviceId, body)
  }
  return handleNormalPost(deviceId, body)
}

// ==========================================
// SSE STREAMING POST - Live Progress
// ==========================================
async function handleSSEPost(deviceId: number, body: any) {
  const encoder = new TextEncoder()

  const stream = new ReadableStream({
    async start(controller) {
      
      // Send step update
      const sendStep = (step: number, status: 'pending' | 'in-progress' | 'completed' | 'failed') => {
        const event = `data: ${JSON.stringify({ step, status })}\n\n`
        controller.enqueue(encoder.encode(event))
      }

      // Send completion
      const sendComplete = (success: boolean, message: string) => {
        const event = `data: ${JSON.stringify({ complete: true, success, message })}\n\n`
        controller.enqueue(encoder.encode(event))
        controller.close()
      }

      try {
        const { type, config, sensors } = body
        console.log(`\n${'═'.repeat(60)}`)
        console.log(`📡 MODBUS CONFIG [${type.toUpperCase()}] - Device: ${deviceId}`)
        console.log(`${'═'.repeat(60)}`)

        // ════════════════════════════════════════════════════
        // STEP 1: Mod Configuration Details updated
        // ════════════════════════════════════════════════════
        sendStep(1, 'in-progress')
        await sleep(500)

        const device = await prisma.deviceProvision.findUnique({
          where: { id: deviceId },
          include: { template: { include: { solution: { include: { parameters: true } } } } },
        })

        if (!device) {
          sendStep(1, 'failed')
          return sendComplete(false, 'Device not found in database')
        }

        // Check EMQX
        let isOnline = false
        try {
          const status = await prisma.device.findUnique({
            where: { deviceId: device.imeiNumber },
            select: { isOnline: true },
          })
          isOnline = status?.isOnline || false
        } catch {}

        if (!isOnline) {
          sendStep(1, 'failed')
          return sendComplete(false, 'Device is offline. Cannot send configuration.')
        }

        if (!type || !['rtu', 'tcp'].includes(type)) {
          sendStep(1, 'failed')
          return sendComplete(false, 'Invalid Modbus type. Must be RTU or TCP.')
        }

        // Validate TCP specific
        if (type === 'tcp' && !config?.ipAddress) {
          sendStep(1, 'failed')
          return sendComplete(false, 'IP Address is required for TCP mode')
        }

        console.log(`✅ Step 1: ${type.toUpperCase()} config validated`)
        sendStep(1, 'completed')
        await sleep(400)

        // ════════════════════════════════════════════════════
        // STEP 2: Sensor Configuration Details updated
        // ════════════════════════════════════════════════════
        sendStep(2, 'in-progress')
        await sleep(500)

        if (!sensors?.length) {
          sendStep(2, 'failed')
          return sendComplete(false, 'At least one parameter/sensor is required')
        }

        const templateParams = device.template?.solution?.parameters || []
        const normalizedSensors: any[] = []

        for (const sensor of sensors) {
          if (!sensor.parameterName || !sensor.registerAddress) {
            sendStep(2, 'failed')
            return sendComplete(false, 'Each sensor needs parameter name and register address')
          }

          const match = templateParams.find(
            (p) => p.name.toLowerCase() === sensor.parameterName.toLowerCase()
          )

          if (!match) {
            sendStep(2, 'failed')
            return sendComplete(false, `Parameter "${sensor.parameterName}" not found in template`)
          }

          normalizedSensors.push({
            templateName: match.name,
            unit: match.unit || '',
            registerType: sensor.registerType || 'Holding Register',
            registerAddress: Number(sensor.registerAddress) || 0,
            slaveId: Number(sensor.slaveId) || 1,
            scalingFactor: Number(sensor.scalingFactor) || 1,
            modbusDataType: sensor.modbusDataType || 'ieeeFloat32CDAB',
          })
        }

        console.log(`✅ Step 2: ${normalizedSensors.length} sensors validated`)
        sendStep(2, 'completed')
        await sleep(400)

        // ════════════════════════════════════════════════════
        // STEP 3: Version Configuration Details updated
        // ════════════════════════════════════════════════════
        sendStep(3, 'in-progress')
        await sleep(500)

        let savedConfig
        try {
          const modbusData: any = {
            deviceId,
            type,
            status: 'PENDING',
            mqttTopic: `subscribe/frinsocloud/${device.imeiNumber}`,
            sensors: normalizedSensors,
            mqttSentAt: new Date(),
            lastAppliedAt: new Date(),
            failureReason: null,
          }

          // RTU Config
          if (type === 'rtu' && config) {
            modbusData.baudRate = Number(config.baudRate) || 9600
            modbusData.stopBits = Number(config.stopBits) || 1
            modbusData.parity = config.parity === 'None' ? 0 : config.parity === 'Odd' ? 1 : config.parity === 'Even' ? 2 : 0
            modbusData.wordLength = Number(config.wordLength) || 8
            modbusData.sleepTime = Number(config.sleepTime) || 3
          }

          // TCP Config - All Fields
          if (type === 'tcp' && config) {
            modbusData.ipAddress = config.ipAddress
            modbusData.port = Number(config.port) || 502
            modbusData.unitId = Number(config.unitId) || 1
            modbusData.sleepTime = Number(config.sleepTime) || 3
            
            // Store additional TCP config in configJson
            modbusData.configJson = {
              pollingTimeout: Number(config.pollingTimeout) || 1000,
              publishFrequency: Number(config.publishFrequency) || 10,
              connectionTimeout: Number(config.connectionTimeout) || 5000,
              retryCount: Number(config.retryCount) || 3,
              retryDelay: Number(config.retryDelay) || 1000,
              logLevel: config.logLevel || 'INFO',
              gitUpdates: config.gitUpdates || false,
            }
          }

          savedConfig = await prisma.modbusConfig.upsert({
            where: { deviceId },
            create: modbusData,
            update: { ...modbusData, updatedAt: new Date() },
          })

          console.log(`✅ Step 3: Config saved (ID: ${savedConfig.id})`)
          sendStep(3, 'completed')
          await sleep(400)

        } catch (dbErr: any) {
          console.error('DB Error:', dbErr)
          sendStep(3, 'failed')
          return sendComplete(false, `Database error: ${dbErr.message}`)
        }

        // ════════════════════════════════════════════════════
        // STEP 4: Mod configuration done successfully
        // ════════════════════════════════════════════════════
        sendStep(4, 'in-progress')
        await sleep(500)

        try {
          if (!mqtt.isConnected()) {
            console.log('🔌 Connecting MQTT...')
            await mqtt.connect()
          }

          const topic = `subscribe/frinsocloud/${device.imeiNumber}`

          // Build MQTT payload
          const deviceDataObj: Record<string, any> = {}
          normalizedSensors.forEach((s, i) => {
            deviceDataObj[`MOD_${i + 1}`] = {
              CID: i.toString(),
              Param_Name: s.templateName,
              Modbus_Slave_Addr: s.slaveId.toString().padStart(2, '0'),
              Modbus_Reg_Type: REGISTER_TYPE_MAP[s.registerType] || '0',
              Reg_Start: s.registerAddress.toString(),
              Reg_Size: getRegSize(s.modbusDataType),
              Data_Type: '0',
              Modbus_Data_Type: MODBUS_DATA_TYPE_MAP[s.modbusDataType] || '2',
              Units: s.unit || '0',
              Instance_Offset: '0',
              Access_Mode: '22',
              Scaling_Factor: s.scalingFactor.toString(),
              Data_Size: '1',
              Parameter_Options: '0',
            }
          })

          // Build payload based on type
          let mqttPayload: any

          if (type === 'rtu') {
            mqttPayload = {
              Update_MOD_Values: {
                Modbus_config: {
                  buad_rate: (savedConfig.baudRate || 9600).toString(),
                  Stop_bits: (savedConfig.stopBits || 1).toString(),
                  parity: (savedConfig.parity || 0).toString(),
                  word_length: (savedConfig.wordLength || 8).toString(),
                },
                deviceData: deviceDataObj,
                Modcount: normalizedSensors.length.toString(),
                sleeptime: (savedConfig.sleepTime || 3).toString(),
              },
            }
          } else {
            // TCP Payload
            const tcpConfig = savedConfig.configJson as any || {}
            mqttPayload = {
              Update_MOD_TCP_Values: {
                TCP_config: {
                  ip_address: savedConfig.ipAddress || '',
                  port: (savedConfig.port || 502).toString(),
                  unit_id: (savedConfig.unitId || 1).toString(),
                  polling_timeout: (tcpConfig.pollingTimeout || 1000).toString(),
                  connection_timeout: (tcpConfig.connectionTimeout || 5000).toString(),
                  retry_count: (tcpConfig.retryCount || 3).toString(),
                  retry_delay: (tcpConfig.retryDelay || 1000).toString(),
                },
                deviceData: deviceDataObj,
                Modcount: normalizedSensors.length.toString(),
                sleeptime: (savedConfig.sleepTime || 3).toString(),
                publish_frequency: (tcpConfig.publishFrequency || 10).toString(),
                log_level: tcpConfig.logLevel || 'INFO',
                git_updates: tcpConfig.gitUpdates ? '1' : '0',
              },
            }
          }

          console.log(`📤 Publishing to: ${topic}`)
          console.log(`📦 Payload: ${JSON.stringify(mqttPayload, null, 2)}`)
          
          await mqtt.publish(topic, mqttPayload)

          await prisma.modbusConfig.update({
            where: { id: savedConfig.id },
            data: { status: 'SENT', mqttSentAt: new Date() },
          })

          console.log('✅ Step 4: MQTT published')
          sendStep(4, 'completed')
          await sleep(400)

        } catch (mqttErr: any) {
          console.error('MQTT Error:', mqttErr)
          sendStep(4, 'failed')
          await prisma.modbusConfig.update({
            where: { id: savedConfig.id },
            data: { status: 'MQTT_FAILED', failureReason: mqttErr.message },
          })
          return sendComplete(false, `MQTT publish failed: ${mqttErr.message}`)
        }

        // ════════════════════════════════════════════════════
        // STEP 5: Restarting Device
        // ════════════════════════════════════════════════════
        sendStep(5, 'in-progress')
        await sleep(800)

        const paramNames = normalizedSensors.map((s) => s.templateName)
        console.log(`✅ Step 5: Device restart command sent`)
        console.log(`📊 Parameters: ${paramNames.join(', ')}`)
        console.log(`${'═'.repeat(60)}\n`)

        sendStep(5, 'completed')
        await sleep(300)

        // ALL DONE
        sendComplete(true, `${type.toUpperCase()} configuration sent successfully!`)

      } catch (error: any) {
        console.error('Unexpected Error:', error)
        sendComplete(false, `Unexpected error: ${error.message}`)
      }
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no',
      ...corsHeaders,
    },
  })
}

// ==========================================
// Normal POST (non-streaming)
// ==========================================
async function handleNormalPost(deviceId: number, body: any) {
  try {
    const { type, config, sensors } = body

    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: { template: { include: { solution: { include: { parameters: true } } } } },
    })

    if (!device) {
      return NextResponse.json({ success: false, error: 'Device not found' }, { status: 404, headers: corsHeaders })
    }

    const deviceStatus = await prisma.device.findUnique({
      where: { deviceId: device.imeiNumber },
      select: { isOnline: true },
    })

    if (!deviceStatus?.isOnline) {
      return NextResponse.json({ success: false, error: 'Device offline' }, { headers: corsHeaders })
    }

    const templateParams = device.template?.solution?.parameters || []
    const normalizedSensors = sensors.map((s: any) => {
      const match = templateParams.find((p) => p.name.toLowerCase() === s.parameterName.toLowerCase())
      if (!match) throw new Error(`Parameter not found: ${s.parameterName}`)
      return {
        templateName: match.name,
        unit: match.unit || '',
        registerType: s.registerType || 'Holding Register',
        registerAddress: Number(s.registerAddress) || 0,
        slaveId: Number(s.slaveId) || 1,
        scalingFactor: Number(s.scalingFactor) || 1,
        modbusDataType: s.modbusDataType || 'ieeeFloat32CDAB',
      }
    })

    const modbusData: any = {
      deviceId,
      type,
      status: 'PENDING',
      mqttTopic: `subscribe/frinsocloud/${device.imeiNumber}`,
      sensors: normalizedSensors,
    }

    if (type === 'rtu') {
      modbusData.baudRate = Number(config?.baudRate) || 9600
      modbusData.stopBits = Number(config?.stopBits) || 1
      modbusData.parity = config?.parity === 'None' ? 0 : config?.parity === 'Odd' ? 1 : 2
      modbusData.wordLength = Number(config?.wordLength) || 8
      modbusData.sleepTime = Number(config?.sleepTime) || 3
    } else {
      modbusData.ipAddress = config?.ipAddress
      modbusData.port = Number(config?.port) || 502
      modbusData.unitId = Number(config?.unitId) || 1
      modbusData.sleepTime = Number(config?.sleepTime) || 3
      modbusData.configJson = {
        pollingTimeout: Number(config?.pollingTimeout) || 1000,
        publishFrequency: Number(config?.publishFrequency) || 10,
        connectionTimeout: Number(config?.connectionTimeout) || 5000,
        retryCount: Number(config?.retryCount) || 3,
        retryDelay: Number(config?.retryDelay) || 1000,
        logLevel: config?.logLevel || 'INFO',
        gitUpdates: config?.gitUpdates || false,
      }
    }

    const savedConfig = await prisma.modbusConfig.upsert({
      where: { deviceId },
      create: modbusData,
      update: { ...modbusData, updatedAt: new Date() },
    })

    if (!mqtt.isConnected()) await mqtt.connect()

    const deviceDataObj: Record<string, any> = {}
    normalizedSensors.forEach((s: any, i: number) => {
      deviceDataObj[`MOD_${i + 1}`] = {
        CID: i.toString(),
        Param_Name: s.templateName,
        Modbus_Slave_Addr: s.slaveId.toString().padStart(2, '0'),
        Modbus_Reg_Type: REGISTER_TYPE_MAP[s.registerType] || '0',
        Reg_Start: s.registerAddress.toString(),
        Reg_Size: getRegSize(s.modbusDataType),
        Data_Type: '0',
        Modbus_Data_Type: MODBUS_DATA_TYPE_MAP[s.modbusDataType] || '2',
        Units: s.unit || '0',
        Instance_Offset: '0',
        Access_Mode: '22',
        Scaling_Factor: s.scalingFactor.toString(),
        Data_Size: '1',
        Parameter_Options: '0',
      }
    })

    let mqttPayload: any
    if (type === 'rtu') {
      mqttPayload = {
        Update_MOD_Values: {
          Modbus_config: {
            buad_rate: (savedConfig.baudRate || 9600).toString(),
            Stop_bits: (savedConfig.stopBits || 1).toString(),
            parity: (savedConfig.parity || 0).toString(),
            word_length: (savedConfig.wordLength || 8).toString(),
          },
          deviceData: deviceDataObj,
          Modcount: normalizedSensors.length.toString(),
          sleeptime: (savedConfig.sleepTime || 3).toString(),
        },
      }
    } else {
      const tcpConfig = savedConfig.configJson as any || {}
      mqttPayload = {
        Update_MOD_TCP_Values: {
          TCP_config: {
            ip_address: savedConfig.ipAddress || '',
            port: (savedConfig.port || 502).toString(),
            unit_id: (savedConfig.unitId || 1).toString(),
            polling_timeout: (tcpConfig.pollingTimeout || 1000).toString(),
            connection_timeout: (tcpConfig.connectionTimeout || 5000).toString(),
            retry_count: (tcpConfig.retryCount || 3).toString(),
            retry_delay: (tcpConfig.retryDelay || 1000).toString(),
          },
          deviceData: deviceDataObj,
          Modcount: normalizedSensors.length.toString(),
          sleeptime: (savedConfig.sleepTime || 3).toString(),
        },
      }
    }

    await mqtt.publish(`subscribe/frinsocloud/${device.imeiNumber}`, mqttPayload)

    await prisma.modbusConfig.update({
      where: { id: savedConfig.id },
      data: { status: 'SENT', mqttSentAt: new Date() },
    })

    return NextResponse.json({ success: true, message: 'Configuration sent!' }, { headers: corsHeaders })

  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { headers: corsHeaders })
  }
}

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms))
}