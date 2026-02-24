// app/api/subscriptions/route.ts
// 🔥 ADD THIS RBAC LOGIC TO YOUR EXISTING GET HANDLER

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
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

export async function GET(req: NextRequest) {
  console.log('📊 GET SUBSCRIPTIONS API HIT')

  try {
    // Get query params for RBAC
    const { searchParams } = new URL(req.url)
    const userId = searchParams.get('userId')
    const userRole = searchParams.get('userRole')
    const organizationId = searchParams.get('organizationId')
    const vendorId = searchParams.get('vendorId')

    console.log('🔐 RBAC Params:', { userId, userRole, organizationId, vendorId })

    // Also try to get authenticated user from session
    const authUser = await getAuthenticatedUser(req)
    
    // Use authenticated user if available, otherwise use query params
    const effectiveUserId = authUser?.id || (userId ? parseInt(userId) : null)
    const effectiveRole = authUser?.role || userRole
    const effectiveOrgId = authUser?.organizationId || (organizationId ? parseInt(organizationId) : null)
    const effectiveVendorId = authUser?.vendorId || (vendorId ? parseInt(vendorId) : null)

    console.log('🔐 Effective User:', { 
      userId: effectiveUserId, 
      role: effectiveRole, 
      orgId: effectiveOrgId, 
      vendorId: effectiveVendorId 
    })

    // 🔥 BUILD RBAC WHERE CLAUSE
    let whereClause: any = {}

    if (effectiveRole === 'SUPER_ADMIN' || effectiveRole === 'ADMIN') {
      // Admin sees all subscriptions
      console.log('👑 ADMIN - No filter applied')
      whereClause = {}
    } 
    else if (effectiveRole === 'SUB_ADMIN') {
      // SUB_ADMIN sees their organization's subscriptions
      if (effectiveOrgId) {
        whereClause = {
          OR: [
            { organizationId: effectiveOrgId },
            { createdById: effectiveUserId }
          ]
        }
        console.log('🏢 SUB_ADMIN filter for org:', effectiveOrgId)
      } else {
        whereClause = { createdById: effectiveUserId }
      }
    }
    else if (effectiveRole === 'ORGANIZATION') {
      // ORGANIZATION user sees only their organization's subscriptions
      if (effectiveOrgId) {
        whereClause = {
          OR: [
            { organizationId: effectiveOrgId },
            { 
              AND: [
                { subscriptionType: 'ORGANIZATION' },
                { entityId: effectiveOrgId }
              ]
            },
            { createdById: effectiveUserId }
          ]
        }
        console.log('🏢 ORGANIZATION filter for org:', effectiveOrgId)
      } else {
        whereClause = { createdById: effectiveUserId }
      }
    }
    else if (effectiveRole === 'VENDOR') {
      // VENDOR user sees only their vendor's subscriptions
      if (effectiveVendorId) {
        whereClause = {
          OR: [
            { vendorId: effectiveVendorId },
            { 
              AND: [
                { subscriptionType: 'VENDOR' },
                { entityId: effectiveVendorId }
              ]
            },
            { createdById: effectiveUserId }
          ]
        }
        console.log('🏪 VENDOR filter for vendor:', effectiveVendorId)
      } else {
        whereClause = { createdById: effectiveUserId }
      }
    }
    else if (effectiveRole === 'END_USER') {
      // END_USER sees ONLY subscriptions they created
      whereClause = {
        OR: [
          { createdById: effectiveUserId },
          { 
            AND: [
              { subscriptionType: 'DEVICE' },
              { entityId: effectiveUserId }
            ]
          }
        ]
      }
      console.log('👤 END_USER filter for user:', effectiveUserId)
    }
    else {
      // Unknown role - show only their own
      whereClause = { createdById: effectiveUserId }
      console.log('⚠️ Unknown role, showing only createdById:', effectiveUserId)
    }

    // Fetch subscriptions with RBAC filter
    const subscriptions = await prisma.subscription.findMany({
      where: whereClause,
      include: {
        plan: true,
        createdBy: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true
          }
        },
        organization: {
          select: {
            id: true,
            name: true
          }
        },
        vendor: {
          select: {
            id: true,
            name: true
          }
        }
      },
      orderBy: { createdAt: 'desc' }
    })

    console.log(`✅ Returning ${subscriptions.length} subscriptions for ${effectiveRole}`)

    // 🔥 FORMAT RESPONSE - Ensure all required fields are present
    const formattedSubscriptions = subscriptions.map(sub => ({
      id: sub.id,
      subscriptionNumber: sub.subscriptionNumber,
      subscriptionType: sub.subscriptionType,
      type: sub.subscriptionType, // Alias for frontend
      planName: sub.planName || sub.plan?.name || '',
      planId: sub.planId,
      planCategory: sub.planCategory || (sub.planName?.toLowerCase().includes('sim') ? 'SIM' : 'DASHBOARD'),
      entityName: sub.entityName || sub.organization?.name || sub.vendor?.name || sub.planName || '',
      entityId: sub.entityId,
      startDate: sub.startDate,
      endDate: sub.endDate,
      dueDate: sub.dueDate,
      customDuration: sub.customDuration,
      duration: sub.customDuration || sub.plan?.duration || 0,
      amount: sub.amount,
      dashboardPrice: sub.dashboardPrice || 0,
      simPrice: sub.simPrice || 0,
      paymentStatus: sub.paymentStatus,
      status: sub.status,
      autoRenewal: sub.autoRenewal,
      razorpayOrderId: sub.razorpayOrderId,
      transactionId: sub.transactionId,
      paymentDate: sub.paymentDate,
      notes: sub.notes,
      
      // 🔥 CRITICAL: Include ownership fields for frontend RBAC
      createdById: sub.createdById,
      userId: sub.createdById, // Alias
      organizationId: sub.organizationId,
      vendorId: sub.vendorId,
      
      // Related data
      plan: sub.plan,
      createdBy: sub.createdBy,
      organization: sub.organization,
      vendor: sub.vendor,
      
      // Smart renewal fields
      isScheduled: sub.isScheduled,
      activationDate: sub.activationDate,
      parentId: sub.parentId,
    }))

    return NextResponse.json({
      success: true,
      subscriptions: formattedSubscriptions,
      count: formattedSubscriptions.length,
      rbac: {
        userId: effectiveUserId,
        role: effectiveRole,
        organizationId: effectiveOrgId,
        vendorId: effectiveVendorId
      }
    }, { headers: corsHeaders })

  } catch (error: any) {
    console.error('❌ GET SUBSCRIPTIONS FAILED:', error)
    
    return NextResponse.json({
      success: false,
      error: error.message || 'Failed to fetch subscriptions',
      subscriptions: []
    }, { status: 500, headers: corsHeaders })
  }
}