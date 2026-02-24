// ==========================================
// app/api/device-provisions/[id]/route.ts
// SMART DEVICE STATUS BASED ON MODBUS CONFIG + DATA FLOW
// ==========================================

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
   GET → GET SINGLE DEVICE WITH SMART STATUS DETECTION
   
   🔥 STATUS LOGIC:
   - ACTIVE: Modbus configured + data receiving within (sleepTime * 2) minutes
   - PENDING: Modbus configured but waiting for first data
   - INACTIVE: No config OR no recent data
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
            templateSensors: true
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

    // 🔥 FETCH REAL-TIME EMQX STATUS FROM DEVICE TABLE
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
      console.error('⚠️ Error fetching device status:', err)
    }

    // 🔥 CHECK MODBUS CONFIG FROM DATABASE
    let modbusConfig = null
    let sleepTimeMinutes = 3  // Default sleep time

    try {
      modbusConfig = await prisma.modbusConfig.findUnique({
        where: { deviceId: deviceId },
        select: { 
          id: true,
          status: true, 
          type: true,
          sleepTime: true,
          mqttSentAt: true,
          lastAppliedAt: true,
          sensors: true,
        }
      })

      if (modbusConfig?.sleepTime) {
        sleepTimeMinutes = modbusConfig.sleepTime
      }
    } catch (err) {
      console.log('⚠️ Error checking Modbus config:', err)
    }

    // 🔥 CHECK LATEST DATA FROM DeviceData TABLE
    let lastDataAt: Date | null = null
    let hasRecentData = false
    let dataAgeMinutes = 0

    try {
      const latestData = await prisma.deviceData.findFirst({
        where: { deviceId: deviceId },
        orderBy: { timestamp: 'desc' },
        select: { timestamp: true }
      })

      if (latestData) {
        lastDataAt = latestData.timestamp
        
        // 🔥 Check if data is recent (within sleepTime * 2 + 1 minute buffer)
        const now = new Date()
        dataAgeMinutes = (now.getTime() - new Date(lastDataAt).getTime()) / (1000 * 60)
        const threshold = (sleepTimeMinutes * 2) + 1  // sleepTime * 2 + 1 minute buffer
        
        hasRecentData = dataAgeMinutes <= threshold
        
        console.log(`📊 Device ${deviceId}: Last data ${dataAgeMinutes.toFixed(1)} min ago, threshold ${threshold} min, hasRecentData: ${hasRecentData}`)
      }
    } catch (err) {
      console.log('⚠️ Error checking latest data:', err)
    }

    // 🔥 SMART STATUS DETERMINATION
    let deviceStatus = 'INACTIVE'
    let statusReason = 'No Modbus configuration'
    let statusColor = 'gray'

    if (modbusConfig) {
      const configStatus = modbusConfig.status

      if (configStatus === 'SENT' || configStatus === 'ACTIVE') {
        // Config was successfully sent to device
        if (hasRecentData) {
          // ✅ Data is flowing within expected interval
          deviceStatus = 'ACTIVE'
          statusReason = `Data receiving (every ${sleepTimeMinutes} min)`
          statusColor = 'green'
        } else if (lastDataAt) {
          // ⚠️ Config sent but no recent data
          deviceStatus = 'INACTIVE'
          statusReason = `No data for ${Math.round(dataAgeMinutes)} min (expected every ${sleepTimeMinutes} min)`
          statusColor = 'red'
        } else {
          // ⏳ Config sent but no data at all yet
          deviceStatus = 'PENDING'
          statusReason = 'Waiting for first data packet'
          statusColor = 'yellow'
        }
      } else if (configStatus === 'PENDING') {
        // Config is being sent
        deviceStatus = 'PENDING'
        statusReason = 'Configuration in progress...'
        statusColor = 'yellow'
      } else if (configStatus === 'MQTT_FAILED' || configStatus === 'PUBLISH_FAILED') {
        // Config failed to send
        deviceStatus = 'INACTIVE'
        statusReason = 'Configuration failed to send'
        statusColor = 'red'
      } else {
        deviceStatus = 'INACTIVE'
        statusReason = `Config status: ${configStatus}`
        statusColor = 'gray'
      }
    } else {
      // No Modbus config exists
      deviceStatus = 'INACTIVE'
      statusReason = 'Modbus not configured'
      statusColor = 'gray'
    }

    console.log(`✅ Device ${deviceId}: Status=${deviceStatus}, Reason=${statusReason}`)

    // 🔥 GENERATE EMQX STATUS STRING
    const emoxStatus = isOnline 
      ? `Connected ${lastSeen ? new Date(lastSeen).toLocaleString('en-IN', {
          year: 'numeric',
          month: '2-digit',
          day: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: false
        }) : ''}`
      : 'Disconnected'

    // 🔥 MAP templateSensors TO sensors FORMAT
    const sensors = device.template?.templateSensors?.map(s => ({
      tagName: s.tagName,
      label: s.label || s.tagName,
      unit: s.unit || ''
    })) || []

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
      
      // 🔥 STATUS FIELDS - Smart Detection
      status: deviceStatus,
      statusReason: statusReason,
      statusColor: statusColor,
      isOnline: isOnline,
      emoxStatus: emoxStatus,
      
      // 🔥 Data Flow Info
      lastDataAt: lastDataAt ? new Date(lastDataAt).toLocaleString('en-IN') : null,
      lastDataTimestamp: lastDataAt,
      hasRecentData: hasRecentData,
      dataAgeMinutes: Math.round(dataAgeMinutes),
      sleepTimeMinutes: sleepTimeMinutes,
      expectedDataInterval: `${sleepTimeMinutes} min`,
      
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
      sensors: sensors,
      
      // Tag Group
      tagGroupId: device.tagGroupId,
      tagGroup: device.tagGroup?.name ?? null,
      tagGroupName: device.tagGroup?.name ?? null,
      
      // Timestamps
      createdAt: device.createdAt,
      lastSeen: lastSeen,
      rssi: rssi,
      
      // 🔥 Modbus Config Info
      modbusConfig: modbusConfig ? {
        id: modbusConfig.id,
        status: modbusConfig.status,
        type: modbusConfig.type,
        sleepTime: modbusConfig.sleepTime,
        sensorsCount: Array.isArray(modbusConfig.sensors) ? modbusConfig.sensors.length : 0,
        lastAppliedAt: modbusConfig.lastAppliedAt,
        mqttSentAt: modbusConfig.mqttSentAt,
      } : null,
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
      await prisma.deviceData.deleteMany({ where: { deviceId: deviceId } })
    } catch (err) {
      console.log('⚠️ No DeviceData to delete')
    }

    try {
      await prisma.device.delete({ where: { deviceId: device.imeiNumber } })
    } catch (err) {
      console.log('⚠️ Device not found in Device table')
    }

    try {
      await prisma.modbusConfig.delete({ where: { deviceId: deviceId } })
    } catch (err) {
      console.log('⚠️ No Modbus config to delete')
    }

    await prisma.deviceProvision.delete({ where: { id: deviceId } })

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