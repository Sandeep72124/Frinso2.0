// ==========================================
// METER READING REPORT - DEVICE DRIVEN
// File: app/api/report/meter-reading/route.ts
// ==========================================

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import ExcelJS from 'exceljs'
import nodemailer from 'nodemailer'
import cron from 'node-cron'

// ==========================================
// EMAIL TRANSPORTER
// ==========================================
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: Number(process.env.SMTP_PORT) || 587,
  secure: false,
  auth: {
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
  },
})

// ==========================================
// CORS
// ==========================================
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

let schedulerRunning = false

// ==========================================
// 🔥 GENERATE EXCEL (DEVICE DRIVEN)
// ==========================================
async function generateExcel(
  reportHeader: string,
  devices: any[],
  data: any[],
  dateRange?: { start: string; end: string }
): Promise<Uint8Array> {

  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Report')

  let row = 1

  // ================= HEADER INFO =================
  sheet.getCell(`A${row}`).value = 'Report Header:'
  sheet.getCell(`B${row}`).value = reportHeader
  row++

  if (dateRange) {
    sheet.getCell(`A${row}`).value = 'Report Duration:'
    sheet.getCell(`B${row}`).value = `${dateRange.start} to ${dateRange.end}`
    row++
  }

  sheet.getCell(`A${row}`).value = 'Generated At:'
  sheet.getCell(`B${row}`).value = new Date().toLocaleString()
  row += 2

  // ================= DETECT DEVICE KEYS =================
  const firstRecord = data[0]
  const intVal = firstRecord?.rawPayload?.Int_val || {}
  const deviceKeys = Object.keys(intVal)

  // ================= HEADERS =================
  const headers = [
    'TIMESTAMP',
    'DEVICE NAME',
    'RSSI',
    ...deviceKeys.map(k => k.toUpperCase()),
    'FIRMWARE',
  ]

  headers.forEach((h, i) => {
    sheet.getCell(row, i + 1).value = h
    sheet.getCell(row, i + 1).font = { bold: true }
  })
  row++

  // ================= DATA ROWS =================
  for (const record of data) {
    const payload = record.rawPayload || {}
    const values = payload.Int_val || {}

    let col = 1
    sheet.getCell(row, col++).value = record.timestamp
      ? new Date(record.timestamp).toLocaleString()
      : '-'

    sheet.getCell(row, col++).value = record.deviceName || '-'
    sheet.getCell(row, col++).value = payload.RSSI ?? '-'

    for (const key of deviceKeys) {
      sheet.getCell(row, col++).value = values[key] ?? '-'
    }

    sheet.getCell(row, col++).value = payload.Firm_Ver || '-'
    row++
  }

  // 🔥 Return as Uint8Array instead of Buffer
  const arrayBuffer = await workbook.xlsx.writeBuffer()
  return new Uint8Array(arrayBuffer)
}

// ==========================================
// SEND EMAIL
// ==========================================
async function sendEmail(schedule: any) {
  try {
    const deviceIds = schedule.deviceIds.split(',').map(Number)

    const devices = await prisma.deviceProvision.findMany({
      where: { id: { in: deviceIds } },
    })

    let allData: any[] = []
    for (const d of devices) {
      const rows = await prisma.deviceData.findMany({
        where: { deviceId: d.id },
        orderBy: { timestamp: 'asc' },
      })
      allData.push(...rows.map(r => ({
        ...r,
        deviceName: d.deviceName,
      })))
    }

    if (!allData.length) {
      console.log(`⚠️ No data found for schedule ${schedule.id}`)
      return
    }

    const uint8Array = await generateExcel(schedule.reportHeader || schedule.reportType, devices, allData)
    // 🔥 Convert Uint8Array to Buffer for nodemailer
    const buffer = Buffer.from(uint8Array)

    await transporter.sendMail({
      from: process.env.SMTP_USER,
      to: schedule.email,
      subject: schedule.reportHeader || schedule.reportType || 'Meter Reading Report',
      text: `Please find attached your scheduled report: ${schedule.reportHeader || schedule.reportType}`,
      attachments: [
        { 
          filename: `${schedule.reportHeader || schedule.reportType || 'Report'}.xlsx`, 
          content: buffer 
        },
      ],
    })

    await prisma.reportSchedule.update({
      where: { id: schedule.id },
      data: { lastSent: new Date() },
    })

    console.log(`✅ Email sent for schedule ${schedule.id} to ${schedule.email}`)
  } catch (error) {
    console.error(`❌ Failed to send email for schedule ${schedule.id}:`, error)
  }
}

