import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

export async function GET(request: NextRequest) {
  try {
    const params = request.nextUrl.searchParams

    const userId = params.get('userId')
    const userRole = params.get('userRole')
    const state = params.get('state')
    const city = params.get('city')
    const area = params.get('area')

    /* ---------------- LOCATION FILTER (DEVICE) ---------------- */
    const locationFilter: any = {}
    if (state) locationFilter.state = state
    if (city) locationFilter.city = city
    if (area) locationFilter.area = area

    let allowedImeis: string[] | null = null
    let provisionWhere: any = {}

    /* ---------------- RBAC ---------------- */
    if (userId && userRole) {
      // ✅ ADMINS
      if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(userRole)) {
        allowedImeis = null
      }

      // ✅ ORGANIZATION
      else if (userRole === 'ORGANIZATION') {
        const u = await prisma.appUser.findUnique({
          where: { id: Number(userId) },
          select: { organizationId: true },
        })

        if (u?.organizationId) {
          provisionWhere.organizationId = u.organizationId
        }

        const provisions = await prisma.deviceProvision.findMany({
          where: provisionWhere,
          select: { imeiNumber: true },
        })

        allowedImeis = provisions.map(p => p.imeiNumber)
      }

      // ✅ VENDOR
      else if (userRole === 'VENDOR') {
        const u = await prisma.appUser.findUnique({
          where: { id: Number(userId) },
          select: { vendorId: true },
        })

        if (u?.vendorId) {
          provisionWhere.vendorId = u.vendorId
        }

        const provisions = await prisma.deviceProvision.findMany({
          where: provisionWhere,
          select: { imeiNumber: true },
        })

        allowedImeis = provisions.map(p => p.imeiNumber)
      }

      // ✅ END USER
      else {
        provisionWhere.userId = Number(userId)

        const provisions = await prisma.deviceProvision.findMany({
          where: provisionWhere,
          select: { imeiNumber: true },
        })

        allowedImeis = provisions.map(p => p.imeiNumber)
      }
    }

    /* ---------------- DEVICE FILTER ---------------- */
    const deviceWhere: any = {
      ...locationFilter,
      ...(allowedImeis ? { deviceId: { in: allowedImeis } } : {}),
    }

    /* ---------------- COUNTS ---------------- */
    const [
      organizations,
      vendors,
      provisionCount,
      totalDevices,
      onlineDevices,
      offlineDevices,
    ] = await Promise.all([
      prisma.organization.count(),
      prisma.vendor.count(),
      prisma.deviceProvision.count({ where: provisionWhere }),

      prisma.device.count({ where: deviceWhere }),
      prisma.device.count({ where: { ...deviceWhere, isOnline: true } }),
      prisma.device.count({ where: { ...deviceWhere, isOnline: false } }),
    ])

    return NextResponse.json(
      {
        organizations,
        vendors,
        deviceProvisions: provisionCount,
        devices: totalDevices,
        onlineDevices,
        offlineDevices,
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ Overview API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch overview data' },
      { status: 500, headers: corsHeaders }
    )
  }
}
