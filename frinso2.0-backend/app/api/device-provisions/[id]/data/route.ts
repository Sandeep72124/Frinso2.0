// ==========================================
// app/api/device-provisions/[id]/data/route.ts
// DEVICE-DRIVEN DATA VIEW
// - Column names come from DEVICE (MQTT Int_val keys)
// - Template used ONLY for unit + scaling (optional)
// ==========================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ======================================================
   GET /api/device-provisions/[id]/data
====================================================== */
export async function GET(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const deviceId = Number(id)

    console.log(`📡 GET /device-provisions/${deviceId}/data`)

    // ================= DEVICE + TEMPLATE =================
    const device = await prisma.deviceProvision.findUnique({
      where: { id: deviceId },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        user: { select: { name: true, email: true } },
        template: {
          include: {
            solution: {
              include: {
                parameters: { orderBy: { id: 'asc' } },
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

    const solutionParams = device.template?.solution?.parameters || []

    // ================= QUERY PARAMS =================
    const url = new URL(req.url)
    const startDateStr = url.searchParams.get('startDate')
    const endDateStr = url.searchParams.get('endDate')
    const limit = parseInt(url.searchParams.get('limit') || '1000')

    const whereClause: any = { deviceId }
    if (startDateStr && endDateStr) {
      whereClause.timestamp = {
        gte: new Date(startDateStr),
        lte: new Date(endDateStr),
      }
    }

    const totalCount = await prisma.deviceData.count({ where: whereClause })

    const records = await prisma.deviceData.findMany({
      where: whereClause,
      orderBy: { timestamp: 'desc' },
      take: limit,
    })

    // ================= TRANSFORM DATA =================
    // 🔥 DEVICE IS SOURCE OF TRUTH FOR PARAMETER NAMES
    const transformedData = records.map(record => {
      const rawPayload = record.rawPayload as any
      const intVal = rawPayload?.Int_val || {}

      const mappedIntVal: Record<string, any> = {}

      for (const [deviceParam, rawValue] of Object.entries(intVal)) {
        const templateParam = solutionParams.find(
          p => p.name.toLowerCase() === deviceParam.toLowerCase()
        )

        const scaling = templateParam?.scaling || 1
        let value: any = '-'

        if (rawValue === 'ERROR' || rawValue === 'error') {
          value = 'ERROR'
        } else {
          const num = parseFloat(rawValue as any)
          value = isNaN(num)
            ? rawValue
            : Math.round(num * scaling * 1000) / 1000
        }

        // 🔑 COLUMN NAME = DEVICE PARAMETER NAME
        mappedIntVal[deviceParam] = value
      }

      return {
        id: record.id,
        timestamp: record.timestamp?.toISOString() || '',
        rssi: rawPayload?.RSSI ?? record.rssi ?? 'N/A',
        firmVer: rawPayload?.Firm_Ver || record.firmwareVersion || '',
        intVal: mappedIntVal,
      }
    })

    // ================= COLUMN HEADERS =================
    const firstRow = transformedData[0]
    const deviceKeys = firstRow ? Object.keys(firstRow.intVal) : []

    const sensors = deviceKeys.map(key => {
      const templateParam = solutionParams.find(
        p => p.name.toLowerCase() === key.toLowerCase()
      )

      return {
        tagName: key,              // DEVICE PARAM NAME
        label: key,
        unit: templateParam?.unit || '',
      }
    })

    // ================= RESPONSE =================
    return NextResponse.json(
      {
        success: true,
        count: transformedData.length,
        data: transformedData,
        deviceSummary: {
          id: device.id,
          imei: device.imeiNumber,
          name: device.deviceName,
          alias: device.deviceAlias,
          status: device.status,
          isOnline: device.isOnline,
          organization: device.organization?.name || '-',
          vendor: device.vendor?.name || '-',
          user: device.user?.name || 'Unknown',
          userEmail: device.user?.email || '-',
          template: device.template?.name || 'N/A',
          solution: device.template?.solution?.name || null,
          sensors, // 🔥 FRONTEND COLUMN HEADERS
        },
        pagination: {
          total: totalCount,
        },
      },
      { headers: corsHeaders }
    )

  } catch (error) {
    console.error('❌ GET /data error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch data', details: String(error) },
      { status: 500, headers: corsHeaders }
    )
  }
}
