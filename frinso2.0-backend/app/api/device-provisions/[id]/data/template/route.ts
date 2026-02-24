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

    // 🔥 Get device with Template → Solution → Parameters
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        template: {
          include: {
            solution: {
              include: {
                parameters: true,  // ✅ Solution Parameters
              },
            },
          },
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

    // 🔥 Get Solution Parameters
    const solutionParameters = device.template?.solution?.parameters || []

    let templateData: any = null

    if (latestData && latestData.rawPayload) {
      // 🔥 Use actual MQTT payload but map to Solution Parameters
      const rawPayload = latestData.rawPayload as any
      const mqttIntVal = rawPayload?.Int_val || {}

      // Map raw values to Solution Parameter names with scaling
      const intVal: Record<string, any> = {}

      solutionParameters.forEach((param) => {
        let rawValue = null

        // Method 1: Direct rawSource mapping
        if (param.rawSource && mqttIntVal[param.rawSource] !== undefined) {
          rawValue = mqttIntVal[param.rawSource]
        }
        // Method 2: Case-insensitive match
        else if (param.rawSource) {
          const rawSourceLower = param.rawSource.toLowerCase()
          const matchingKey = Object.keys(mqttIntVal).find(
            (key) => key.toLowerCase() === rawSourceLower
          )
          if (matchingKey) {
            rawValue = mqttIntVal[matchingKey]
          }
        }
        // Method 3: Try parameter name directly
        else {
          const paramNameLower = param.name.toLowerCase()
          const matchingKey = Object.keys(mqttIntVal).find(
            (key) => key.toLowerCase() === paramNameLower
          )
          if (matchingKey) {
            rawValue = mqttIntVal[matchingKey]
          }
        }

        // Apply scaling
        if (rawValue !== null && rawValue !== undefined) {
          const numericValue = parseFloat(rawValue)
          if (!isNaN(numericValue)) {
            intVal[param.name] = parseFloat((numericValue * (param.scaling || 1)).toFixed(2))
          } else {
            intVal[param.name] = rawValue
          }
        }
      })

      templateData = {
        'Device Id': rawPayload['Device Id'] || device.imeiNumber,
        RSSI: rawPayload.RSSI || latestData.rssi,
        'Time Stamp': rawPayload['Time Stamp'],
        'Firmware Version Id': rawPayload.Firm_Ver || latestData.firmwareVersion || 'v1.0.0',
        Int_val: intVal,
      }
    } else {
      // 🔥 Generate sample payload using Solution Parameters
      const intVal: Record<string, any> = {}

      solutionParameters.forEach((param) => {
        const paramLower = param.name.toLowerCase()

        if (paramLower.includes('temp')) {
          intVal[param.name] = parseFloat((20 + Math.random() * 15).toFixed(2))
        } else if (paramLower.includes('hum')) {
          intVal[param.name] = parseFloat((40 + Math.random() * 40).toFixed(2))
        } else if (paramLower.includes('flow')) {
          intVal[param.name] = parseFloat((10 + Math.random() * 50).toFixed(2))
        } else if (paramLower.includes('totalizer') || paramLower.includes('total')) {
          intVal[param.name] = Math.floor(1000 + Math.random() * 9000)
        } else if (paramLower.includes('pressure')) {
          intVal[param.name] = parseFloat((50 + Math.random() * 30).toFixed(2))
        } else if (paramLower.includes('volt')) {
          intVal[param.name] = parseFloat((220 + Math.random() * 20).toFixed(2))
        } else if (paramLower.includes('current')) {
          intVal[param.name] = parseFloat((1 + Math.random() * 5).toFixed(2))
        } else if (paramLower.includes('power')) {
          intVal[param.name] = parseFloat((500 + Math.random() * 1000).toFixed(2))
        } else if (paramLower.includes('ph')) {
          intVal[param.name] = parseFloat((6 + Math.random() * 2).toFixed(2))
        } else if (paramLower.includes('bod') || paramLower.includes('cod') || paramLower.includes('tss')) {
          intVal[param.name] = parseFloat((10 + Math.random() * 90).toFixed(2))
        } else {
          intVal[param.name] = parseFloat((Math.random() * 100).toFixed(2))
        }
      })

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
          templateId: device.template?.id,
          templateName: device.template?.name,
          solutionKey: device.template?.solution?.key,
          solutionName: device.template?.solution?.name,
          // 🔥 Return Solution Parameters (not sensors)
          parameters: solutionParameters.map(p => ({
            name: p.name,
            unit: p.unit,
            scaling: p.scaling,
            rawSource: p.rawSource,
          })),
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

    // 🔥 Get device with Template → Solution → Parameters
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        template: {
          include: {
            solution: {
              include: {
                parameters: true,  // ✅ Solution Parameters
              },
            },
          },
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

    // 🔥 Get Solution Parameters
    const solutionParameters = device.template?.solution?.parameters || []

    let templateData: any

    if (recentData && recentData.rawPayload) {
      // 🔥 Use actual MQTT data but map to Solution Parameters
      const rawPayload = recentData.rawPayload as any
      const mqttIntVal = rawPayload?.Int_val || {}

      const intVal: Record<string, any> = {}

      solutionParameters.forEach((param) => {
        let rawValue = null

        if (param.rawSource && mqttIntVal[param.rawSource] !== undefined) {
          rawValue = mqttIntVal[param.rawSource]
        } else if (param.rawSource) {
          const rawSourceLower = param.rawSource.toLowerCase()
          const matchingKey = Object.keys(mqttIntVal).find(
            (key) => key.toLowerCase() === rawSourceLower
          )
          if (matchingKey) {
            rawValue = mqttIntVal[matchingKey]
          }
        } else {
          const paramNameLower = param.name.toLowerCase()
          const matchingKey = Object.keys(mqttIntVal).find(
            (key) => key.toLowerCase() === paramNameLower
          )
          if (matchingKey) {
            rawValue = mqttIntVal[matchingKey]
          }
        }

        if (rawValue !== null && rawValue !== undefined) {
          const numericValue = parseFloat(rawValue)
          if (!isNaN(numericValue)) {
            intVal[param.name] = parseFloat((numericValue * (param.scaling || 1)).toFixed(2))
          } else {
            intVal[param.name] = rawValue
          }
        }
      })

      templateData = {
        'Device Id': rawPayload['Device Id'] || device.imeiNumber,
        RSSI: rawPayload.RSSI || recentData.rssi,
        'Time Stamp': rawPayload['Time Stamp'],
        'Firmware Version Id': rawPayload.Firm_Ver || recentData.firmwareVersion || 'v1.0.0',
        Int_val: intVal,
      }
    } else {
      // 🔥 Generate NEW random values using Solution Parameters
      const intVal: Record<string, any> = {}

      solutionParameters.forEach((param) => {
        const paramLower = param.name.toLowerCase()

        if (paramLower.includes('temp')) {
          intVal[param.name] = parseFloat((20 + Math.random() * 15).toFixed(2))
        } else if (paramLower.includes('hum')) {
          intVal[param.name] = parseFloat((40 + Math.random() * 40).toFixed(2))
        } else if (paramLower.includes('flow')) {
          intVal[param.name] = parseFloat((10 + Math.random() * 50).toFixed(2))
        } else if (paramLower.includes('totalizer') || paramLower.includes('total')) {
          intVal[param.name] = Math.floor(1000 + Math.random() * 9000)
        } else if (paramLower.includes('pressure')) {
          intVal[param.name] = parseFloat((50 + Math.random() * 30).toFixed(2))
        } else if (paramLower.includes('volt')) {
          intVal[param.name] = parseFloat((220 + Math.random() * 20).toFixed(2))
        } else if (paramLower.includes('current')) {
          intVal[param.name] = parseFloat((1 + Math.random() * 5).toFixed(2))
        } else if (paramLower.includes('power')) {
          intVal[param.name] = parseFloat((500 + Math.random() * 1000).toFixed(2))
        } else if (paramLower.includes('ph')) {
          intVal[param.name] = parseFloat((6 + Math.random() * 2).toFixed(2))
        } else if (paramLower.includes('bod') || paramLower.includes('cod') || paramLower.includes('tss')) {
          intVal[param.name] = parseFloat((10 + Math.random() * 90).toFixed(2))
        } else {
          intVal[param.name] = parseFloat((Math.random() * 100).toFixed(2))
        }
      })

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

    console.log('✅ Regenerated template data with Solution Parameters')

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