import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET LATEST DEVICE PAYLOAD ================= */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Invalid device id' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Get device info
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        template: {
          include: { sensors: true },
        },
      },
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Get latest MQTT data
    const latestData = await prisma.deviceData.findFirst({
      where: { deviceId },
      orderBy: { timestamp: 'desc' },
    })

    let templateData: any = null

    if (latestData && latestData.rawPayload) {
      // Use actual MQTT payload
      templateData = latestData.rawPayload
    } else {
      // Generate sample payload
      const intVal: Record<string, any> = {}
      
      if (device.template?.sensors) {
        device.template.sensors.forEach((sensor) => {
          const tagLower = sensor.tagName.toLowerCase()
          
          if (tagLower.includes('temp')) {
            intVal[sensor.tagName] = parseFloat((20 + Math.random() * 15).toFixed(2))
          } else if (tagLower.includes('hum')) {
            intVal[sensor.tagName] = parseFloat((40 + Math.random() * 40).toFixed(2))
          } else if (tagLower.includes('flow')) {
            intVal[sensor.tagName] = parseFloat((10 + Math.random() * 50).toFixed(2))
          } else if (tagLower.includes('pressure')) {
            intVal[sensor.tagName] = parseFloat((50 + Math.random() * 30).toFixed(2))
          } else if (tagLower.includes('volt')) {
            intVal[sensor.tagName] = parseFloat((220 + Math.random() * 20).toFixed(2))
          } else if (tagLower.includes('current')) {
            intVal[sensor.tagName] = parseFloat((1 + Math.random() * 5).toFixed(2))
          } else if (tagLower.includes('power')) {
            intVal[sensor.tagName] = parseFloat((500 + Math.random() * 1000).toFixed(2))
          } else {
            intVal[sensor.tagName] = parseFloat((Math.random() * 100).toFixed(2))
          }
        })
      }

      const now = new Date()
      const timestamp = now.toLocaleString('en-GB', {
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).replace(/(\d{2})\/(\d{2})\/(\d{2}),\s*(\d{2}):(\d{2}):(\d{2})/, '$3/$2/$1,$4:$5:$6')

      templateData = {
        'Device Id': device.imeiNumber,
        RSSI: -60 - Math.floor(Math.random() * 20),
        'Time Stamp': timestamp,
        'Firmware Version Id': latestData?.firmwareVersion || 'v1.0.0',
        Int_val: intVal,
      }
    }

    return NextResponse.json(
      {
        success: true,
        device: {
          id: device.id,
          imeiNumber: device.imeiNumber,
          deviceName: device.deviceName,
          deviceAlias: device.deviceAlias,
          template: device.template,
        },
        templateData,
        timestamp: latestData?.timestamp || new Date(),
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ TEMPLATE DATA ERROR:', err)
    return NextResponse.json(
      { error: 'Failed to fetch template data' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - REGENERATE DEVICE PAYLOAD ================= */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Invalid device id' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Get device with template
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        template: {
          include: { sensors: true },
        },
      },
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Check for recent MQTT data (last 5 minutes)
    const recentData = await prisma.deviceData.findFirst({
      where: {
        deviceId,
        timestamp: {
          gte: new Date(Date.now() - 5 * 60 * 1000),
        },
      },
      orderBy: { timestamp: 'desc' },
    })

    let templateData: any

    if (recentData && recentData.rawPayload) {
      // Use actual MQTT data
      templateData = recentData.rawPayload
    } else {
      // Generate NEW random values
      const intVal: Record<string, any> = {}

      if (device.template?.sensors) {
        device.template.sensors.forEach((sensor) => {
          const tagLower = sensor.tagName.toLowerCase()
          
          if (tagLower.includes('temp')) {
            intVal[sensor.tagName] = parseFloat((20 + Math.random() * 15).toFixed(2))
          } else if (tagLower.includes('hum')) {
            intVal[sensor.tagName] = parseFloat((40 + Math.random() * 40).toFixed(2))
          } else if (tagLower.includes('flow')) {
            intVal[sensor.tagName] = parseFloat((10 + Math.random() * 50).toFixed(2))
          } else if (tagLower.includes('pressure')) {
            intVal[sensor.tagName] = parseFloat((50 + Math.random() * 30).toFixed(2))
          } else if (tagLower.includes('volt')) {
            intVal[sensor.tagName] = parseFloat((220 + Math.random() * 20).toFixed(2))
          } else if (tagLower.includes('current')) {
            intVal[sensor.tagName] = parseFloat((1 + Math.random() * 5).toFixed(2))
          } else if (tagLower.includes('power')) {
            intVal[sensor.tagName] = parseFloat((500 + Math.random() * 1000).toFixed(2))
          } else if (tagLower.includes('ph')) {
            intVal[sensor.tagName] = parseFloat((6 + Math.random() * 2).toFixed(2))
          } else {
            intVal[sensor.tagName] = parseFloat((Math.random() * 100).toFixed(2))
          }
        })
      }

      const now = new Date()
      const timestamp = now.toLocaleString('en-GB', {
        year: '2-digit',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
      }).replace(/(\d{2})\/(\d{2})\/(\d{2}),\s*(\d{2}):(\d{2}):(\d{2})/, '$3/$2/$1,$4:$5:$6')

      templateData = {
        'Device Id': device.imeiNumber,
        RSSI: -60 - Math.floor(Math.random() * 20),
        'Time Stamp': timestamp,
        'Firmware Version Id': recentData?.firmwareVersion || 'v1.0.0',
        Int_val: intVal,
      }
    }

    console.log('✅ Regenerated template data')

    return NextResponse.json(
      {
        success: true,
        templateData,
        message: 'Template data regenerated successfully',
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ REGENERATE ERROR:', err)
    return NextResponse.json(
      { error: 'Failed to regenerate template data' },
      { status: 500, headers: corsHeaders }
    )
  }
}