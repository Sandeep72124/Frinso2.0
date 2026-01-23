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
    const type = searchParams.get('type') // ORGANIZATION, VENDOR, DEVICE

    // Return statistics
    if (stats === 'true') {
      const totalSubscriptions = await prisma.subscription.count()
      
      // Organization subscriptions
      const orgTotal = await prisma.subscription.count({
        where: { subscriptionType: 'ORGANIZATION' }
      })
      const orgPaid = await prisma.subscription.count({
        where: { subscriptionType: 'ORGANIZATION', paymentStatus: 'PAID' }
      })
      const orgOutstanding = orgTotal - orgPaid

      // Vendor subscriptions
      const vendorTotal = await prisma.subscription.count({
        where: { subscriptionType: 'VENDOR' }
      })
      const vendorPaid = await prisma.subscription.count({
        where: { subscriptionType: 'VENDOR', paymentStatus: 'PAID' }
      })
      const vendorOutstanding = vendorTotal - vendorPaid

      // Device subscriptions
      const deviceTotal = await prisma.subscription.count({
        where: { subscriptionType: 'DEVICE' }
      })
      const devicePaid = await prisma.subscription.count({
        where: { subscriptionType: 'DEVICE', paymentStatus: 'PAID' }
      })
      const deviceOutstanding = deviceTotal - devicePaid

      return NextResponse.json(
        {
          success: true,
          total: totalSubscriptions,
          organization: {
            total: orgTotal,
            paid: orgPaid,
            outstanding: orgOutstanding
          },
          vendor: {
            total: vendorTotal,
            paid: vendorPaid,
            outstanding: vendorOutstanding
          },
          device: {
            total: deviceTotal,
            paid: devicePaid,
            outstanding: deviceOutstanding
          }
        },
        { headers: corsHeaders }
      )
    }

    // Fetch subscriptions with optional type filter
    const whereClause: any = {}
    if (type) {
      whereClause.subscriptionType = type
    }

    const subscriptions = await prisma.subscription.findMany({
      where: whereClause,
      include: {
        organization: {
          select: { name: true }
        },
        vendor: {
          select: { name: true }
        },
        device: {
          select: { deviceName: true }
        },
        plan: {
          select: { name: true, price: true, duration: true }
        },
        createdBy: {
          select: { name: true }
        }
      },
      orderBy: {
        createdAt: 'desc'
      }
    })

    const formattedSubscriptions = subscriptions.map(sub => ({
      id: sub.id,
      subscriptionNumber: sub.subscriptionNumber,
      type: sub.subscriptionType,
      name: sub.organization?.name || sub.vendor?.name || sub.device?.deviceName || 'N/A',
      planName: sub.plan?.name || 'Custom',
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

    return NextResponse.json(
      {
        success: true,
        count: formattedSubscriptions.length,
        subscriptions: formattedSubscriptions
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching subscriptions:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscriptions', subscriptions: [] },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - Create New Subscription ================= */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      subscriptionType,
      organizationId,
      vendorId,
      deviceId,
      planId,
      startDate,
      customDuration,
      amount,
      paymentStatus,
      paymentDate,
      shippingDate,
      deviceLevel,
      autoRenewal,
      notes,
      createdBy
    } = body

    console.log('Received subscription data:', body)

    // Validate required fields
    if (!subscriptionType || !startDate || !amount) {
      return NextResponse.json(
        { success: false, error: 'Subscription type, start date, and amount are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Validate that correct ID is provided based on type
    if (subscriptionType === 'ORGANIZATION' && !organizationId) {
      return NextResponse.json(
        { success: false, error: 'Organization ID is required for organization subscription' },
        { status: 400, headers: corsHeaders }
      )
    }
    if (subscriptionType === 'VENDOR' && !vendorId) {
      return NextResponse.json(
        { success: false, error: 'Vendor ID is required for vendor subscription' },
        { status: 400, headers: corsHeaders }
      )
    }
    if (subscriptionType === 'DEVICE' && !deviceId) {
      return NextResponse.json(
        { success: false, error: 'Device ID is required for device subscription' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Generate subscription number
    const today = new Date()
    const dateStr = today.toISOString().split('T')[0].replace(/-/g, '')
    
    const todayStart = new Date(today.setHours(0, 0, 0, 0))
    const todayEnd = new Date(today.setHours(23, 59, 59, 999))
    
    const todaySubsCount = await prisma.subscription.count({
      where: {
        createdAt: {
          gte: todayStart,
          lte: todayEnd
        }
      }
    })

    const subscriptionNumber = `SUB-${dateStr}-${String(todaySubsCount + 1).padStart(4, '0')}`

    // Calculate end date and due date
    const start = new Date(startDate)
    let duration = customDuration

    // If plan is selected, use plan duration
    if (planId) {
      const plan = await prisma.subscriptionPlan.findUnique({
        where: { id: parseInt(planId) }
      })
      if (plan) {
        duration = plan.duration
      }
    }

    const endDate = new Date(start)
    endDate.setDate(endDate.getDate() + duration)

    // Due date is typically end date or can be custom
    const dueDate = new Date(endDate)

    // Create subscription
    const subscription = await prisma.subscription.create({
      data: {
        subscriptionNumber,
        subscriptionType,
        organizationId: organizationId ? parseInt(organizationId) : null,
        vendorId: vendorId ? parseInt(vendorId) : null,
        deviceId: deviceId ? parseInt(deviceId) : null,
        planId: planId ? parseInt(planId) : null,
        startDate: start,
        endDate,
        dueDate,
        customDuration: customDuration ? parseInt(customDuration) : null,
        amount: parseFloat(amount),
        paymentStatus: paymentStatus || 'PENDING',
        paymentDate: paymentDate ? new Date(paymentDate) : null,
        shippingDate: shippingDate ? new Date(shippingDate) : null,
        deviceLevel: deviceLevel || null,
        status: 'ACTIVE',
        autoRenewal: autoRenewal || false,
        notes: notes || null,
        createdById: createdBy || 1
      },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
        device: { select: { deviceName: true } },
        plan: { select: { name: true } }
      }
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Subscription created successfully',
        subscription: {
          id: subscription.id,
          subscriptionNumber: subscription.subscriptionNumber,
          name: subscription.organization?.name || subscription.vendor?.name || subscription.device?.deviceName,
          type: subscription.subscriptionType,
          status: subscription.status
        }
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error creating subscription:', error)
    return NextResponse.json(
      { success: false, error: `Failed to create subscription: ${error}` },
      { status: 500, headers: corsHeaders }
    )
  }
}

