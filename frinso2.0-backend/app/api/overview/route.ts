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

    const userId   = params.get('userId')
    const userRole = params.get('userRole')
    const state    = params.get('state')
    const city     = params.get('city')
    const area     = params.get('area')

    /* ---------------- LOCATION FILTER (DEVICE) ---------------- */
    const locationFilter: any = {}
    if (state) locationFilter.state = state
    if (city)  locationFilter.city  = city
    if (area)  locationFilter.area  = area

    let allowedImeis: string[] | null = null
    let provisionWhere: any = {}

    // ─── Resolved context after RBAC lookup ───────────────────────
    let resolvedOrganizationId: number | null = null
    let resolvedVendorId:       number | null = null
    let resolvedUserId:         number | null = null

    /* ================================================================
       RBAC — build provisionWhere + resolve entity IDs for subscriptions
    ================================================================ */
    if (userId && userRole) {

      // ── ADMINS: see everything ──────────────────────────────────
      if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(userRole)) {
        allowedImeis = null
        // no restriction — resolvedOrganizationId / vendorId / userId stay null
      }

      // ── ORGANIZATION ────────────────────────────────────────────
      else if (userRole === 'ORGANIZATION') {
        const u = await prisma.appUser.findUnique({
          where:  { id: Number(userId) },
          select: { organizationId: true },
        })

        if (u?.organizationId) {
          provisionWhere.organizationId = u.organizationId
          resolvedOrganizationId        = u.organizationId
        }

        const provisions = await prisma.deviceProvision.findMany({
          where:  provisionWhere,
          select: { imeiNumber: true },
        })
        allowedImeis = provisions.map(p => p.imeiNumber)
      }

      // ── VENDOR ──────────────────────────────────────────────────
      else if (userRole === 'VENDOR') {
        const u = await prisma.appUser.findUnique({
          where:  { id: Number(userId) },
          select: { vendorId: true },
        })

        if (u?.vendorId) {
          provisionWhere.vendorId = u.vendorId
          resolvedVendorId        = u.vendorId
        }

        const provisions = await prisma.deviceProvision.findMany({
          where:  provisionWhere,
          select: { imeiNumber: true },
        })
        allowedImeis = provisions.map(p => p.imeiNumber)
      }

      // ── END_USER / SUB_ADMIN / others ───────────────────────────
      else {
        provisionWhere.userId = Number(userId)
        resolvedUserId        = Number(userId)

        const provisions = await prisma.deviceProvision.findMany({
          where:  provisionWhere,
          select: { imeiNumber: true },
        })
        allowedImeis = provisions.map(p => p.imeiNumber)
      }
    }

    /* ================================================================
       SUBSCRIPTION FILTER — scoped to the logged-in entity
       ─────────────────────────────────────────────────────────────────
       Rules:
         ADMIN roles      → see ALL subscriptions (no where clause)
         ORGANIZATION     → subscriptions where organizationId matches
         VENDOR           → subscriptions where vendorId matches
         END_USER / others→ subscriptions where createdById matches
    ================================================================ */
    let subscriptionWhere: any = {}

    if (userId && userRole) {
      if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(userRole)) {
        // No restriction — admin sees everything
        subscriptionWhere = {}
      } else if (userRole === 'ORGANIZATION' && resolvedOrganizationId) {
        subscriptionWhere = { organizationId: resolvedOrganizationId }
      } else if (userRole === 'VENDOR' && resolvedVendorId) {
        subscriptionWhere = { vendorId: resolvedVendorId }
      } else {
        // END_USER / custom roles — subscriptions they created
        subscriptionWhere = { createdById: Number(userId) }
      }
    }

    /* ================================================================
       DEVICE FILTER
    ================================================================ */
    const deviceWhere: any = {
      ...locationFilter,
      ...(allowedImeis ? { deviceId: { in: allowedImeis } } : {}),
    }

    /* ================================================================
       PARALLEL QUERIES
    ================================================================ */
    const [
      organizations,
      vendors,
      provisionCount,
      totalDevices,
      onlineDevices,
      offlineDevices,

      // ─── Subscription counts (RBAC-scoped) ───
      subOrganizationTotal,
      subOrganizationPaid,
      subVendorTotal,
      subVendorPaid,
      subDeviceTotal,
      subDevicePaid,
    ] = await Promise.all([
      prisma.organization.count(),
      prisma.vendor.count(),
      prisma.deviceProvision.count({ where: provisionWhere }),
      prisma.device.count({ where: deviceWhere }),
      prisma.device.count({ where: { ...deviceWhere, isOnline: true  } }),
      prisma.device.count({ where: { ...deviceWhere, isOnline: false } }),

      // Organization subscriptions
      prisma.subscription.count({
        where: { ...subscriptionWhere, subscriptionType: 'ORGANIZATION' },
      }),
      prisma.subscription.count({
        where: { ...subscriptionWhere, subscriptionType: 'ORGANIZATION', paymentStatus: 'PAID' },
      }),

      // Vendor subscriptions
      prisma.subscription.count({
        where: { ...subscriptionWhere, subscriptionType: 'VENDOR' },
      }),
      prisma.subscription.count({
        where: { ...subscriptionWhere, subscriptionType: 'VENDOR', paymentStatus: 'PAID' },
      }),

      // Device subscriptions
      prisma.subscription.count({
        where: { ...subscriptionWhere, subscriptionType: 'DEVICE' },
      }),
      prisma.subscription.count({
        where: { ...subscriptionWhere, subscriptionType: 'DEVICE', paymentStatus: 'PAID' },
      }),
    ])

    /* ================================================================
       BUILD SUBSCRIPTION STATS RESPONSE
    ================================================================ */
    const subscriptionStats = {
      organization: {
        total:       subOrganizationTotal,
        paid:        subOrganizationPaid,
        outstanding: subOrganizationTotal - subOrganizationPaid,
      },
      vendor: {
        total:       subVendorTotal,
        paid:        subVendorPaid,
        outstanding: subVendorTotal - subVendorPaid,
      },
      device: {
        total:       subDeviceTotal,
        paid:        subDevicePaid,
        outstanding: subDeviceTotal - subDevicePaid,
      },
    }

    /* ================================================================
       MONTHLY COSTS (last 6 months, RBAC-scoped) - WITH AMOUNT & BREAKDOWN
    ================================================================ */
    const now = new Date()
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1)

    const allRecentSubscriptions = await prisma.subscription.findMany({
      where: {
        ...subscriptionWhere,
        startDate: { gte: sixMonthsAgo },
      },
      select: { 
        startDate: true, 
        amount: true, 
        paymentStatus: true,
        subscriptionType: true,
        planId: true,
        planName: true,
        plan: {
          select: { name: true }
        }
      },
    })

    // 🔥 Helper function to categorize subscription
    const categorizeSubscription = (sub: any): 'dashboard' | 'sim' | 'device' | 'other' => {
      const planName = (sub.planName || sub.plan?.name || '').toLowerCase()
      const type = (sub.subscriptionType || '').toLowerCase()
      
      // Dashboard / Platform / Software
      if (planName.includes('dashboard') || planName.includes('platform') || 
          planName.includes('software') || planName.includes('cloud') ||
          planName.includes('saas') || planName.includes('license') ||
          planName.includes('subscription') || planName.includes('basic') ||
          planName.includes('standard') || planName.includes('premium') ||
          planName.includes('enterprise')) {
        return 'dashboard'
      }
      
      // SIM / Data / Connectivity
      if (planName.includes('sim') || planName.includes('data') || 
          planName.includes('connectivity') || planName.includes('network') ||
          planName.includes('gsm') || planName.includes('lte') || 
          planName.includes('4g') || planName.includes('5g') ||
          planName.includes('cellular') || planName.includes('mobile')) {
        return 'sim'
      }
      
      // Device / Hardware
      if (type === 'device' || planName.includes('device') || 
          planName.includes('hardware') || planName.includes('sensor') ||
          planName.includes('meter') || planName.includes('gateway') ||
          planName.includes('controller') || planName.includes('module')) {
        return 'device'
      }
      
      return 'other'
    }

    interface PriceBreakdown {
      dashboard: number
      sim: number
      device: number
      other: number
    }

    interface MonthlyCostData {
      month: string
      cost: number
      amount: number
      breakdown: PriceBreakdown
    }

    const monthlyCosts: MonthlyCostData[] = []

    for (let i = 5; i >= 0; i--) {
      const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
      const monthName  = targetDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })

      const monthSubs = allRecentSubscriptions.filter(s => {
        const d = new Date(s.startDate)
        return (
          d.getMonth()    === targetDate.getMonth() &&
          d.getFullYear() === targetDate.getFullYear()
        )
      })

      // 🔥 Calculate total amount (only PAID subscriptions)
      const paidSubs = monthSubs.filter(s => s.paymentStatus === 'PAID')
      const totalAmount = paidSubs.reduce((acc, s) => acc + (Number(s.amount) || 0), 0)

      // 🔥 Calculate breakdown by category
      const breakdown: PriceBreakdown = { dashboard: 0, sim: 0, device: 0, other: 0 }
      paidSubs.forEach(sub => {
        const category = categorizeSubscription(sub)
        breakdown[category] += Number(sub.amount) || 0
      })

      monthlyCosts.push({
        month: monthName,
        cost: monthSubs.length,
        amount: totalAmount,
        breakdown
      })
    }

    return NextResponse.json(
      {
        // Device / infra stats
        organizations,
        vendors,
        deviceProvisions: provisionCount,
        devices:          totalDevices,
        onlineDevices,
        offlineDevices,

        // Subscription stats (RBAC-scoped)
        subscriptionStats,
        monthlyCosts,

        // Convenience flags for frontend
        success:  true,
        userRole,
        scopedTo: resolvedOrganizationId
          ? `organization:${resolvedOrganizationId}`
          : resolvedVendorId
          ? `vendor:${resolvedVendorId}`
          : resolvedUserId
          ? `user:${resolvedUserId}`
          : 'admin:all',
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