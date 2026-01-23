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

/* ================= BULK DELETE DEVICE PROVISIONS ================= */
export async function DELETE(req: NextRequest) {
  try {
    const body = await req.json()
    const { ids } = body

    if (!Array.isArray(ids) || ids.length === 0) {
      return NextResponse.json(
        { error: 'No IDs provided for deletion' },
        { status: 400, headers: corsHeaders }
      )
    }

    console.log(`🗑️ Deleting ${ids.length} device provisions`)

    // Delete all related data first (cascade should handle this, but being explicit)
    await prisma.deviceData.deleteMany({
      where: { deviceId: { in: ids } },
    })

  

    // Delete device provisions
    const result = await prisma.deviceProvision.deleteMany({
      where: { id: { in: ids } },
    })

    console.log(`✅ Deleted ${result.count} device provisions`)

    return NextResponse.json(
      {
        success: true,
        deleted: result.count,
        message: `Successfully deleted ${result.count} device provision${result.count > 1 ? 's' : ''}`,
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ BULK DELETE ERROR:', err)
    return NextResponse.json(
      { error: 'Failed to delete device provisions' },
      { status: 500, headers: corsHeaders }
    )
  }
}