// ==========================================
// CRON SCHEDULER
// ==========================================
function startScheduler() {
  if (schedulerRunning) return
  schedulerRunning = true

  cron.schedule('* * * * *', async () => {
    const now = new Date()
    const day = now.toLocaleDateString('en-US', { weekday: 'long' })
    const hours = now.getHours().toString().padStart(2, '0')
    const minutes = now.getMinutes().toString().padStart(2, '0')
    const time = `${hours}:${minutes}`

    const schedules = await prisma.reportSchedule.findMany({
      where: { isActive: true, reportDay: day, reportTime: time },
    })

    for (const s of schedules) {
      await sendEmail(s)
    }
  })

  console.log('📅 Report scheduler started')
}

// ==========================================
// POST HANDLER
// ==========================================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    console.log('📥 POST /api/report/meter-reading:', body)

    // ==========================================
    // 🔥 MANUAL - IMMEDIATE DOWNLOAD
    // ==========================================
    if (body.method === 'Manual') {
      const devices = await prisma.deviceProvision.findMany({
        where: { id: { in: body.deviceIds } },
      })

      let data: any[] = []
      for (const d of devices) {
        const rows = await prisma.deviceData.findMany({
          where: {
            deviceId: d.id,
            timestamp: {
              gte: new Date(body.startDate),
              lte: new Date(body.endDate),
            },
          },
          orderBy: { timestamp: 'asc' },
        })
        data.push(...rows.map(r => ({
          ...r,
          deviceName: d.deviceName,
        })))
      }

      if (data.length === 0) {
        return NextResponse.json(
          { error: 'No data found for the selected date range' },
          { status: 404, headers: corsHeaders }
        )
      }

      const buffer = await generateExcel(body.reportHeader, devices, data, {
        start: body.startDate,
        end: body.endDate,
      })

      // 🔥 Convert Buffer to Uint8Array for NextResponse
      const uint8Array = new Uint8Array(buffer)

      return new NextResponse(uint8Array, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${body.reportHeader || 'Report'}.xlsx"`,
        },
      })
    }

    // ==========================================
    // 🔥 AUTO-GENERATED - SCHEDULE (FIXED)
    // ==========================================
    if (body.method === 'Auto-Generated') {
      // Validation
      if (!body.reportDay || !body.reportTime || !body.email) {
        return NextResponse.json(
          { error: 'Missing required fields: reportDay, reportTime, email' },
          { status: 400, headers: corsHeaders }
        )
      }

      if (!body.deviceIds || body.deviceIds.length === 0) {
        return NextResponse.json(
          { error: 'Please select at least one device' },
          { status: 400, headers: corsHeaders }
        )
      }

      // 🔥 Create schedule with ALL required fields
      const schedule = await prisma.reportSchedule.create({
        data: {
          reportType:     'Meter Reading',                           // 🔥 REQUIRED
          reportHeader:   body.reportHeader || 'Meter Reading Report',
          reportFormat:   body.reportFormat || 'Excel',              // 🔥 REQUIRED
          reportDay:      body.reportDay,
          reportTime:     body.reportTime,
          email:          body.email,
          deviceIds:      body.deviceIds.join(','),
          isActive:       true,
          createdById:    body.userId ? Number(body.userId) : null,  // 🔥 RBAC - Save creator
          organizationId: body.organizationId ? Number(body.organizationId) : null,
          vendorId:       body.vendorId ? Number(body.vendorId) : null,
        },
      })

      console.log(`✅ Created schedule ${schedule.id} for ${body.email} on ${body.reportDay} at ${body.reportTime}`)

      // Start scheduler if not running
      startScheduler()

      return NextResponse.json(
        { 
          success: true, 
          message: `Report scheduled for ${body.reportDay} at ${body.reportTime}`,
          schedule: {
            id: schedule.id,
            reportType: schedule.reportType,
            reportDay: schedule.reportDay,
            reportTime: schedule.reportTime,
            email: schedule.email,
            createdById: schedule.createdById,
          }
        },
        { headers: corsHeaders }
      )
    }

    return NextResponse.json(
      { error: 'Invalid method. Use "Manual" or "Auto-Generated"' },
      { status: 400, headers: corsHeaders }
    )

  } catch (error: any) {
    console.error('❌ POST /api/report/meter-reading error:', error)
    return NextResponse.json(
      { error: error.message || 'Failed to process request' },
      { status: 500, headers: corsHeaders }
    )
  }
}

// Start scheduler on server startup
if (typeof window === 'undefined') {
  startScheduler()
}