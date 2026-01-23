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

/* ================= GET - Fetch All Plans ================= */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')
    const activeOnly = searchParams.get('active') === 'true'

    const whereClause: any = {}
    
    if (activeOnly) {
      whereClause.isActive = true
    }

    const plans = await prisma.subscriptionPlan.findMany({
      where: whereClause,
      orderBy: [
        { createdAt: 'desc' }
      ]
    })

    // Parse and enhance plans with detailed data
    const enhancedPlans = plans.map(plan => {
      let planDetails: any = {}
      
      try {
        // Try to parse description as JSON (new format)
        const parsed = JSON.parse(plan.description || '{}')
        planDetails = {
          description: parsed.description || '',
          planType: parsed.planType || 'ORGANIZATION',
          entityId: parsed.entityId,
          entityName: parsed.entityName,
          deviceSelection: parsed.deviceSelection,
          selectedDevices: parsed.selectedDevices || [],
          totalDevices: parsed.totalDevices || 0,
          pricePerDevice: parsed.pricePerDevice || 0,
          dashboardPrice: parsed.dashboardPrice || 0,
          simPrice: parsed.simPrice || 0,
          offers: parsed.offers || []
        }
      } catch {
        // Fallback for old format
        planDetails = {
          description: plan.description || '',
          planType: 'ORGANIZATION',
          totalDevices: 0,
          pricePerDevice: 0,
          offers: []
        }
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

      return {
        id: plan.id,
        name: plan.name,
        description: planDetails.description,
        planType: planDetails.planType,
        duration: plan.duration,
        entityId: planDetails.entityId,
        entityName: planDetails.entityName,
        deviceSelection: planDetails.deviceSelection,
        selectedDevices: planDetails.selectedDevices,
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
    })

    // Filter by type if specified
    const filteredPlans = type 
      ? enhancedPlans.filter(p => p.planType === type)
      : enhancedPlans

    return NextResponse.json(
      {
        success: true,
        count: filteredPlans.length,
        plans: filteredPlans
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching plans:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to fetch subscription plans', plans: [] },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= POST - Create New Plan ================= */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📦 Received body:', body)

    const {
      name,
      description,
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

    // Validate required fields
    if (!name || !duration || totalPrice === undefined || totalPrice === null) {
      return NextResponse.json(
        { success: false, error: 'Name, duration, and total price are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Check if plan name already exists
    const existingPlan = await prisma.subscriptionPlan.findFirst({
      where: {
        name: {
          equals: name,
          mode: 'insensitive'
        }
      }
    })

    if (existingPlan) {
      return NextResponse.json(
        { success: false, error: 'A plan with this name already exists' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Parse offers properly
    let parsedOffers = []
    try {
      if (typeof offers === 'string') {
        parsedOffers = JSON.parse(offers)
      } else if (Array.isArray(offers)) {
        parsedOffers = offers
      }
    } catch (e) {
      console.error('Error parsing offers:', e)
      parsedOffers = []
    }

    // Parse features properly
    let parsedFeatures = []
    try {
      if (typeof features === 'string') {
        parsedFeatures = JSON.parse(features)
      } else if (Array.isArray(features)) {
        parsedFeatures = features
      }
    } catch (e) {
      console.error('Error parsing features:', e)
      parsedFeatures = []
    }

    // Create detailed description with all plan data
    const planDetails = {
      description: description || '',
      planType: planType || 'ORGANIZATION',
      entityId: entityId ? parseInt(entityId) : null,
      entityName: entityName || '',
      deviceSelection: deviceSelection || 'ALL',
      selectedDevices: Array.isArray(selectedDevices) ? selectedDevices : [],
      totalDevices: totalDevices ? parseInt(totalDevices.toString()) : 0,
      pricePerDevice: pricePerDevice ? parseFloat(pricePerDevice.toString()) : 0,
      dashboardPrice: dashboardPrice ? parseFloat(dashboardPrice.toString()) : 0,
      simPrice: simPrice ? parseFloat(simPrice.toString()) : 0,
      offers: parsedOffers
    }

    console.log('✅ Plan details:', planDetails)

    // Store all data in description field as JSON
    const enhancedDescription = JSON.stringify(planDetails)

    const plan = await prisma.subscriptionPlan.create({
      data: {
        name,
        description: enhancedDescription,
        duration: parseInt(duration.toString()),
        price: parseFloat(totalPrice.toString()),
        features: JSON.stringify(parsedFeatures),
        isActive: isActive !== undefined ? isActive : true
      }
    })

    console.log('✅ Plan created:', plan.id)

    return NextResponse.json(
      {
        success: true,
        message: 'Subscription plan created successfully',
        plan: {
          id: plan.id,
          name: plan.name,
          price: plan.price,
          duration: plan.duration,
          isActive: plan.isActive,
          ...planDetails
        }
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error: any) {
    console.error('❌ Error creating plan:', error)
    return NextResponse.json(
      { 
        success: false, 
        error: `Failed to create subscription plan: ${error.message || error}`,
        details: error.toString()
      },
      { status: 500, headers: corsHeaders }
    )
  }
}