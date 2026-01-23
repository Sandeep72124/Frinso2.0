import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= BULK DELETE DEVICE DATA ================= */
export async function DELETE(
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

    const body = await req.json()
    const { ids } = body

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'No IDs provided for deletion' },
        { status: 400, headers: corsHeaders }
      )
    }

    console.log(`🗑️ Deleting ${ids.length} records for device ${deviceId}`)

    // Delete records
    const result = await prisma.deviceData.deleteMany({
      where: {
        id: { in: ids },
        deviceId, // Ensure records belong to this device
      },
    })

    console.log(`✅ Deleted ${result.count} records`)

    return NextResponse.json(
      {
        success: true,
        deleted: result.count,
        message: `Successfully deleted ${result.count} record${result.count > 1 ? 's' : ''}`,
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ DELETE ERROR:', err)
    return NextResponse.json(
      { error: 'Failed to delete records' },
      { status: 500, headers: corsHeaders }
    )
  }
}