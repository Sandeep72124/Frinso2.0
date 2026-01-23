import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= GET ALL TEMPLATES ================= */
export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      include: {
        sensors: true, // ✅ now works
      },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json(
      { templates },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error fetching templates:', error)
    return NextResponse.json(
      { message: 'Failed to fetch templates' },
      { status: 500, headers: corsHeaders }
    )
  }
}
/* ================= DELETE TEMPLATE ================= */
export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  try {
    const templateId = Number(params.id)

    const exists = await prisma.template.findUnique({
      where: { id: templateId },
    })

    if (!exists) {
      return NextResponse.json(
        { message: 'Template not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    await prisma.template.delete({
      where: { id: templateId },
    })

    return NextResponse.json(
      { message: 'Template deleted successfully' },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error deleting template:', error)
    return NextResponse.json(
      { message: 'Failed to delete template' },
      { status: 500, headers: corsHeaders }
    )
  }
}


/* ================= CREATE TEMPLATE ================= */
export async function POST(req: Request) {
  try {
    const { templateName, sensors } = await req.json()

    if (!templateName || !Array.isArray(sensors) || sensors.length === 0) {
      return NextResponse.json(
        { message: 'Template name and sensors are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // prevent duplicate template name
    const existing = await prisma.template.findFirst({
      where: { name: templateName },
    })

    if (existing) {
      return NextResponse.json(
        { message: 'Template already exists' },
        { status: 409, headers: corsHeaders }
      )
    }

    const template = await prisma.template.create({
      data: {
        name: templateName,
        sensors: {
          create: sensors.map((tagName: string) => ({
            tagName,
          })),
        },
      },
      include: {
        sensors: true,
      },
    })

    return NextResponse.json(
      { message: 'Template created successfully', template },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Error creating template:', error)
    return NextResponse.json(
      { message: 'Failed to create template' },
      { status: 500, headers: corsHeaders }
    )
  }
}
