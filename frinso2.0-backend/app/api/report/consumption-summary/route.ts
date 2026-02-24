// ==========================================
// CONSUMPTION SUMMARY REPORT API - FIXED
// File: app/api/report/consumption-summary/route.ts
// ==========================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import ExcelJS from 'exceljs'

// ==========================================
// TYPES
// ==========================================
interface SummaryData {
  period: string
  deviceName: string
  sensorName: string
  minValue: number
  maxValue: number
  avgValue: number
  totalConsumption: number
  unit: string
}

// ==========================================
// CORS HEADERS
// ==========================================
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

// ==========================================
// CALCULATE CONSUMPTION SUMMARY
// ==========================================
function calculateConsumptionSummary(
  data: any[],
  periodicity: string,
  sensorNames: string[],
  sensorUnitMap: Map<string, string>
): SummaryData[] {
  const summaries: SummaryData[] = []

  for (const sensorName of sensorNames) {
    const summaryMap = new Map<string, { values: number[]; deviceName: string; unit: string }>()

    for (const record of data) {
      const rawPayload = record.rawPayload || {}
      
      let value: any = null
      const unit = sensorUnitMap.get(sensorName) || ''

      if (rawPayload.Int_val && rawPayload.Int_val[sensorName] !== undefined) {
        value = rawPayload.Int_val[sensorName]
      } else {
        continue
      }

      if (value === null || value === undefined) continue

      const timestamp = new Date(record.timestamp)
      let periodKey = ''

      if (periodicity === 'Hourly') {
        periodKey = `${timestamp.getFullYear()}-${String(timestamp.getMonth() + 1).padStart(2, '0')}-${String(timestamp.getDate()).padStart(2, '0')} ${String(timestamp.getHours()).padStart(2, '0')}:00`
      } else if (periodicity === 'Daily') {
        periodKey = `${timestamp.getFullYear()}-${String(timestamp.getMonth() + 1).padStart(2, '0')}-${String(timestamp.getDate()).padStart(2, '0')}`
      } else if (periodicity === 'Weekly') {
        const weekStart = new Date(timestamp)
        weekStart.setDate(timestamp.getDate() - timestamp.getDay())
        periodKey = `Week of ${weekStart.getFullYear()}-${String(weekStart.getMonth() + 1).padStart(2, '0')}-${String(weekStart.getDate()).padStart(2, '0')}`
      } else if (periodicity === 'Monthly') {
        periodKey = `${timestamp.getFullYear()}-${String(timestamp.getMonth() + 1).padStart(2, '0')}`
      }

      const key = `${periodKey}|${record.deviceName}`

      if (!summaryMap.has(key)) {
        summaryMap.set(key, { values: [], deviceName: record.deviceName, unit: unit })
      }

      summaryMap.get(key)!.values.push(parseFloat(value))
    }

    for (const [key, { values, deviceName, unit }] of summaryMap) {
      const [period] = key.split('|')

      const minValue = Math.min(...values)
      const maxValue = Math.max(...values)
      const avgValue = values.reduce((a, b) => a + b, 0) / values.length
      const totalConsumption = maxValue - minValue

      summaries.push({
        period,
        deviceName,
        sensorName,
        minValue: parseFloat(minValue.toFixed(2)),
        maxValue: parseFloat(maxValue.toFixed(2)),
        avgValue: parseFloat(avgValue.toFixed(2)),
        totalConsumption: parseFloat(totalConsumption.toFixed(2)),
        unit,
      })
    }
  }

  return summaries.sort((a, b) => {
    const periodCompare = a.period.localeCompare(b.period)
    if (periodCompare !== 0) return periodCompare
    return a.sensorName.localeCompare(b.sensorName)
  })
}

