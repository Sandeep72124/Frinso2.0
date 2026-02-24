import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,DELETE,PATCH,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

// ─── RBAC helper ────────────────────────────────────────────────────────────
function isAdminRole(role: string) {
  return ['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(role)
}

// ============================================================
// GET — Fetch schedules (RBAC scoped)
// ============================================================
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId         = searchParams.get('userId')
    const userRole       = searchParams.get('userRole')
    const userEmail      = searchParams.get('userEmail')
    const organizationId = searchParams.get('organizationId')
    const vendorId       = searchParams.get('vendorId')

    console.log('📥 GET /api/report params:', { userId, userRole, userEmail, organizationId, vendorId })

    // 🔥 Fetch ALL schedules first
    const allSchedules = await prisma.reportSchedule.findMany({
      orderBy: { createdAt: 'desc' },
    })

    console.log(`📊 Total schedules in DB: ${allSchedules.length}`)

    let filteredSchedules = allSchedules

    // 🔥 RBAC Filtering
    if (userId && userRole && !isAdminRole(userRole)) {
      const userIdNum = Number(userId)
      const userEmailLower = userEmail?.toLowerCase() || ''
      const orgId = organizationId ? Number(organizationId) : null
      const venId = vendorId ? Number(vendorId) : null

      console.log(`🔍 Filtering for non-admin user:`, { userIdNum, userEmailLower, orgId, venId })

      filteredSchedules = allSchedules.filter((schedule: any) => {
        // Method 1: createdById matches userId
        if (schedule.createdById === userIdNum) {
          console.log(`✅ Schedule ${schedule.id}: Matched by createdById`)
          return true
        }

        // Method 2: schedule.email matches user's email
        if (userEmailLower && schedule.email?.toLowerCase() === userEmailLower) {
          console.log(`✅ Schedule ${schedule.id}: Matched by email`)
          return true
        }

        // Method 3: Organization access
        if (userRole === 'ORGANIZATION' && orgId && schedule.organizationId === orgId) {
          console.log(`✅ Schedule ${schedule.id}: Matched by organizationId`)
          return true
        }

        // Method 4: Vendor access
        if (userRole === 'VENDOR' && venId && schedule.vendorId === venId) {
          console.log(`✅ Schedule ${schedule.id}: Matched by vendorId`)
          return true
        }

        return false
      })

      console.log(`📋 After filtering: ${filteredSchedules.length} schedules for user ${userId}`)
    } else {
      console.log(`👑 Admin user - showing all ${filteredSchedules.length} schedules`)
    }

    // Format response
    const formattedSchedules = filteredSchedules.map((schedule: any, index: number) => ({
      id:             schedule.id,
      sno:            index + 1,
      reportType:     schedule.reportHeader || schedule.reportType || 'General Report',
      reportFormat:   schedule.reportFormat,
      reportDay:      schedule.reportDay,
      reportTime:     schedule.reportTime,
      email:          schedule.email,
      deviceIds:      schedule.deviceIds,
      isActive:       schedule.isActive,
      lastSent:       schedule.lastSent,
      createdAt:      schedule.createdAt,
      updatedAt:      schedule.updatedAt,
      createdById:    schedule.createdById ?? null,
      organizationId: schedule.organizationId ?? null,
      vendorId:       schedule.vendorId ?? null,
    }))

    return NextResponse.json(
      { success: true, schedules: formattedSchedules, total: formattedSchedules.length },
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

// ============================================================
// POST — Create new schedule (with createdById)
// ============================================================
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const {
      reportHeader,
      reportType,
      reportFormat,
      reportDay,
      reportTime,
      email,
      deviceIds,
      userId,
      organizationId,
      vendorId,
    } = body

    console.log('📥 POST /api/report body:', body)

    // Validation
    if (!reportFormat || !reportDay || !reportTime || !email) {
      return NextResponse.json(
        { error: 'Missing required fields (reportFormat, reportDay, reportTime, email)' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required to create schedule' },
        { status: 401, headers: corsHeaders }
      )
    }

    // 🔥 Create schedule with createdById
    const schedule = await prisma.reportSchedule.create({
      data: {
        reportType:     reportType || 'General Report',
        reportHeader:   reportHeader || reportType || 'General Report',
        reportFormat,
        reportDay,
        reportTime,
        email,
        deviceIds:      deviceIds || '',
        isActive:       true,
        createdById:    Number(userId),  // 🔥 IMPORTANT: Save creator ID
        organizationId: organizationId ? Number(organizationId) : null,
        vendorId:       vendorId ? Number(vendorId) : null,
      },
    })

    console.log(`✅ Created schedule ${schedule.id} by userId=${userId}`)

    return NextResponse.json(
      { 
        success: true, 
        message: 'Schedule created successfully',
        schedule: {
          id: schedule.id,
          reportType: schedule.reportHeader || schedule.reportType,
          createdById: schedule.createdById,
        }
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (err) {
    console.error('❌ POST schedule error:', err)
    return NextResponse.json(
      { error: 'Failed to create schedule' },
      { status: 500, headers: corsHeaders }
    )
  }
}

// ============================================================
// DELETE — Delete schedule
// ============================================================
export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const id        = searchParams.get('id')
    const userId    = searchParams.get('userId')
    const userRole  = searchParams.get('userRole')
    const userEmail = searchParams.get('userEmail')

    if (!id) {
      return NextResponse.json(
        { error: 'Schedule ID required' },
        { status: 400, headers: corsHeaders }
      )
    }

    const existing = await prisma.reportSchedule.findUnique({
      where: { id: Number(id) },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Schedule not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Check ownership for non-admin
    if (userId && userRole && !isAdminRole(userRole)) {
      const isOwner = 
        existing.createdById === Number(userId) ||
        existing.email?.toLowerCase() === userEmail?.toLowerCase()
      
      if (!isOwner) {
        return NextResponse.json(
          { error: 'Unauthorized — you can only delete your own schedules' },
          { status: 403, headers: corsHeaders }
        )
      }
    }

    await prisma.reportSchedule.delete({ where: { id: Number(id) } })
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

// ============================================================
// PATCH — Toggle active status
// ============================================================
export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json()
    const { id, isActive, userId, userRole, userEmail } = body

    if (!id) {
      return NextResponse.json(
        { error: 'Schedule ID required' },
        { status: 400, headers: corsHeaders }
      )
    }

    const existing = await prisma.reportSchedule.findUnique({
      where: { id: Number(id) },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Schedule not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Check ownership for non-admin
    if (userId && userRole && !isAdminRole(userRole)) {
      const isOwner = 
        existing.createdById === Number(userId) ||
        existing.email?.toLowerCase() === userEmail?.toLowerCase()
      
      if (!isOwner) {
        return NextResponse.json(
          { error: 'Unauthorized — you can only update your own schedules' },
          { status: 403, headers: corsHeaders }
        )
      }
    }

    const updated = await prisma.reportSchedule.update({
      where: { id: Number(id) },
      data:  { isActive },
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