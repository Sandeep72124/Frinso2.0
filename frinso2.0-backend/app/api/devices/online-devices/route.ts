import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')
    const userRole = searchParams.get('userRole')

    console.log('📡 Online Devices RBAC:', { userId, userRole })

    let allowedImeis: string[] | null = null

    /* ================= ADMIN ================= */
    if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(userRole || '')) {
      // null = no restriction
      allowedImeis = null
    }

    /* ================= ORGANIZATION ================= */
    else if (userRole === 'ORGANIZATION') {
      const user = await prisma.appUser.findUnique({
        where: { id: Number(userId) },
        select: { organizationId: true }
      })

      if (!user?.organizationId) {
        return NextResponse.json({ success: true, devices: [] })
      }

      const provisions = await prisma.deviceProvision.findMany({
        where: { organizationId: user.organizationId },
        select: { imeiNumber: true }
      })

      allowedImeis = provisions.map(p => p.imeiNumber)
    }

    /* ================= VENDOR ================= */
    else if (userRole === 'VENDOR') {
      const user = await prisma.appUser.findUnique({
        where: { id: Number(userId) },
        select: { vendorId: true }
      })

      if (!user?.vendorId) {
        return NextResponse.json({ success: true, devices: [] })
      }

      const provisions = await prisma.deviceProvision.findMany({
        where: { vendorId: user.vendorId },
        select: { imeiNumber: true }
      })

      allowedImeis = provisions.map(p => p.imeiNumber)
    }

    /* ================= END USER ================= */
    else {
      const provisions = await prisma.deviceProvision.findMany({
        where: { userId: Number(userId) },
        select: { imeiNumber: true }
      })

      allowedImeis = provisions.map(p => p.imeiNumber)
    }

    /* ================= FETCH ONLINE DEVICES ================= */
    const devices = await prisma.device.findMany({
      where: {
        isOnline: true,
        ...(allowedImeis ? { deviceId: { in: allowedImeis } } : {})
      },
      orderBy: { lastSeen: 'desc' },
      select: {
        id: true,
        deviceId: true,
        lastSeen: true,
        rssi: true,
        organization: { select: { name: true } },
        vendor: { select: { name: true } }
      }
    })

    /* ================= MAP PROVISION DATA ================= */
    const imeis = devices.map(d => d.deviceId)

    const provisions = await prisma.deviceProvision.findMany({
      where: { imeiNumber: { in: imeis } },
      select: {
        imeiNumber: true,
        deviceName: true,
        deviceAlias: true
      }
    })

    const provisionMap = new Map(
      provisions.map(p => [p.imeiNumber, p])
    )

    const result = devices.map(d => {
      const p = provisionMap.get(d.deviceId)

      return {
        id: d.id,
        imei: d.deviceId,
        deviceName: p?.deviceName || d.deviceId,
        deviceAlias: p?.deviceAlias || d.deviceId,
        customerName: d.organization?.name || d.vendor?.name || 'N/A',
        rssi: d.rssi ? Number(d.rssi) : null,
        lastSeen: d.lastSeen
          ? new Date(d.lastSeen).toLocaleString('en-IN', { hour12: false })
          : 'N/A',
        status: 'Active'
      }
    })

    console.log(`✅ Online devices: ${result.length}`)

    return NextResponse.json({
      success: true,
      count: result.length,
      devices: result
    })

  } catch (error) {
    console.error('❌ Online devices error:', error)
    return NextResponse.json(
      { success: false, devices: [] },
      { status: 500 }
    )
  }
}