// ==========================================
// GENERATE EXCEL REPORT
// ==========================================
async function generateExcel(
  reportHeader: string,
  summaries: SummaryData[],
  dateRange: { start: string; end: string },
  periodicity: string
): Promise<Uint8Array> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Consumption Summary')

  const headerFill = {
    type: 'pattern' as const,
    pattern: 'solid' as const,
    fgColor: { argb: 'FF0891b2' },
  }

  const headerFont = { bold: true, color: { argb: 'FFFFFFFF' }, size: 11 }

  const border = {
    top: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
    left: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
    bottom: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
    right: { style: 'thin' as const, color: { argb: 'FFE5E7EB' } },
  }

  let row = 1

  sheet.getCell(`A${row}`).value = 'Report Header:'
  sheet.getCell(`B${row}`).value = reportHeader
  sheet.getCell(`A${row}`).font = { bold: true }
  row++

  sheet.getCell(`A${row}`).value = 'Report Duration:'
  sheet.getCell(`B${row}`).value = `${dateRange.start} to ${dateRange.end}`
  sheet.getCell(`A${row}`).font = { bold: true }
  row++

  sheet.getCell(`A${row}`).value = 'Periodicity:'
  sheet.getCell(`B${row}`).value = periodicity
  sheet.getCell(`A${row}`).font = { bold: true }
  row++

  sheet.getCell(`A${row}`).value = 'Report Generated Time:'
  sheet.getCell(`B${row}`).value = new Date().toLocaleString()
  sheet.getCell(`A${row}`).font = { bold: true }
  row += 2

  const headers = [
    'PERIOD',
    'DEVICE NAME',
    'SENSOR NAME',
    'MIN VALUE',
    'MAX VALUE',
    'AVG VALUE',
    'TOTAL CONSUMPTION',
    'UNIT',
  ]

  let col = 1
  for (const header of headers) {
    const cell = sheet.getCell(row, col)
    cell.value = header
    cell.fill = headerFill
    cell.font = headerFont
    cell.alignment = { horizontal: 'center', vertical: 'middle' }
    cell.border = border
    col++
  }
  row++

  for (const summary of summaries) {
    col = 1
    sheet.getCell(row, col++).value = summary.period
    sheet.getCell(row, col++).value = summary.deviceName
    sheet.getCell(row, col++).value = summary.sensorName
    sheet.getCell(row, col++).value = summary.minValue
    sheet.getCell(row, col++).value = summary.maxValue
    sheet.getCell(row, col++).value = summary.avgValue
    sheet.getCell(row, col++).value = summary.totalConsumption
    sheet.getCell(row, col++).value = summary.unit

    for (let c = 1; c <= headers.length; c++) {
      sheet.getCell(row, c).border = border
      sheet.getCell(row, c).alignment = { horizontal: 'left' }
    }
    row++
  }

  sheet.getColumn(1).width = 25
  sheet.getColumn(2).width = 20
  sheet.getColumn(3).width = 20
  sheet.getColumn(4).width = 15
  sheet.getColumn(5).width = 15
  sheet.getColumn(6).width = 15
  sheet.getColumn(7).width = 20
  sheet.getColumn(8).width = 12

  const arrayBuffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(arrayBuffer)
}

