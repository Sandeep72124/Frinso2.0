import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,DELETE,PATCH,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

// ==========================================
// GET - FETCH ALL SCHEDULED REPORTS
// ==========================================
export async function GET(req: NextRequest) {
  try {
    const schedules = await prisma.reportSchedule.findMany({
      orderBy: { createdAt: 'desc' },
    })

    console.log(`✅ Found ${schedules.length} scheduled reports`)

    // Transform data for frontend
    const formattedSchedules = schedules.map((schedule, index) => ({
      id: schedule.id,
      sno: index + 1,
      reportType: schedule.reportHeader,
      reportFormat: schedule.reportFormat,
      reportDay: schedule.reportDay,
      reportTime: schedule.reportTime,
      email: schedule.email,
      deviceIds: schedule.deviceIds,
      isActive: schedule.isActive,
      lastSent: schedule.lastSent,
      createdAt: schedule.createdAt,
      updatedAt: schedule.updatedAt,
    }))

    return NextResponse.json(
      { success: true, schedules: formattedSchedules },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ GET schedules error:', err)
    return NextResponse.json(
      { error: 'Failed to fetch schedules' },
      { status: 500, headers: corsHeaders }
    )
  }
}

// ==========================================
// DELETE - DELETE SCHEDULED REPORT
// ==========================================
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'Schedule ID required' },
        { status: 400, headers: corsHeaders }
      )
    }

    await prisma.reportSchedule.delete({
      where: { id: Number(id) },
    })

    console.log(`✅ Deleted schedule: ${id}`)

    return NextResponse.json(
      { success: true, message: 'Schedule deleted successfully' },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ DELETE schedule error:', err)
    return NextResponse.json(
      { error: 'Failed to delete schedule' },
      { status: 500, headers: corsHeaders }
    )
  }
}

// ==========================================
// PATCH - TOGGLE ACTIVE STATUS
// ==========================================
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, isActive } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Schedule ID required' },
        { status: 400, headers: corsHeaders }
      )
    }

    const updated = await prisma.reportSchedule.update({
      where: { id: Number(id) },
      data: { isActive: isActive },
    })

    console.log(`✅ Updated schedule ${id}: isActive = ${isActive}`)

    return NextResponse.json(
      { success: true, schedule: updated },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ PATCH schedule error:', err)
    return NextResponse.json(
      { error: 'Failed to update schedule' },
      { status: 500, headers: corsHeaders }
    )
  }
}