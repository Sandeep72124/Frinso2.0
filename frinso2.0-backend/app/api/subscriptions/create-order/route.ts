// app/api/subscriptions/create-order/route.ts
import { NextRequest, NextResponse } from 'next/server'
import Razorpay from 'razorpay'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

function formatDateToString(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  return `${day}/${month}/${year}`
}

function parseStringToDate(dateStr: string): Date {
  if (typeof dateStr === 'string' && dateStr.includes('/')) {
    const [day, month, year] = dateStr.split('/')
    return new Date(parseInt(year), parseInt(month) - 1, parseInt(day))
  }
  return new Date(dateStr)
}

async function getAuthenticatedUser(req: NextRequest) {
  try {
    const cookieHeader = req.headers.get('cookie') || ''
    const authRes = await fetch(`${req.nextUrl.origin}/api/auth/me`, {
      headers: { cookie: cookieHeader },
    })
    const authData = await authRes.json()
    
    if (authData?.success && authData.user) {
      return await prisma.appUser.findUnique({
        where: { id: authData.user.id },
        include: { organization: true, vendor: true },
      })
    }
    return null
  } catch {
    return null
  }
}

export async function POST(req: NextRequest) {
  console.log('🔥 CREATE ORDER API HIT')

  try {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return NextResponse.json(
        { success: false, error: 'Razorpay configuration missing' },
        { status: 500, headers: corsHeaders }
      )
    }

    const body = await req.json()
    const { planId, amount, startDate, autoRenewal, subscriptionId, parentSubscriptionId } = body

    console.log('📊 Request:', { planId, amount, startDate, subscriptionId, parentSubscriptionId })

    /* ========== CASE 1: RETRY PENDING PAYMENT ========== */
    if (subscriptionId && !planId) {
      console.log('🔄 PENDING PAYMENT RETRY FOR:', subscriptionId)
      
      const existingSub = await prisma.subscription.findUnique({
        where: { id: Number(subscriptionId) },
        include: { plan: true }
      })

      if (!existingSub) {
        return NextResponse.json(
          { success: false, error: 'Subscription not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      if (existingSub.paymentStatus === 'PAID') {
        return NextResponse.json(
          { success: false, error: 'Payment already completed' },
          { status: 400, headers: corsHeaders }
        )
      }

      const existingOrderId = existingSub.razorpayOrderId || 
        existingSub.notes?.match(/order_[a-zA-Z0-9]+/)?.[0]
      
      if (existingOrderId) {
        console.log('✅ Reusing Razorpay order:', existingOrderId)
        return NextResponse.json({
          success: true,
          orderId: existingOrderId,
          subscriptionId: existingSub.id,
          amount: Math.round(Number(existingSub.amount) * 100),
          currency: 'INR',
          receipt: existingSub.subscriptionNumber,
        }, { headers: corsHeaders })
      }

      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID,
        key_secret: process.env.RAZORPAY_KEY_SECRET,
      })

      const order = await razorpay.orders.create({
        amount: Math.round(Number(existingSub.amount) * 100),
        currency: 'INR',
        receipt: `retry_${Date.now()}`,
        notes: {
          subscriptionId: String(existingSub.id),
          planId: String(existingSub.planId),
          retryPayment: 'true'
        },
      })

      await prisma.subscription.update({
        where: { id: existingSub.id },
        data: { 
          razorpayOrderId: order.id,
          notes: `Razorpay Order: ${order.id} (Retry)` 
        }
      })

      return NextResponse.json({
        success: true,
        orderId: order.id,
        subscriptionId: existingSub.id,
        amount: order.amount,
        currency: order.currency,
        receipt: order.receipt,
      }, { headers: corsHeaders })
    }

    /* ========== CASE 2: NEW SUBSCRIPTION / RENEWAL ========== */
    if (!planId || !amount || !startDate) {
      return NextResponse.json(
        { success: false, error: 'Missing required fields (planId, amount, startDate)' },
        { status: 400, headers: corsHeaders }
      )
    }

    const finalAmount = Number(amount)
    if (isNaN(finalAmount) || finalAmount <= 0) {
      return NextResponse.json(
        { success: false, error: 'Invalid amount' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Get authenticated user
    let user = await getAuthenticatedUser(req)
    if (!user) {
      // Dev fallback - remove in production
      console.warn('⚠️ Auth failed, using fallback')
      user = await prisma.appUser.findFirst({
        where: { isActive: true },
        include: { organization: true, vendor: true },
        orderBy: { id: 'asc' }
      })
    }

    if (!user) {
      return NextResponse.json(
        { success: false, error: 'User not found. Please login again.' },
        { status: 401, headers: corsHeaders }
      )
    }

    console.log('👤 User:', { id: user.id, role: user.role, orgId: user.organizationId, vendorId: user.vendorId })

    // Get plan
    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: Number(planId) },
    })

    if (!plan || !plan.isActive) {
      return NextResponse.json(
        { success: false, error: 'Plan not found or inactive' },
        { status: 404, headers: corsHeaders }
      )
    }

    // 🔥 FIX: Determine entityName, entityId, and assignments based on user role & plan type
    let entityName = ''
    let entityId: number | null = null
    let assignOrganizationId: number | null = null
    let assignVendorId: number | null = null

    if (plan.planType === 'ORGANIZATION') {
      if (user.organizationId && user.organization) {
        entityName = user.organization.name
        entityId = user.organizationId
        assignOrganizationId = user.organizationId
      } else {
        entityName = plan.name
      }
    } else if (plan.planType === 'VENDOR') {
      if (user.vendorId && user.vendor) {
        entityName = user.vendor.name
        entityId = user.vendorId
        assignVendorId = user.vendorId
      } else {
        entityName = plan.name
      }
    } else if (plan.planType === 'DEVICE') {
      entityName = user.name || plan.name
      entityId = user.id
    } else {
      entityName = plan.name
    }

    // Determine plan category
    const planCategory = plan.name?.toLowerCase().includes('sim') ? 'SIM' : 'DASHBOARD'

    console.log('🏢 Entity:', { entityName, entityId, planType: plan.planType, planCategory })

    /* ========== SMART RENEWAL LOGIC ========== */
    let calculatedStartDate = startDate
    let isScheduledSubscription = false
    let activationDate: string | null = null
    let parentSubId: number | null = parentSubscriptionId ? Number(parentSubscriptionId) : null

    if (parentSubId) {
      console.log('🔍 Checking parent subscription:', parentSubId)
      
      const parentSub = await prisma.subscription.findUnique({
        where: { id: parentSubId }
      })

      if (parentSub && parentSub.status === 'ACTIVE') {
        const parentEndDate = parseStringToDate(parentSub.endDate.toString())
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        
        const daysRemaining = Math.ceil((parentEndDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
        
        console.log('📅 Parent ends:', parentSub.endDate, '| Days left:', daysRemaining)

        if (daysRemaining > 0) {
          console.log('✨ SCHEDULING - Parent still active!')
          const newStartDate = new Date(parentEndDate)
          newStartDate.setDate(newStartDate.getDate() + 1)
          calculatedStartDate = newStartDate.toISOString().split('T')[0]
          isScheduledSubscription = true
          activationDate = formatDateToString(newStartDate)
          console.log('🔜 Will activate on:', activationDate)
        }
      }
    }

    // Create Razorpay order
    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    })

    const order = await razorpay.orders.create({
      amount: Math.round(finalAmount * 100),
      currency: 'INR',
      receipt: `sub_${Date.now()}`,
      notes: {
        planId: String(plan.id),
        planName: plan.name,
        userId: String(user.id),
        userEmail: user.email,
        planType: plan.planType,
        isScheduled: String(isScheduledSubscription),
        parentSubscriptionId: parentSubId ? String(parentSubId) : '',
        activationDate: activationDate || ''
      },
    })

    console.log('✅ Razorpay order:', order.id)

    // Calculate dates
    const start = new Date(calculatedStartDate)
    const end = new Date(start)
    end.setDate(end.getDate() + plan.duration)

    const formattedStartDate = formatDateToString(start)
    const formattedEndDate = formatDateToString(end)

    console.log('📅 Dates:', { start: formattedStartDate, end: formattedEndDate, isScheduled: isScheduledSubscription })

    // 🔥 FIX: Create subscription with ALL required fields populated
    const subscription = await prisma.subscription.create({
      data: {
        subscriptionNumber: `SUB-${Date.now()}`,
        subscriptionType: plan.planType,
        planName: plan.name,
        planId: plan.id,
        planCategory: planCategory,           // 🔥 SET plan category
        entityName: entityName,               // 🔥 SET entity name
        entityId: entityId,                   // 🔥 SET entity ID
        startDate: new Date(start),
        endDate: new Date(end),
        dueDate: new Date(end),
        customDuration: plan.duration,
        amount: finalAmount,
        dashboardPrice: planCategory === 'DASHBOARD' ? finalAmount : 0,  // 🔥 SET dashboard price
        simPrice: planCategory === 'SIM' ? finalAmount : 0,              // 🔥 SET sim price
        paymentStatus: 'PENDING',
        status: isScheduledSubscription ? 'SCHEDULED' : 'PENDING',
        autoRenewal: Boolean(autoRenewal),
        createdById: user.id,
        razorpayOrderId: order.id,            // 🔥 Store Razorpay order ID
        notes: `Razorpay Order: ${order.id}${isScheduledSubscription ? ' (Scheduled)' : ''}`,
        
        // 🔥 FIX: Proper organization/vendor assignment based on user
        organizationId: assignOrganizationId,
        vendorId: assignVendorId,
        deviceId: null,
        
        // Smart renewal fields
        isScheduled: isScheduledSubscription,
        activationDate: activationDate,
        parentId: parentSubId
      },
    })

    console.log('✅ Subscription created:', {
      id: subscription.id,
      status: subscription.status,
      entityName: subscription.entityName,
      planCategory: subscription.planCategory,
      organizationId: subscription.organizationId,
      vendorId: subscription.vendorId,
      createdById: subscription.createdById
    })

    return NextResponse.json({
      success: true,
      orderId: order.id,
      subscriptionId: subscription.id,
      amount: order.amount,
      currency: order.currency,
      receipt: order.receipt,
      isScheduled: isScheduledSubscription,
      activationDate: activationDate,
      startDate: formattedStartDate,
      endDate: formattedEndDate,
      message: isScheduledSubscription 
        ? `Subscription scheduled to activate on ${activationDate}` 
        : 'Subscription will activate after payment'
    }, { headers: corsHeaders })

  } catch (error: any) {
    console.error('❌ CREATE ORDER FAILED:', error)
    
    return NextResponse.json({ 
      success: false, 
      error: error?.message || 'Failed to create order',
      details: process.env.NODE_ENV === 'development' ? error.stack : undefined
    }, { status: 500, headers: corsHeaders })
  }
}