// ==========================================
// POST - MAIN HANDLER
// ==========================================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    console.log('📊 Consumption Summary request:', body)

    const { method } = body

    // ==========================================
    // 🔥 AUTO-GENERATED - SCHEDULE REPORT
    // ==========================================
    if (method === 'Auto-Generated') {
      const {
        reportHeader,
        reportFormat,
        reportDay,
        reportTime,
        email,
        periodicity,
        deviceIds,
        sensorNames,
        userId,
        organizationId,
        vendorId,
      } = body

      // Validation for Auto-Generated
      if (!reportDay || !reportTime || !email) {
        return NextResponse.json(
          { error: 'Missing required fields: reportDay, reportTime, email' },
          { status: 400, headers: corsHeaders }
        )
      }

      if (!periodicity) {
        return NextResponse.json(
          { error: 'Missing required field: periodicity' },
          { status: 400, headers: corsHeaders }
        )
      }

      if (!deviceIds || deviceIds.length === 0) {
        return NextResponse.json(
          { error: 'Please select at least one device' },
          { status: 400, headers: corsHeaders }
        )
      }

      if (!sensorNames || sensorNames.length === 0) {
        return NextResponse.json(
          { error: 'Please select at least one sensor/parameter' },
          { status: 400, headers: corsHeaders }
        )
      }

      // 🔥 Create schedule with ALL required fields
      const schedule = await prisma.reportSchedule.create({
        data: {
          reportType:     'Consumption Summary',
          reportHeader:   reportHeader || 'Consumption Summary Report',
          reportFormat:   reportFormat || 'Excel',
          reportDay:      reportDay,
          reportTime:     reportTime,
          email:          email,
          deviceIds:      JSON.stringify({ deviceIds, sensorNames, periodicity }), // Store config as JSON
          isActive:       true,
          createdById:    userId ? Number(userId) : null,
          organizationId: organizationId ? Number(organizationId) : null,
          vendorId:       vendorId ? Number(vendorId) : null,
        },
      })

      console.log(`✅ Created consumption summary schedule ${schedule.id} for ${email} on ${reportDay} at ${reportTime}`)

      return NextResponse.json(
        {
          success: true,
          message: `Report scheduled for ${reportDay} at ${reportTime}`,
          schedule: {
            id: schedule.id,
            reportType: schedule.reportType,
            reportDay: schedule.reportDay,
            reportTime: schedule.reportTime,
            email: schedule.email,
            createdById: schedule.createdById,
          },
        },
        { headers: corsHeaders }
      )
    }

    // ==========================================
    // 🔥 MANUAL - IMMEDIATE DOWNLOAD
    // ==========================================
    const {
      reportHeader,
      reportFormat,
      startDate,
      endDate,
      periodicity,
      deviceIds,
      sensorNames,
    } = body

    // Validation for Manual
    if (!reportHeader || !reportFormat || !startDate || !endDate || !periodicity || !deviceIds?.length || !sensorNames?.length) {
      return NextResponse.json(
        { error: 'Missing required fields for manual report' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Fetch devices with templates
    const devices = await prisma.deviceProvision.findMany({
      where: { id: { in: deviceIds } },
      include: {
        template: {
          select: {
            name: true,
            templateSensors: {
              select: {
                tagName: true,
                unit: true,
                label: true,
              },
            },
          },
        },
      },
    })

    if (!devices.length) {
      return NextResponse.json(
        { error: 'No devices found' },
        { status: 404, headers: corsHeaders }
      )
    }

    console.log(`✅ Found ${devices.length} devices`)

    // Build sensor unit map from templates
    const sensorUnitMap = new Map<string, string>()
    devices.forEach((device) => {
      device.template?.templateSensors?.forEach((sensor) => {
        if (!sensorUnitMap.has(sensor.tagName)) {
          sensorUnitMap.set(sensor.tagName, sensor.unit || '')
        }
      })
    })

    // Fetch data from DeviceData table
    const startISO = new Date(startDate).toISOString()
    const endISO = new Date(endDate).toISOString()

    let allData: any[] = []
    let totalRecords = 0

    for (const device of devices) {
      const deviceData = await prisma.deviceData.findMany({
        where: {
          deviceId: device.id,
          timestamp: { gte: new Date(startISO), lte: new Date(endISO) },
        },
        select: {
          id: true,
          timestamp: true,
          rawPayload: true,
        },
        orderBy: { timestamp: 'asc' },
      })

      totalRecords += deviceData.length
      console.log(`📊 Device ${device.deviceName}: ${deviceData.length} records`)

      deviceData.forEach((record) => {
        const rawPayload = record.rawPayload as any

        if (rawPayload && rawPayload.Int_val) {
          const hasAnySensor = sensorNames.some(
            (sensorName: string) => rawPayload.Int_val[sensorName] !== undefined
          )

          if (hasAnySensor) {
            allData.push({
              id: record.id,
              timestamp: record.timestamp,
              deviceName: device.deviceName,
              deviceId: device.id,
              rawPayload: rawPayload,
            })
          }
        }
      })
    }

    console.log(`✅ Total records fetched: ${totalRecords}`)
    console.log(`✅ Records with selected sensors: ${allData.length}`)

    if (!allData.length) {
      return NextResponse.json(
        {
          error:
            'No data found for selected sensors in the date range. Selected sensors may not exist in rawPayload.Int_val',
        },
        { status: 404, headers: corsHeaders }
      )
    }

    // Calculate consumption summary
    const summaries = calculateConsumptionSummary(allData, periodicity, sensorNames, sensorUnitMap)

    console.log(`✅ Generated ${summaries.length} summary records`)

    if (summaries.length === 0) {
      return NextResponse.json(
        {
          error:
            'No valid consumption data calculated. Sensors may not have numeric values in rawPayload.Int_val',
        },
        { status: 404, headers: corsHeaders }
      )
    }

    // Generate Excel
    const uint8Array = await generateExcel(
      reportHeader,
      summaries,
      { start: startDate, end: endDate },
      periodicity
    )

    // 🔥 FIX: Properly convert to ArrayBuffer that Response accepts
    // Use slice() to create a proper ArrayBuffer from Uint8Array
    const arrayBuffer = uint8Array.buffer.slice(
      uint8Array.byteOffset,
      uint8Array.byteOffset + uint8Array.byteLength
    )

    return new Response(arrayBuffer, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition': `attachment; filename="${reportHeader}_${new Date().toISOString().split('T')[0]}.xlsx"`,
      },
    })
  } catch (err) {
    console.error('❌ Error:', err)
    return NextResponse.json(
      { error: 'Failed to process request' },
      { status: 500, headers: corsHeaders }
    )
  }
}