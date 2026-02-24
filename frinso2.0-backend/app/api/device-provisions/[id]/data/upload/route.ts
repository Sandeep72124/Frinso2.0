import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import mqtt from 'mqtt'

// MQTT Client (optional - for publishing after upload)
let mqttClient: any = null
if (process.env.MQTT_BROKER_URL) {
  mqttClient = mqtt.connect(process.env.MQTT_BROKER_URL)
}

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= UPLOAD CSV/EXCEL DATA ================= */
export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    if (!deviceId) {
      return NextResponse.json(
        { error: 'Device ID is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    const body = await req.json()
    const { imeiNo, data } = body

    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json(
        { error: 'No data provided' },
        { status: 400, headers: corsHeaders }
      )
    }

    console.log(`📤 Uploading ${data.length} records for device ${deviceId}`)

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

    // 🔥 Get Solution Parameters
    const solutionParameters = device.template?.solution?.parameters || []

    console.log(`✅ Solution Parameters: ${solutionParameters.map(p => p.name).join(', ') || 'None'}`)

    // 🔥 Create DeviceData records
    const records = await prisma.deviceData.createMany({
      data: data.map((row: any) => {
        // Build rawPayload with Int_val
        const intVal: Record<string, any> = {}

        // 🔥 SMART FIELD EXTRACTION USING SOLUTION PARAMETERS
        if (solutionParameters.length > 0) {
          // ✅ Case 1: Device has Solution Parameters - use them for mapping
          solutionParameters.forEach((param) => {
            let value = null

            // Try 1: Direct parameter name match
            if (row[param.name] !== undefined) {
              value = row[param.name]
            }
            // Try 2: rawSource match (e.g., FLOW_RATE for Flow)
            else if (param.rawSource && row[param.rawSource] !== undefined) {
              value = row[param.rawSource]
            }
            // Try 3: Case-insensitive match on parameter name
            else {
              const paramNameLower = param.name.toLowerCase()
              const matchingKey = Object.keys(row).find(
                (key) => key.toLowerCase() === paramNameLower
              )
              if (matchingKey) {
                value = row[matchingKey]
              }
            }
            // Try 4: Case-insensitive match on rawSource
            if (value === null && param.rawSource) {
              const rawSourceLower = param.rawSource.toLowerCase()
              const matchingKey = Object.keys(row).find(
                (key) => key.toLowerCase() === rawSourceLower
              )
              if (matchingKey) {
                value = row[matchingKey]
              }
            }

            // Apply value with scaling
            if (value !== null && value !== undefined) {
              const numericValue = parseFloat(value)
              if (!isNaN(numericValue)) {
                intVal[param.name] = parseFloat((numericValue * (param.scaling || 1)).toFixed(4))
              } else {
                intVal[param.name] = value
              }
            }
          })

          console.log(`✅ Using Solution Parameters for device ${deviceId}:`, Object.keys(intVal))
        } else {
          // ✅ Case 2: No Solution Parameters - extract ALL CSV columns dynamically
          const { timestamp, rssi, firmwareVersion, firmware, 'Time Stamp': timeStamp, ...payloadFields } = row

          Object.keys(payloadFields).forEach((key) => {
            const value = payloadFields[key]
            // Smart type conversion
            intVal[key] = isNaN(Number(value)) ? value : parseFloat(value)
          })

          console.log(`✅ Using dynamic fields for device ${deviceId}:`, Object.keys(intVal))
        }

        const rawPayload = {
          'Device Id': imeiNo || device.imeiNumber,
          RSSI: row.rssi ? parseFloat(row.rssi) : null,
          'Time Stamp': row['Time Stamp'] || row.timestamp,
          'Firmware Version Id': row.firmwareVersion || row.firmware || 'v1.0.0',
          Int_val: intVal,
          _uploadedAt: new Date().toISOString(),
          _source: 'csv_upload',
        }

        return {
          deviceId,
          timestamp: row.timestamp ? new Date(row.timestamp) : new Date(),
          rssi: row.rssi ? parseFloat(row.rssi) : null,
          firmwareVersion: row.firmwareVersion || row.firmware || null,
          rawPayload: rawPayload as any,
        }
      }),
    })

    console.log(`✅ Inserted ${records.count} records`)

    // 🔥 Optional: Publish to MQTT
    if (mqttClient && mqttClient.connected) {
      mqttClient.publish(
        `upload/${imeiNo || device.imeiNumber}`,
        JSON.stringify({
          deviceId,
          count: records.count,
          uploadedAt: new Date().toISOString(),
        })
      )
      console.log(`📡 Published upload event to MQTT`)
    }

    return NextResponse.json(
      {
        success: true,
        inserted: records.count,
        message: `Successfully uploaded ${records.count} records`,
        solutionParameters: solutionParameters.map(p => p.name),
      },
      { headers: corsHeaders }
    )
  } catch (e: any) {
    console.error('❌ Upload error:', e)
    return NextResponse.json(
      { error: e.message || 'Upload failed' },
      { status: 500, headers: corsHeaders }
    )
  }
}