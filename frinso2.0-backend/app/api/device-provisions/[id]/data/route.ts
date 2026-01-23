import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET DEVICE DATA ================= */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    /* ---------- Validate Device ID ---------- */
    const { id } = await context.params
    const deviceId = Number(id)

    if (!deviceId || Number.isNaN(deviceId)) {
      return NextResponse.json(
        { error: 'Invalid device id' },
        { status: 400, headers: corsHeaders }
      )
    }

    /* ---------- Validate Date Range ---------- */
    const { searchParams } = new URL(req.url)
    const startDate = searchParams.get('startDate')
    const endDate = searchParams.get('endDate')

    if (!startDate || !endDate) {
      return NextResponse.json(
        { error: 'Start and end date required' },
        { status: 400, headers: corsHeaders }
      )
    }

    /* ---------- Fetch Device ---------- */
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        template: { include: { sensors: true } },
        organization: true,
        vendor: true,
        user: true,
      },
    })

    if (!device) {
      return NextResponse.json(
        { error: 'Device not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    /* ---------- Fetch Historical Data ---------- */
    const deviceDataRows = await prisma.deviceData.findMany({
      where: {
        deviceId,
        timestamp: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      },
      orderBy: { timestamp: 'desc' },
    })

    /* ---------- Normalize RawPayload ---------- */
    const data = deviceDataRows.map((row) => {
      const payload = row.rawPayload as Record<string, any> | null
      const mqttIntVal = payload?.Int_val

      const intVal: Record<string, any> = {}

      if (mqttIntVal && typeof mqttIntVal === 'object') {
        Object.entries(mqttIntVal).forEach(([key, value]) => {
          intVal[key.toLowerCase()] = value
        })
      }

      return {
        id: row.id,
        timestamp: row.timestamp.toISOString(),
        rssi: row.rssi ?? '-',
        firmVer: payload?.Firm_Ver ?? row.firmwareVersion ?? '-',
        intVal,
      }
    })

    /* ---------- Build Sensor Columns (UNION) ---------- */
    const sensorSet = new Set<string>()

    data.forEach((row) => {
      Object.keys(row.intVal || {}).forEach((key) => {
        sensorSet.add(key)
      })
    })

    const templateSensors = device.template?.sensors || []

    const sensorColumns = Array.from(sensorSet).map((key) => {
      const templateSensor = templateSensors.find(
        (s) => s.tagName.toLowerCase() === key
      )

      return {
        tagName: key,
        label: templateSensor?.label ?? key,
        unit: templateSensor?.unit ?? '',
      }
    })

    /* ---------- Final Response ---------- */
    return NextResponse.json(
      {
        success: true,
        count: data.length,

        deviceSummary: {
          id: device.id,
          imei: device.imeiNumber,
          name: device.deviceName,
          alias: device.deviceAlias,
          status: device.status,
          isOnline: device.isOnline,
          emoxStatus: device.emoxStatus,
          template: device.template?.name ?? '-',
          organization: device.organization?.name ?? '-',
          vendor: device.vendor?.name ?? '-',
          user: device.user?.name ?? 'Unknown',
          userEmail: device.user?.email ?? '-',
          sensors: sensorColumns,
        },

        data,
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ Device data fetch error:', error)

    return NextResponse.json(
      {
        error: 'Failed to fetch device data',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500, headers: corsHeaders }
    )
  }
}
