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

/**
 * GET /api/template-dashboards
 * Get all registered template dashboards
 */
export async function GET(req: NextRequest) {
  try {
    // Check if filtering by templateId
    const { searchParams } = new URL(req.url)
    const templateId = searchParams.get('templateId')

    if (templateId) {
      const dashboard = await prisma.templateDashboard.findFirst({
        where: { templateId: Number(templateId) },
      })

      if (!dashboard) {
        return NextResponse.json(
          { error: 'Dashboard not found for this template' },
          { status: 404, headers: corsHeaders }
        )
      }

      return NextResponse.json(
        { success: true, dashboard },
        { headers: corsHeaders }
      )
    }

    // Get all dashboards
    const dashboards = await prisma.templateDashboard.findMany({
      orderBy: { createdAt: 'desc' },
    })

    return NextResponse.json(
      { success: true, dashboards },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ GET template dashboards error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch template dashboards' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/**
 * POST /api/template-dashboards
 * Register a new template dashboard (admin only)
 * 
 * Body:
 * {
 *   templateId: number,
 *   dashboardUrl: string,
 *   username: string,
 *   password: string,
 *   description?: string
 * }
 */
export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const { templateId, dashboardUrl, username, password, description } = body

    // Validation
    if (!templateId || !dashboardUrl || !username || !password) {
      return NextResponse.json(
        {
          error: 'Missing required fields: templateId, dashboardUrl, username, password',
        },
        { status: 400, headers: corsHeaders }
      )
    }

    // Verify template exists
    const template = await prisma.template.findUnique({
      where: { id: Number(templateId) },
    })

    if (!template) {
      return NextResponse.json(
        { error: 'Template not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Check if dashboard already exists for this template
    const existing = await prisma.templateDashboard.findFirst({
      where: { templateId: Number(templateId) },
    })

    if (existing) {
      return NextResponse.json(
        { error: 'Dashboard already registered for this template' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Create new dashboard registration
    const dashboard = await prisma.templateDashboard.create({
      data: {
        templateId: Number(templateId),
        dashboardUrl: dashboardUrl.trim(),
        username: username.trim(),
        password: password, // In production, encrypt this!
        description: description || null,
      },
    })

    console.log(`✅ Template dashboard registered for template ${templateId}`)

    return NextResponse.json(
      {
        success: true,
        message: 'Template dashboard registered successfully',
        dashboard,
      },
      { status: 201, headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ POST template dashboard error:', error)
    return NextResponse.json(
      { error: 'Failed to register template dashboard' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/**
 * PUT /api/template-dashboards/[templateId]
 * Update a template dashboard
 */
export async function PUT(
  req: NextRequest,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params
    const body = await req.json()
    const { dashboardUrl, username, password, description } = body

    // Find existing dashboard
    const existing = await prisma.templateDashboard.findFirst({
      where: { templateId: Number(templateId) },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Dashboard not found for this template' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Update dashboard
    const updated = await prisma.templateDashboard.update({
      where: { id: existing.id },
      data: {
        ...(dashboardUrl && { dashboardUrl: dashboardUrl.trim() }),
        ...(username && { username: username.trim() }),
        ...(password && { password }),
        ...(description !== undefined && { description }),
        updatedAt: new Date(),
      },
    })

    console.log(`✅ Template dashboard updated for template ${templateId}`)

    return NextResponse.json(
      {
        success: true,
        message: 'Template dashboard updated successfully',
        dashboard: updated,
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ PUT template dashboard error:', error)
    return NextResponse.json(
      { error: 'Failed to update template dashboard' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/**
 * DELETE /api/template-dashboards/[templateId]
 * Remove a template dashboard registration
 */
export async function DELETE(
  req: NextRequest,
  context: { params: Promise<{ templateId: string }> }
) {
  try {
    const { templateId } = await context.params

    const existing = await prisma.templateDashboard.findFirst({
      where: { templateId: Number(templateId) },
    })

    if (!existing) {
      return NextResponse.json(
        { error: 'Dashboard not found for this template' },
        { status: 404, headers: corsHeaders }
      )
    }

    await prisma.templateDashboard.delete({
      where: { id: existing.id },
    })

    console.log(`✅ Template dashboard deleted for template ${templateId}`)

    return NextResponse.json(
      {
        success: true,
        message: 'Template dashboard deleted successfully',
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('❌ DELETE template dashboard error:', error)
    return NextResponse.json(
      { error: 'Failed to delete template dashboard' },
      { status: 500, headers: corsHeaders }
    )
  }
}