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

/* ================= GET - Get Single Plan ================= */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const planId = parseInt(id)

    if (isNaN(planId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    const plan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId }
    })

    if (!plan) {
      return NextResponse.json(
        { success: false, error: 'Plan not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Parse plan details
    let planDetails: any = {}
    try {
      planDetails = JSON.parse(plan.description || '{}')
    } catch {
      planDetails = { description: plan.description || '' }
    }

    // Parse features
    let features: string[] = []
    try {
      features = typeof plan.features === 'string' 
        ? JSON.parse(plan.features) 
        : plan.features || []
    } catch {
      features = []
    }

    return NextResponse.json(
      {
        success: true,
        plan: {
          id: plan.id,
          name: plan.name,
          description: planDetails.description,
          planCategory: planDetails.planCategory || 'DASHBOARD',
          planType: planDetails.planType,
          duration: plan.duration,
          entityId: planDetails.entityId,
          entityName: planDetails.entityName,
          deviceSelection: planDetails.deviceSelection,
          totalDevices: planDetails.totalDevices,
          pricePerDevice: planDetails.pricePerDevice,
          dashboardPrice: planDetails.dashboardPrice,
          simPrice: planDetails.simPrice,
          totalPrice: plan.price,
          offers: planDetails.offers,
          features,
          isActive: plan.isActive,
          createdAt: plan.createdAt.toISOString().split('T')[0]
        }
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching plan:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch plan' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= PUT - Update Plan ================= */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const planId = parseInt(id)

    if (isNaN(planId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    const existingPlan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId }
    })

    if (!existingPlan) {
      return NextResponse.json(
        { success: false, error: 'Plan not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    const body = await request.json()
    const {
      name,
      description,
      planCategory,
      planType,
      duration,
      entityId,
      entityName,
      deviceSelection,
      selectedDevices,
      totalDevices,
      pricePerDevice,
      dashboardPrice,
      simPrice,
      totalPrice,
      offers,
      features,
      isActive
    } = body

    // Check for duplicate name
    if (name && name !== existingPlan.name) {
      const duplicatePlan = await prisma.subscriptionPlan.findFirst({
        where: {
          name: { equals: name, mode: 'insensitive' },
          id: { not: planId }
        }
      })

      if (duplicatePlan) {
        return NextResponse.json(
          { success: false, error: 'A plan with this name already exists' },
          { status: 400, headers: corsHeaders }
        )
      }
    }

    // Build update data
    const updateData: any = { updatedAt: new Date() }

    if (name) updateData.name = name
    if (duration) updateData.duration = parseInt(duration)
    if (totalPrice !== undefined) updateData.price = parseFloat(totalPrice)
    if (features !== undefined) updateData.features = typeof features === 'string' ? features : JSON.stringify(features)
    if (isActive !== undefined) updateData.isActive = isActive

    // Update description with plan details
    if (description !== undefined || planType !== undefined || planCategory !== undefined) {
      const planDetails = {
        description: description || '',
        planCategory: planCategory || 'DASHBOARD',
        planType: planType || 'ORGANIZATION',
        entityId: entityId ? parseInt(entityId) : null,
        entityName: entityName || '',
        deviceSelection: deviceSelection || 'ALL',
        selectedDevices: selectedDevices || [],
        totalDevices: totalDevices || 0,
        pricePerDevice: pricePerDevice ? parseFloat(pricePerDevice) : 0,
        dashboardPrice: dashboardPrice ? parseFloat(dashboardPrice) : 0,
        simPrice: simPrice ? parseFloat(simPrice) : 0,
        offers: offers ? (typeof offers === 'string' ? JSON.parse(offers) : offers) : []
      }
      updateData.description = JSON.stringify(planDetails)
    }

    const updatedPlan = await prisma.subscriptionPlan.update({
      where: { id: planId },
      data: updateData
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Plan updated successfully',
        plan: {
          id: updatedPlan.id,
          name: updatedPlan.name,
          price: updatedPlan.price,
          duration: updatedPlan.duration,
          isActive: updatedPlan.isActive
        }
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error updating plan:', error)
    return NextResponse.json(
      { success: false, error: `Failed to update plan: ${error}` },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= DELETE - Delete Plan ================= */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const planId = parseInt(id)

    if (isNaN(planId)) {
      return NextResponse.json(
        { success: false, error: 'Invalid plan ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    const existingPlan = await prisma.subscriptionPlan.findUnique({
      where: { id: planId }
    })

    if (!existingPlan) {
      return NextResponse.json(
        { success: false, error: 'Plan not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Check if any active subscriptions are using this plan
    const activeSubscriptions = await prisma.subscription.count({
      where: {
        planId: planId,
        status: 'ACTIVE'
      }
    })

    if (activeSubscriptions > 0) {
      return NextResponse.json(
        { 
          success: false, 
          error: `Cannot delete plan. ${activeSubscriptions} active subscription(s) are using this plan.` 
        },
        { status: 400, headers: corsHeaders }
      )
    }

    await prisma.subscriptionPlan.delete({
      where: { id: planId }
    })

    return NextResponse.json(
      {
        success: true,
        message: 'Plan deleted successfully'
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error deleting plan:', error)
    return NextResponse.json(
      { success: false, error: `Failed to delete plan: ${error}` },
      { status: 500, headers: corsHeaders }
    )
  }
}