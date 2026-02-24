// app/api/device-provisions/route.ts
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { getCurrentUser } from '@/lib/auth'
import { UserRole } from '@prisma/client'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET ALL DEVICES WITH RBAC ================= */
export async function GET(req: NextRequest) {
  try {
    console.log('📡 Fetching devices with RBAC...')

    // ✅ GET CURRENT USER FROM AUTH (instead of query params)
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Please login first' },
        { status: 401, headers: corsHeaders }
      )
    }

    console.log('🔍 User info:', { 
      id: user.id, 
      email: user.email, 
      role: user.role,
      organizationId: user.organizationId,
      vendorId: user.vendorId
    })

    // 🔥 BUILD DYNAMIC FILTER BASED ON ROLE
    let whereClause: any = {}

    // Organization-level roles
    const orgRoles: UserRole[] = [
      UserRole.SUB_ADMIN,
      UserRole.ORGANIZATION,
      UserRole.ROLE_SUB_ADMIN_ORG,
      UserRole.ROLE_CUSTOM_ORGANIZATION,
      UserRole.TEST_SUB_ADMIN_CUSTOM,
    ]

    if (user.role === UserRole.SUPER_ADMIN) {
      // SUPER_ADMIN sees all devices
      console.log('✅ SUPER_ADMIN - showing all devices')
    } else if (orgRoles.includes(user.role)) {
      // Organization roles see their org devices
      whereClause.organizationId = user.organizationId
      console.log(`✅ ORG ROLE (${user.role}) - filtering by organizationId: ${user.organizationId}`)
    } else if (user.role === UserRole.VENDOR) {
      // VENDOR sees their devices
      whereClause.vendorId = user.vendorId
      console.log(`✅ VENDOR - filtering by vendorId: ${user.vendorId}`)
    } else if (user.role === UserRole.END_USER) {
      // END_USER sees only assigned devices
      whereClause.userId = user.id
      console.log(`✅ END_USER - filtering by userId: ${user.id}`)
    } else {
      // Unknown role - no devices
      console.warn('⚠️ Unknown role:', user.role)
      whereClause.id = -1 // No devices
    }

    console.log('🔐 RBAC Filter:', whereClause)

    // 🔥 FETCH FILTERED DEVICE PROVISIONS
    const devices = await prisma.deviceProvision.findMany({
      where: whereClause,
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        user: { select: { name: true, email: true } },
        template: { select: { name: true } },
        tagGroup: { select: { name: true } },
        modbusConfig: { select: { status: true } },
      },
      orderBy: { createdAt: 'desc' },
    })

    console.log(`📊 Found ${devices.length} accessible devices`)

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
        simNumber: device.simNumber || null,
        latitude: device.latitude,
        longitude: device.longitude,
        status: status,
        emoxStatus: device.emoxStatus || 'N/A',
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
        isOnline: device.isOnline || false,
      }
    })

    console.log(`✅ Returning ${devicesWithStatus.length} devices for user ${user.email} (role: ${user.role})`)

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
      { 
        success: false,
        error: 'Failed to fetch devices', 
        details: error instanceof Error ? error.message : String(error) 
      },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= CREATE DEVICE ================= */
export async function POST(req: NextRequest) {
  try {
    // ✅ GET CURRENT USER
    const user = await getCurrentUser()
    
    if (!user) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized - Please login first' },
        { status: 401, headers: corsHeaders }
      )
    }

    const body = await req.json()

    console.log('📝 Creating device:', body.deviceName, 'for user:', user.email)

    // ✅ VALIDATION
    if (!body.imeiNumber || !body.deviceName || !body.deviceAlias || !body.templateId) {
      console.error('❌ Missing required fields:', {
        imeiNumber: !!body.imeiNumber,
        deviceName: !!body.deviceName,
        deviceAlias: !!body.deviceAlias,
        templateId: !!body.templateId,
      })
      
      return NextResponse.json(
        { 
          success: false,
          error: 'Missing required fields (imeiNumber, deviceName, deviceAlias, templateId)' 
        },
        { status: 400, headers: corsHeaders }
      )
    }

    // ✅ VALIDATE SIM NUMBER FORMAT (if provided)
    if (body.simNumber && (body.simNumber.length < 15 || body.simNumber.length > 20)) {
      return NextResponse.json(
        { success: false, error: 'SIM Number must be 15-20 digits' },
        { status: 400, headers: corsHeaders }
      )
    }

    // ✅ RBAC: Determine device ownership based on user role
    let assignedUserId = user.id; // Default: assign to creator
    let assignedOrgId = body.organizationId ? Number(body.organizationId) : user.organizationId;
    let assignedVendorId = body.vendorId ? Number(body.vendorId) : user.vendorId;

    const orgRoles: UserRole[] = [
      UserRole.SUB_ADMIN,
      UserRole.ORGANIZATION,
      UserRole.ROLE_SUB_ADMIN_ORG,
      UserRole.ROLE_CUSTOM_ORGANIZATION,
      UserRole.TEST_SUB_ADMIN_CUSTOM,
    ];

    if (user.role === UserRole.SUPER_ADMIN) {
      // SUPER_ADMIN can create for anyone
      if (body.userId) assignedUserId = Number(body.userId);
      console.log('✅ SUPER_ADMIN creating device');
    } else if (orgRoles.includes(user.role)) {
      // Org roles can create for their organization
      assignedOrgId = user.organizationId; // Force their org
      if (body.userId) assignedUserId = Number(body.userId);
      console.log(`✅ ORG ROLE creating device for org ${assignedOrgId}`);
    } else if (user.role === UserRole.VENDOR) {
      // Vendor can create for their vendor
      assignedVendorId = user.vendorId; // Force their vendor
      console.log(`✅ VENDOR creating device for vendor ${assignedVendorId}`);
    } else if (user.role === UserRole.END_USER) {
      // END_USER can create devices assigned to themselves
      assignedUserId = user.id; // Force to themselves
      console.log(`✅ END_USER creating device for themselves`);
    }

    // Create device
    const device = await prisma.deviceProvision.create({
      data: {
        imeiNumber: body.imeiNumber,
        deviceName: body.deviceName,
        deviceAlias: body.deviceAlias,
        simNumber: body.simNumber || null,
        latitude: body.latitude || null,
        longitude: body.longitude || null,
        organizationId: assignedOrgId,
        vendorId: assignedVendorId,
        userId: assignedUserId,
        templateId: Number(body.templateId),
        tagGroupId: body.tagGroupId ? Number(body.tagGroupId) : null,
      },
    })

    console.log(`✅ Device created: ${device.imeiNumber} by ${user.email}`)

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
    
    // Handle unique constraint violation for IMEI
    if (error.code === 'P2002' && error.meta?.target?.includes('imeiNumber')) {
      return NextResponse.json(
        { success: false, error: 'IMEI Number already exists. Please use a different IMEI Number.' },
        { status: 409, headers: corsHeaders }
      )
    }

    // Handle unique constraint violation for simNumber
    if (error.code === 'P2002' && error.meta?.target?.includes('simNumber')) {
      return NextResponse.json(
        { success: false, error: 'SIM Number already exists. Please use a different SIM Number.' },
        { status: 409, headers: corsHeaders }
      )
    }

    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to create device', 
        details: error instanceof Error ? error.message : String(error) 
      },
      { status: 500, headers: corsHeaders }
    )
  }
}