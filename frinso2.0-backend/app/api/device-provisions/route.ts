import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET ALL DEVICES WITH MODBUS STATUS ================= */
export async function GET(req: NextRequest) {
  try {
    console.log('📡 Fetching all devices with Modbus status...')

    // 🔥 GET CURRENT USER FROM QUERY PARAMS
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')
    const userRole = searchParams.get('userRole')

    // 🔥 BUILD DYNAMIC FILTER BASED ON ROLE
    let whereClause: any = {}

    if (userId && userRole) {
      switch (userRole) {
        case 'SUPER_ADMIN':
        case 'ADMIN':
        case 'SUB_ADMIN':
          // Admins can see all devices - no filter
          break

        case 'ORGANIZATION':
        case 'VENDOR':
        case 'END_USER':
        default:
          // Non-admin users see only their own created devices
          whereClause.userId = Number(userId)
          break
      }
      console.log(`🔐 RBAC Filter applied: Role=${userRole}, UserId=${userId}`)
    }

    // 🔥 FETCH FILTERED DEVICE PROVISIONS
    const devices = await prisma.deviceProvision.findMany({
      where: whereClause,
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        user: { select: { name: true, email: true } },
        template: { select: { name: true } },
        tagGroup: { select: { name: true } },
        modbusConfig: { select: { status: true } },  // 🔥 Include Modbus config
      },
      orderBy: { createdAt: 'desc' },
    })

    // 🔥 MAP WITH STATUS CALCULATION
    const devicesWithStatus = devices.map((device) => {
      // 🔥 DETERMINE STATUS BASED ON MODBUS CONFIG
      let status = 'INACTIVE'  // Default: no config

      if (device.modbusConfig && (device.modbusConfig.status === 'PENDING' || device.modbusConfig.status === 'ACTIVE')) {
        status = 'ACTIVE'  // Active only if config exists and is pending/active
      }

      return {
        id: device.id,
        imeiNumber: device.imeiNumber,
        deviceName: device.deviceName,
        deviceAlias: device.deviceAlias,
        status: status,  // 🔥 STATUS BASED ON MODBUS CONFIG
        emoxStatus: 'N/A',  // Will be fetched individually if needed
        organizationId: device.organizationId,
        organizationName: device.organization?.name || null,
        vendorId: device.vendorId,
        vendorName: device.vendor?.name || null,
        userId: device.userId,
        userName: device.user?.name || 'Unknown',
        userEmail: device.user?.email || '',
        templateId: device.templateId,
        templateName: device.template?.name || null,
        tagGroupId: device.tagGroupId,
        tagGroupName: device.tagGroup?.name || null,
        createdAt: device.createdAt,
        isOnline: false,  // Will be set from Device table if needed
      }
    })

    console.log(`✅ Fetched ${devicesWithStatus.length} devices for user ${userId} (role: ${userRole})`)

    return NextResponse.json(
      {
        success: true,
        count: devicesWithStatus.length,
        devices: devicesWithStatus,
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ GET devices error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch devices', details: String(error) },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= CREATE DEVICE ================= */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()

    console.log('📝 Creating device:', body.deviceName)

    // Validate required fields
    if (!body.userId || !body.imeiNumber || !body.deviceName || !body.deviceAlias || !body.templateId) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Create device
    const device = await prisma.deviceProvision.create({
      data: {
        imeiNumber: body.imeiNumber,
        deviceName: body.deviceName,
        deviceAlias: body.deviceAlias,
        latitude: body.latitude || null,
        longitude: body.longitude || null,
        organizationId: body.organizationId ? Number(body.organizationId) : null,
        vendorId: body.vendorId ? Number(body.vendorId) : null,
        userId: Number(body.userId),
        templateId: Number(body.templateId),
        tagGroupId: body.tagGroupId ? Number(body.tagGroupId) : null,
      },
    })

    console.log(`✅ Device created: ${device.imeiNumber}`)

    return NextResponse.json(
      {
        success: true,
        message: 'Device created successfully',
        device,
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error: any) {
    console.error('❌ POST device error:', error)
    return NextResponse.json(
      { error: 'Failed to create device', details: String(error) },
      { status: 500, headers: corsHeaders }
    )
  }
}