import { NextResponse } from 'next/server'
import ExcelJS from 'exceljs'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= DOWNLOAD TEMPLATE ================= */
export async function GET() {
  try {
    const workbook = new ExcelJS.Workbook()
    const worksheet = workbook.addWorksheet('Devices')

    // Define columns
    worksheet.columns = [
      { header: 'imeiNumber', key: 'imeiNumber', width: 20 },
      { header: 'deviceName', key: 'deviceName', width: 22 },
      { header: 'deviceAlias', key: 'deviceAlias', width: 18 },
      { header: 'latitude', key: 'latitude', width: 14 },
      { header: 'longitude', key: 'longitude', width: 14 },
      { header: 'templateId', key: 'templateId', width: 14 },
      { header: 'tagGroupId', key: 'tagGroupId', width: 14 },
    ]

    // Add sample rows
    worksheet.addRows([
      {
        imeiNumber: '123456789012345',
        deviceName: 'Sample Device 1',
        deviceAlias: 'Device-001',
        latitude: '19.0760',
        longitude: '72.8777',
        templateId: '1',
        tagGroupId: '1',
      },
      {
        imeiNumber: '987654321098765',
        deviceName: 'Sample Device 2',
        deviceAlias: 'Device-002',
        latitude: '28.7041',
        longitude: '77.1025',
        templateId: '2',
        tagGroupId: '2',
      },
    ])

    // Style header row (optional but professional)
    worksheet.getRow(1).font = { bold: true }

    const buffer = await workbook.xlsx.writeBuffer()

    return new NextResponse(buffer, {
      headers: {
        ...corsHeaders,
        'Content-Type':
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'Content-Disposition':
          'attachment; filename=device_template.xlsx',
      },
    })
  } catch (error) {
    console.error('Error generating template:', error)
    return NextResponse.json(
      { error: 'Failed to generate template' },
      { status: 500, headers: corsHeaders }
    )
  }
}
