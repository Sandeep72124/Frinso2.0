export const runtime = 'nodejs'

import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import ExcelJS from 'exceljs'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

export async function POST(req: Request) {
  try {
    const formData = await req.formData()

    const file = formData.get('file')
    const organizationId = formData.get('organizationId')
    const vendorId = formData.get('vendorId')
    const userId = formData.get('userId')

    if (!file || !organizationId || !vendorId || !userId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Invalid file upload' },
        { status: 400, headers: corsHeaders }
      )
    }

    /* ---------- READ EXCEL FILE ---------- */
    const arrayBuffer = await file.arrayBuffer()
    const uint8Array = new Uint8Array(arrayBuffer)

    const workbook = new ExcelJS.Workbook()
    await workbook.xlsx.load(uint8Array as any)

    const worksheet = workbook.worksheets[0]
    if (!worksheet) {
      return NextResponse.json(
        { error: 'No worksheet found in Excel file' },
        { status: 400, headers: corsHeaders }
      )
    }

    const devices: any[] = []
    const errors: string[] = []

    for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber++) {
      const row = worksheet.getRow(rowNumber)

      const imeiNumber = row.getCell(1).text?.trim()
      const deviceName = row.getCell(2).text?.trim()
      const deviceAlias = row.getCell(3).text?.trim()

      if (!imeiNumber || !deviceName || !deviceAlias) {
        errors.push(`Row ${rowNumber}: Missing required fields`)
        continue
      }

      const exists = await prisma.deviceProvision.findUnique({
        where: { imeiNumber },
      })

      if (exists) {
        errors.push(`Row ${rowNumber}: IMEI already exists`)
        continue
      }

      devices.push({
        imeiNumber,
        deviceName,
        deviceAlias,
        organizationId: Number(organizationId),
        vendorId: Number(vendorId),
        userId: Number(userId),
        status: 'ACTIVE',
        emoxStatus: 'Inactive',
      })
    }

    if (devices.length) {
      await prisma.deviceProvision.createMany({
        data: devices,
        skipDuplicates: true,
      })
    }

    return NextResponse.json(
      { success: true, uploaded: devices.length, errors },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Bulk upload runtime error:', error)
    return NextResponse.json(
      { error: 'Internal server error during bulk upload' },
      { status: 500, headers: corsHeaders }
    )
  }
}
