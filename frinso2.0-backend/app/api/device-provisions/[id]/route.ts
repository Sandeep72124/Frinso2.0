import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ======================================================
   GET → GET SINGLE DEVICE WITH MODBUS STATUS
====================================================== */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params
    const deviceId = Number(params.id)

    // 🔥 FETCH DEVICE PROVISION DATA
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        user: { select: { name: true, email: true } },
        template: { 
          select: { 
            name: true,
            sensors: true
          } 
        },
        tagGroup: { select: { name: true } },
      },
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // 🔥 FETCH REAL-TIME STATUS FROM DEVICE TABLE
    let isOnline = false
    let lastSeen = null
    let rssi = null

    try {
      const deviceStatus = await prisma.device.findUnique({
        where: { deviceId: device.imeiNumber },
      })

      if (deviceStatus) {
        isOnline = deviceStatus.isOnline
        lastSeen = deviceStatus.lastSeen
        rssi = deviceStatus.rssi
      }
    } catch (err) {
      console.error('⚠️ Error fetching device status from Device table:', err)
    }

    // 🔥 CHECK MODBUS CONFIG STATUS FROM DATABASE
    let deviceStatus = 'INACTIVE'  // Default: no config
    let modbusConfigStatus = null

    try {
      const modbusConfig = await prisma.modbusConfig.findUnique({
        where: { deviceId: deviceId },
        select: { status: true, type: true }
      })

      if (modbusConfig) {
        // 🔥 Use exact status from database
        modbusConfigStatus = modbusConfig.status
        
        // Set device status based on Modbus config status
        if (modbusConfigStatus === 'PENDING' || modbusConfigStatus === 'ACTIVE') {
          deviceStatus = 'ACTIVE'
        } else {
          deviceStatus = 'INACTIVE'
        }
        
        console.log(`✅ Modbus Config: ${modbusConfig.type}, Status: ${modbusConfig.status} → Device: ${deviceStatus}`)
      } else {
        console.log(`⚠️ No Modbus config for device ${deviceId} → Device: INACTIVE`)
      }
    } catch (err) {
      console.log('⚠️ Error checking Modbus config:', err)
    }

    // 🔥 GENERATE EMOX STATUS STRING (based on online status)
    const emoxStatus = isOnline 
      ? `Connected ${lastSeen ? new Date(lastSeen).toLocaleString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }) : new Date().toLocaleString('en-US', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        })}`
      : 'Disconnected N/A'

    // 🔥 BUILD RESPONSE
    const response = {
      id: device.id,
      imei: device.imeiNumber,
      imeiNumber: device.imeiNumber,
      name: device.deviceName,
      deviceName: device.deviceName,
      alias: device.deviceAlias,
      deviceAlias: device.deviceAlias,
      latitude: device.latitude,
      longitude: device.longitude,
      
      // 🔥 STATUS FIELDS
      status: deviceStatus,  // ← Based on Modbus config from DB
      isOnline: isOnline,    // ← Real device connection status
      emoxStatus: emoxStatus,
      
      // Organization
      organizationId: device.organizationId,
      organization: device.organization?.name || null,
      organizationName: device.organization?.name || null,
      
      // Vendor
      vendorId: device.vendorId,
      vendor: device.vendor?.name || null,
      vendorName: device.vendor?.name || null,
      
      // User
      userId: device.userId,
      user: device.user?.name || 'Unknown',
      userName: device.user?.name || 'Unknown',
      userEmail: device.user?.email || '',
      
      // Template
      templateId: device.templateId,
      template: device.template?.name ?? null,
      templateName: device.template?.name ?? null,
      sensors: device.template?.sensors ?? [],
      
      // Tag Group
      tagGroupId: device.tagGroupId,
      tagGroup: device.tagGroup?.name ?? null,
      tagGroupName: device.tagGroup?.name ?? null,
      
      // Timestamps
      createdAt: device.createdAt,
      lastSeen: lastSeen,
      rssi: rssi,
      
      // Modbus Config Info
      modbusConfigStatus: modbusConfigStatus
    }

    return NextResponse.json({ 
      ...response,
      device: response
    }, { headers: corsHeaders })
  } catch (e) {
    console.error('❌ GET device error:', e)
    return NextResponse.json(
      { error: 'Failed to load device', details: String(e) },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ======================================================
   PUT → FULL UPDATE (EDIT DEVICE)
====================================================== */
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params
    const deviceId = Number(params.id)
    const body = await req.json()

    if (!body.imeiNumber || !body.deviceName || !body.deviceAlias || !body.userId) {
      return NextResponse.json(
        { error: 'Missing required fields: imeiNumber, deviceName, deviceAlias, userId' },
        { status: 400, headers: corsHeaders }
      )
    }

    const device = await prisma.deviceProvision.update({
      where: { id: deviceId },
      data: {
        imeiNumber: body.imeiNumber,
        deviceName: body.deviceName,
        deviceAlias: body.deviceAlias,
        latitude: body.latitude || null,
        longitude: body.longitude || null,
        organizationId: body.organizationId ? Number(body.organizationId) : null,
        vendorId: body.vendorId ? Number(body.vendorId) : null,
        userId: Number(body.userId),
        templateId: body.templateId ? Number(body.templateId) : null,
        tagGroupId: body.tagGroupId ? Number(body.tagGroupId) : null,
      },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        user: { select: { name: true } },
        template: { select: { name: true } },
        tagGroup: { select: { name: true } },
      },
    })

    return NextResponse.json(
      {
        success: true,
        device: {
          id: device.id,
          imeiNumber: device.imeiNumber,
          deviceName: device.deviceName,
          deviceAlias: device.deviceAlias,
          organizationName: device.organization?.name || null,
          vendorName: device.vendor?.name || null,
          userName: device.user?.name || 'Unknown',
        },
      },
      { headers: corsHeaders }
    )
  } catch (e: any) {
    console.error('❌ PUT device error:', e)
    return NextResponse.json(
      { error: 'Update failed', details: String(e) },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ======================================================
   PATCH → PARTIAL UPDATE
====================================================== */
export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params
    const deviceId = Number(params.id)
    const body = await req.json()

    const updateData: any = {}
    if (body.deviceName !== undefined) updateData.deviceName = body.deviceName
    if (body.deviceAlias !== undefined) updateData.deviceAlias = body.deviceAlias
    if (body.latitude !== undefined) updateData.latitude = body.latitude
    if (body.longitude !== undefined) updateData.longitude = body.longitude
    if (body.templateId !== undefined) updateData.templateId = body.templateId ? Number(body.templateId) : null
    if (body.tagGroupId !== undefined) updateData.tagGroupId = body.tagGroupId ? Number(body.tagGroupId) : null

    const device = await prisma.deviceProvision.update({
      where: { id: deviceId },
      data: updateData,
    })

    return NextResponse.json(
      { success: true, device },
      { headers: corsHeaders }
    )
  } catch (e) {
    console.error('❌ PATCH device error:', e)
    return NextResponse.json(
      { error: 'Patch failed', details: String(e) },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ======================================================
   DELETE → REMOVE DEVICE
====================================================== */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params
    const deviceId = Number(params.id)

    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      select: { imeiNumber: true }
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Delete related data
    try {
      await prisma.deviceData.deleteMany({
        where: { deviceId: deviceId },
      })
    } catch (err) {
      console.log('⚠️ No DeviceData to delete')
    }

    try {
      await prisma.device.delete({
        where: { deviceId: device.imeiNumber }
      })
    } catch (err) {
      console.log('⚠️ Device not found in Device table')
    }

    try {
      await prisma.modbusConfig.delete({
        where: { deviceId: deviceId }
      })
    } catch (err) {
      console.log('⚠️ No Modbus config to delete')
    }

    await prisma.deviceProvision.delete({
      where: { id: deviceId },
    })

    return NextResponse.json(
      { success: true, message: 'Device deleted successfully' },
      { headers: corsHeaders }
    )
  } catch (e) {
    console.error('❌ DELETE device error:', e)
    return NextResponse.json(
      { error: 'Delete failed', details: String(e) },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ======================================================
   POST → SAVE MODBUS CONFIGURATION
====================================================== */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const params = await context.params
    const deviceId = Number(params.id)
    const body = await req.json()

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

    // Validate RTU
    if (body.type === 'rtu') {
      const { baudRate, stopBits, parity, wordLength } = body.config
      if (!baudRate || stopBits === undefined || parity === undefined || !wordLength) {
        return NextResponse.json(
          { error: 'RTU: All fields required' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    // Validate TCP
    if (body.type === 'tcp') {
      const { ipAddress, port, unitId } = body.config
      if (!ipAddress || !port || !unitId) {
        return NextResponse.json(
          { error: 'TCP: All fields required' },
          { status: 400, headers: corsHeaders }
        )
      }

      const ipRegex = /^(\d{1,3}\.){3}\d{1,3}$/
      if (!ipRegex.test(ipAddress)) {
        return NextResponse.json(
          { error: 'Invalid IP address format' },
          { status: 400, headers: corsHeaders }
        )
      }

      const portNum = Number(port)
      if (portNum < 1 || portNum > 65535) {
        return NextResponse.json(
          { error: 'Port must be between 1 and 65535' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    // Validate sensors
    if (body.sensors.length > 0) {
      for (const sensor of body.sensors) {
        if (!sensor.parameterName) {
          return NextResponse.json(
            { error: 'All sensors must have a parameter name' },
            { status: 400, headers: corsHeaders }
          )
        }

        const address = Number(sensor.registerAddress)
        if (isNaN(address) || address < 0 || address > 65535) {
          return NextResponse.json(
            { error: `Register address must be between 0 and 65535` },
            { status: 400, headers: corsHeaders }
          )
        }

        const slaveId = Number(sensor.slaveId)
        if (isNaN(slaveId) || slaveId < 1 || slaveId > 247) {
          return NextResponse.json(
            { error: `Slave ID must be between 1 and 247` },
            { status: 400, headers: corsHeaders }
          )
        }
      }
    }

    // Check device exists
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

    // Save config with status = PENDING
    const modbusConfig = await prisma.modbusConfig.upsert({
      where: { deviceId: deviceId },
      update: {
        type: body.type,
        configJson: body.config,
        sensorsJson: body.sensors,
        status: 'PENDING',
        mqttSentAt: new Date(),
        updatedAt: new Date()
      },
      create: {
        deviceId: deviceId,
        type: body.type,
        configJson: body.config,
        sensorsJson: body.sensors,
        status: 'PENDING',
        mqttSentAt: new Date(),
      }
    })

    console.log(`✅ Config saved: ${body.type.toUpperCase()}, Status: PENDING`)

    return NextResponse.json(
      {
        success: true,
        message: `${body.type.toUpperCase()} configuration saved successfully!`,
        deviceStatus: 'ACTIVE',
        config: {
          id: modbusConfig.id,
          type: modbusConfig.type,
          status: modbusConfig.status,
          sensorsCount: body.sensors.length,
        },
        device: {
          id: device.id,
          imei: device.imeiNumber,
          name: device.deviceName,
        },
        mqttTopic: `nanopi/gateway/command/${device.imeiNumber}`
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ POST Modbus Config Error:', error)
    return NextResponse.json(
      { error: 'Failed to save configuration', details: String(error) },
      { status: 500, headers: corsHeaders }
    )
  }
}