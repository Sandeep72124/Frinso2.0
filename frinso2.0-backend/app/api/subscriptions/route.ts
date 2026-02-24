import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

/* ================= OPTIONS ================= */
export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET - Fetch All Subscriptions or Stats ================= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const stats = searchParams.get('stats')
    const type = searchParams.get('type')

    // Return statistics
    if (stats === 'true') {
      const totalSubscriptions = await prisma.subscription.count()
      
      const orgTotal = await prisma.subscription.count({ where: { subscriptionType: 'ORGANIZATION' } })
      const orgPaid = await prisma.subscription.count({ where: { subscriptionType: 'ORGANIZATION', paymentStatus: 'PAID' } })

      const vendorTotal = await prisma.subscription.count({ where: { subscriptionType: 'VENDOR' } })
      const vendorPaid = await prisma.subscription.count({ where: { subscriptionType: 'VENDOR', paymentStatus: 'PAID' } })

      const deviceTotal = await prisma.subscription.count({ where: { subscriptionType: 'DEVICE' } })
      const devicePaid = await prisma.subscription.count({ where: { subscriptionType: 'DEVICE', paymentStatus: 'PAID' } })

      return NextResponse.json({
        success: true,
        total: totalSubscriptions,
        organization: { total: orgTotal, paid: orgPaid, outstanding: orgTotal - orgPaid },
        vendor: { total: vendorTotal, paid: vendorPaid, outstanding: vendorTotal - vendorPaid },
        device: { total: deviceTotal, paid: devicePaid, outstanding: deviceTotal - devicePaid }
      }, { headers: corsHeaders })
    }

    // Fetch subscriptions with optional type filter
    const whereClause: any = {}
    if (type) whereClause.subscriptionType = type

    const subscriptions = await prisma.subscription.findMany({
      where: whereClause,
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        device: { select: { deviceName: true } },
        plan: { select: { name: true, price: true, duration: true } },
        createdBy: { select: { name: true } }
      },
      orderBy: { createdAt: 'desc' }
    })

    const formattedSubscriptions = subscriptions.map(sub => ({
      id: sub.id,
      subscriptionNumber: sub.subscriptionNumber,
      type: sub.subscriptionType,
      name: sub.organization?.name || sub.vendor?.name || sub.device?.deviceName || 'N/A',
      planName: sub.plan?.name || sub.planName || 'Custom',
      startDate: sub.startDate.toLocaleDateString('en-IN'),
      endDate: sub.endDate.toLocaleDateString('en-IN'),
      dueDate: sub.dueDate ? sub.dueDate.toLocaleDateString('en-IN') : null,
      duration: sub.customDuration || sub.plan?.duration || 0,
      amount: sub.amount,
      paymentStatus: sub.paymentStatus,
      paymentDate: sub.paymentDate ? sub.paymentDate.toLocaleDateString('en-IN') : null,
      status: sub.status,
      autoRenewal: sub.autoRenewal,
      shippingDate: sub.shippingDate ? sub.shippingDate.toLocaleDateString('en-IN') : null,
      deviceLevel: sub.deviceLevel,
      createdBy: sub.createdBy?.name || 'N/A',
      createdAt: sub.createdAt.toLocaleDateString('en-IN')
    }))

    return NextResponse.json({
      success: true,
      count: formattedSubscriptions.length,
      subscriptions: formattedSubscriptions
    }, { headers: corsHeaders })
  } catch (error: any) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to fetch subscriptions', subscriptions: [] },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - Create New Subscription ================= */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📦 Received subscription data:', JSON.stringify(body, null, 2))

    const {
      subscriptionType,
      organizationId,
      vendorId,
      deviceId,
      planId,
      startDate,
      customDuration,
      amount,
      paymentStatus = 'PENDING',
      paymentDate,
      shippingDate,
      deviceLevel,
      autoRenewal = false,
      notes,
      createdById
    } = body

    // ========== VALIDATION ==========
    if (!subscriptionType) {
      return NextResponse.json(
        { success: false, error: 'Subscription type is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!startDate) {
      return NextResponse.json(
        { success: false, error: 'Start date is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (!amount || parseFloat(amount) <= 0) {
      return NextResponse.json(
        { success: false, error: 'Valid amount is required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Validate entity based on type
    if (subscriptionType === 'ORGANIZATION') {
      if (!organizationId) {
        return NextResponse.json(
          { success: false, error: 'Organization is required for Organization subscription' },
          { status: 400, headers: corsHeaders }
        )
      }
      // Verify organization exists
      const org = await prisma.organization.findUnique({ where: { id: parseInt(organizationId) } })
      if (!org) {
        return NextResponse.json(
          { success: false, error: 'Selected organization not found' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    if (subscriptionType === 'VENDOR') {
      if (!vendorId) {
        return NextResponse.json(
          { success: false, error: 'Vendor is required for Vendor subscription' },
          { status: 400, headers: corsHeaders }
        )
      }
      const vendor = await prisma.vendor.findUnique({ where: { id: parseInt(vendorId) } })
      if (!vendor) {
        return NextResponse.json(
          { success: false, error: 'Selected vendor not found' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    if (subscriptionType === 'DEVICE') {
      if (!deviceId) {
        return NextResponse.json(
          { success: false, error: 'Device is required for Device subscription' },
          { status: 400, headers: corsHeaders }
        )
      }
      const device = await prisma.deviceProvision.findUnique({ where: { id: parseInt(deviceId) } })
      if (!device) {
        return NextResponse.json(
          { success: false, error: 'Selected device not found' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    // ========== GENERATE SUBSCRIPTION NUMBER ==========
    const today = new Date()
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '')
    
    const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 0, 0, 0)
    const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
    
    const todaySubsCount = await prisma.subscription.count({
      where: {
        createdAt: { gte: todayStart, lte: todayEnd }
      }
    })

    const subscriptionNumber = `SUB-${dateStr}-${String(todaySubsCount + 1).padStart(4, '0')}`
    console.log('📝 Generated subscription number:', subscriptionNumber)

    // ========== CALCULATE DATES ==========
    const start = new Date(startDate)
    let duration = parseInt(customDuration) || 30

    // If plan is selected, use plan duration
    if (planId) {
      const plan = await prisma.subscriptionPlan.findUnique({ where: { id: parseInt(planId) } })
      if (plan) {
        duration = plan.duration
        console.log('📋 Using plan duration:', duration)
      }
    }

    const endDate = new Date(start)
    endDate.setDate(endDate.getDate() + duration)

    const dueDate = new Date(endDate)
    dueDate.setDate(dueDate.getDate() - 7) // Due date 7 days before end

    console.log('📅 Dates - Start:', start, 'End:', endDate, 'Due:', dueDate)

    // ========== GET PLAN NAME ==========
    let planName = 'Custom Plan'
    if (planId) {
      const plan = await prisma.subscriptionPlan.findUnique({ where: { id: parseInt(planId) } })
      if (plan) planName = plan.name
    }

    // ========== GET ENTITY NAME ==========
    let entityName = ''
    let entityIdNum = null
    
    if (subscriptionType === 'ORGANIZATION' && organizationId) {
      const org = await prisma.organization.findUnique({ where: { id: parseInt(organizationId) } })
      entityName = org?.name || ''
      entityIdNum = parseInt(organizationId)
    } else if (subscriptionType === 'VENDOR' && vendorId) {
      const vendor = await prisma.vendor.findUnique({ where: { id: parseInt(vendorId) } })
      entityName = vendor?.name || ''
      entityIdNum = parseInt(vendorId)
    } else if (subscriptionType === 'DEVICE' && deviceId) {
      const device = await prisma.deviceProvision.findUnique({ where: { id: parseInt(deviceId) } })
      entityName = device?.deviceName || ''
      entityIdNum = parseInt(deviceId)
    }

    // ========== CREATE SUBSCRIPTION ==========
    const subscriptionData: any = {
      subscriptionNumber,
      subscriptionType,
      startDate: start,
      endDate,
      dueDate,
      customDuration: duration,
      amount: parseFloat(amount),
      paymentStatus,
      status: 'ACTIVE',
      autoRenewal: autoRenewal === true || autoRenewal === 'true',
      notes: notes || null,
      planName,
      entityName,
      entityId: entityIdNum,
      createdById: createdById ? parseInt(createdById) : 1
    }

    // Add entity relations
    if (subscriptionType === 'ORGANIZATION' && organizationId) {
      subscriptionData.organizationId = parseInt(organizationId)
    }
    if (subscriptionType === 'VENDOR' && vendorId) {
      subscriptionData.vendorId = parseInt(vendorId)
    }
    if (subscriptionType === 'DEVICE' && deviceId) {
      subscriptionData.deviceId = parseInt(deviceId)
      if (deviceLevel) subscriptionData.deviceLevel = deviceLevel
      if (shippingDate) subscriptionData.shippingDate = new Date(shippingDate)
    }
    if (planId) {
      subscriptionData.planId = parseInt(planId)
    }
    if (paymentStatus === 'PAID' && paymentDate) {
      subscriptionData.paymentDate = new Date(paymentDate)
    }

    console.log('💾 Creating subscription with data:', JSON.stringify(subscriptionData, null, 2))

    const subscription = await prisma.subscription.create({
      data: subscriptionData,
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        device: { select: { deviceName: true } },
        plan: { select: { name: true } }
      }
    })

    console.log('✅ Subscription created successfully:', subscription.id)

    return NextResponse.json({
      success: true,
      message: 'Subscription created successfully',
      subscription: {
        id: subscription.id,
        subscriptionNumber: subscription.subscriptionNumber,
        name: subscription.organization?.name || subscription.vendor?.name || subscription.device?.deviceName || entityName,
        type: subscription.subscriptionType,
        status: subscription.status,
        amount: subscription.amount,
        startDate: subscription.startDate.toISOString().split('T')[0],
        endDate: subscription.endDate.toISOString().split('T')[0]
      }
    }, { status: 201, headers: corsHeaders })

  } catch (error: any) {
    console.error('❌ Error creating subscription:', error)
    return NextResponse.json(
      { success: false, error: error.message || 'Failed to create subscription' },
      { status: 500, headers: corsHeaders }
    )
  }
}