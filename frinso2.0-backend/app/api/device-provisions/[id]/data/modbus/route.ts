import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { publishModbusConfig, isConnected } from '@/lib/mqtt'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

// ✅ CORS Preflight
export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ======================================================
   GET /api/device-provisions/[id]/data/modbus
   Fetch device info + firmware + parameters + modbus config
====================================================== */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    console.log(`📡 GET /data/modbus - Device ID: ${deviceId}`)

    // 🔥 FETCH DEVICE PROVISION
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: {
        id: true,
        imeiNumber: true,
        deviceName: true,
        deviceAlias: true,
      },
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    console.log(`✅ Device found: ${device.deviceName}`)

    // 🔥 FETCH LATEST DEVICE DATA (for firmware + parameters)
    const latestData = await prisma.deviceData.findFirst({
      where: { deviceId },
      orderBy: { timestamp: 'desc' },
      select: {
        id: true,
        timestamp: true,
        rssi: true,
        firmwareVersion: true,
        rawPayload: true,
      }
    })

    let parameters: string[] = []
    let firmwareVersion = 'N/A'
    let lastDataAt = '--/--/---- --:--'

    if (latestData) {
      lastDataAt = new Date(latestData.timestamp).toLocaleString('en-US', {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      })
      firmwareVersion = latestData.firmwareVersion || 'N/A'

      // 🔥 Extract parameters from rawPayload.Int_val
      if (latestData.rawPayload) {
        const payload = latestData.rawPayload as any
        if (payload.Int_val && typeof payload.Int_val === 'object') {
          parameters = Object.keys(payload.Int_val)
          console.log(`✅ Parameters extracted: ${parameters.length}`)
        } else if (payload.int_val) {
          parameters = Object.keys(payload.int_val)
        }
      }
    }

    // 🔥 FETCH MODBUS CONFIG
    const modbusConfig = await prisma.modbusConfig.findUnique({
      where: { deviceId }
    })

    console.log(`✅ Modbus config: ${modbusConfig ? 'Found' : 'Not found'}`)

    // 🔥 BUILD RESPONSE
    const response = {
      success: true,
      device: {
        id: device.id,
        imeiNumber: device.imeiNumber,
        deviceName: device.deviceName,
        deviceAlias: device.deviceAlias || '',
        firmwareVersion,
        parameters,
        lastDataAt,
      },
      config: modbusConfig ? {
        id: modbusConfig.id,
        type: modbusConfig.type,
        status: modbusConfig.status,
        config: modbusConfig.configJson,
        sensors: modbusConfig.sensorsJson,
        lastAppliedAt: modbusConfig.lastAppliedAt,
        failureReason: modbusConfig.failureReason,
        mqttTopic: modbusConfig.mqttTopic,
        createdAt: modbusConfig.createdAt,
        updatedAt: modbusConfig.updatedAt,
      } : null
    }

    return NextResponse.json(response, { headers: corsHeaders })
  } catch (err) {
    console.error('❌ GET /data/modbus error:', err)
    return NextResponse.json(
      { error: 'Failed to fetch device data', details: String(err) },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ======================================================
   POST /api/device-provisions/[id]/data/modbus
   Save Modbus Config - ONLY IF DEVICE IS CONNECTED
====================================================== */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)
    const body = await req.json()

    console.log(`📝 POST /data/modbus - Device ID: ${deviceId}`)
    console.log(`📋 Type: ${body.type}, Sensors: ${body.sensors?.length || 0}`)

    // ========== VALIDATION ==========
    if (!deviceId || isNaN(deviceId)) {
      return NextResponse.json(
        { error: 'Invalid device ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!body.type || !['rtu', 'tcp'].includes(body.type)) {
      return NextResponse.json(
        { error: 'Config type must be "rtu" or "tcp"' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!body.config || typeof body.config !== 'object') {
      return NextResponse.json(
        { error: 'Config object is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!Array.isArray(body.sensors)) {
      return NextResponse.json(
        { error: 'Sensors must be an array' },
        { status: 400, headers: corsHeaders }
      )
    }

    // ========== CHECK DEVICE EXISTS ==========
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: { id: true, imeiNumber: true, deviceName: true }
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // 🔥 CHECK IF DEVICE IS CONNECTED (CRITICAL CHECK)
    console.log(`🔍 Checking if device ${device.imeiNumber} is connected...`)

    const deviceStatus = await prisma.device.findUnique({
      where: { deviceId: device.imeiNumber }
    })

    const isOnline = deviceStatus?.isOnline || false

    console.log(`📡 Device status: ${isOnline ? 'CONNECTED ✅' : 'DISCONNECTED ❌'}`)

    if (!isOnline) {
      return NextResponse.json(
        { 
          error: 'Cannot configure disconnected device',
          message: 'Device must be connected to configure Modbus settings',
          deviceStatus: 'DISCONNECTED'
        },
        { status: 400, headers: corsHeaders }
      )
    }

    // ========== VALIDATE RTU CONFIG ==========
    if (body.type === 'rtu') {
      const { baudRate, stopBits, parity, wordLength } = body.config

      if (!baudRate || stopBits === undefined || parity === undefined || !wordLength) {
        return NextResponse.json(
          { error: 'RTU: All fields required (baudRate, stopBits, parity, wordLength)' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate Baud Rate
      const validBaudRates = [9600, 19200, 38400, 57600, 115200]
      if (!validBaudRates.includes(Number(baudRate))) {
        return NextResponse.json(
          { error: 'Invalid baud rate. Must be one of: 9600, 19200, 38400, 57600, 115200' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate Stop Bits
      const stopBitsNum = Number(stopBits)
      if (stopBitsNum !== 1 && stopBitsNum !== 2) {
        return NextResponse.json(
          { error: 'Stop bits must be 1 or 2' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate Parity
      const validParities = [0, 1, 2] // 0=None, 1=Even, 2=Odd
      const parityNum = Number(parity)
      if (!validParities.includes(parityNum)) {
        return NextResponse.json(
          { error: 'Invalid parity. Must be 0 (None), 1 (Even), or 2 (Odd)' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate Word Length
      const validWordLengths = [7, 8]
      const wordLengthNum = Number(wordLength)
      if (!validWordLengths.includes(wordLengthNum)) {
        return NextResponse.json(
          { error: 'Word length must be 7 or 8' },
          { status: 400, headers: corsHeaders }
        )
      }

      console.log(`✅ RTU Config valid - Baud: ${baudRate}, Stop: ${stopBits}`)
    }

    // ========== VALIDATE TCP CONFIG ==========
    if (body.type === 'tcp') {
      const { ipAddress, port, unitId } = body.config

      if (!ipAddress || !port || !unitId) {
        return NextResponse.json(
          { error: 'TCP: All fields required (ipAddress, port, unitId)' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate IP address format
      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/
      if (!ipRegex.test(ipAddress)) {
        return NextResponse.json(
          { error: 'Invalid IP address format' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate IP octets
      const octets = ipAddress.split('.')
      for (const octet of octets) {
        const num = Number(octet)
        if (num < 0 || num > 255) {
          return NextResponse.json(
            { error: 'Invalid IP address - octets must be between 0 and 255' },
            { status: 400, headers: corsHeaders }
          )
        }
      }

      // Validate port range
      const portNum = Number(port)
      if (portNum < 1 || portNum > 65535) {
        return NextResponse.json(
          { error: 'Port must be between 1 and 65535' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Validate Unit ID
      const unitIdNum = Number(unitId)
      if (unitIdNum < 1 || unitIdNum > 247) {
        return NextResponse.json(
          { error: 'Unit ID must be between 1 and 247' },
          { status: 400, headers: corsHeaders }
        )
      }

      console.log(`✅ TCP Config valid - IP: ${ipAddress}, Port: ${port}`)
    }

    // ========== VALIDATE SENSORS ==========
    if (body.sensors && body.sensors.length > 0) {
      for (const sensor of body.sensors) {
        if (!sensor.parameterName) {
          return NextResponse.json(
            { error: 'All sensors must have a parameter name' },
            { status: 400, headers: corsHeaders }
          )
        }

        // Validate register address
        const address = Number(sensor.registerAddress)
        if (isNaN(address) || address < 0 || address > 65535) {
          return NextResponse.json(
            { error: `Register address must be between 0 and 65535 for sensor: ${sensor.parameterName}` },
            { status: 400, headers: corsHeaders }
          )
        }

        // Validate slave ID / Unit ID
        const slaveId = Number(sensor.slaveId)
        if (isNaN(slaveId) || slaveId < 1 || slaveId > 247) {
          return NextResponse.json(
            { error: `Slave ID must be between 1 and 247 for sensor: ${sensor.parameterName}` },
            { status: 400, headers: corsHeaders }
          )
        }

        // Validate register type
        const validRegisterTypes = ['Holding Register', 'Input Register', 'Coil Status', 'Discrete Input']
        if (!validRegisterTypes.includes(sensor.registerType)) {
          return NextResponse.json(
            { error: `Invalid register type for sensor: ${sensor.parameterName}` },
            { status: 400, headers: corsHeaders }
          )
        }

        console.log(`✅ Sensor validated: ${sensor.parameterName}`)
      }

      console.log(`✅ ${body.sensors.length} sensors validated`)
    } else {
      return NextResponse.json(
        { error: 'At least one sensor is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    console.log(`✅ Device ${device.imeiNumber} is CONNECTED - Saving config`)

    // ========== SAVE OR UPDATE MODBUS CONFIG ==========
    const mqttTopic = `nanopi/gateway/command/${device.imeiNumber}`
    
    const modbusConfig = await prisma.modbusConfig.upsert({
      where: { deviceId: deviceId },
      update: {
        type: body.type,
        configJson: body.config,
        sensorsJson: body.sensors,
        status: 'PENDING',
        mqttTopic: mqttTopic,
        mqttSentAt: new Date(),
        updatedAt: new Date()
      },
      create: {
        deviceId: deviceId,
        type: body.type,
        configJson: body.config,
        sensorsJson: body.sensors,
        status: 'PENDING',
        mqttTopic: mqttTopic,
        mqttSentAt: new Date(),
      }
    })

    console.log(`✅ Config saved - Status: ${modbusConfig.status}, MQTT Topic: ${mqttTopic}`)

    // 🔥 PUBLISH TO MQTT USING YOUR EXISTING CLIENT
    const mqttConnected = isConnected()
    console.log(`📡 MQTT Broker Status: ${mqttConnected ? 'CONNECTED ✅' : 'DISCONNECTED ⚠️'}`)

    let mqttPublished = false
    if (mqttConnected) {
      mqttPublished = publishModbusConfig(device.imeiNumber, {
        type: body.type as 'rtu' | 'tcp',
        config: body.config,
        sensors: body.sensors,
      })
    } else {
      console.warn(
        `⚠️ MQTT broker not connected. Config saved in database but device delivery delayed.`
      )
    }

    // ========== RETURN SUCCESS ==========
    return NextResponse.json(
      {
        success: true,
        message: `${body.type.toUpperCase()} configuration saved successfully!${
          mqttPublished 
            ? ' Device will receive settings immediately via MQTT.' 
            : ' Device will receive settings when MQTT broker comes online.'
        }`,
        config: {
          id: modbusConfig.id,
          type: modbusConfig.type,
          status: modbusConfig.status,
          sensorsCount: body.sensors?.length || 0,
          createdAt: modbusConfig.createdAt,
          updatedAt: modbusConfig.updatedAt
        },
        device: {
          id: device.id,
          imei: device.imeiNumber,
          name: device.deviceName,
        },
        mqtt: {
          topic: mqttTopic,
          published: mqttPublished,
          connected: mqttConnected,
        }
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ POST /data/modbus error:', error)
    return NextResponse.json(
      { error: 'Failed to save configuration', details: String(error) },
      { status: 500, headers: corsHeaders }
    )
  }
}