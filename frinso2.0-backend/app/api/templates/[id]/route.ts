import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,PUT,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers })
}

/* ================= GET SINGLE TEMPLATE ================= */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const templateId = Number(id)

    if (isNaN(templateId)) {
      return NextResponse.json(
        { message: 'Invalid template id' },
        { status: 400, headers }
      )
    }

    // Fetch template with sensors
    const template = await prisma.template.findUnique({
      where: { id: templateId },
      include: {
        sensors: true
      }
    })

    if (!template) {
      return NextResponse.json(
        { message: 'Template not found' },
        { status: 404, headers }
      )
    }

    // Fetch tag details for each sensor
    const sensorsWithTags = await Promise.all(
      template.sensors.map(async (sensor) => {
        const tag = await prisma.tag.findUnique({
          where: { tagName: sensor.tagName }
        })
        return {
          ...sensor,
          tag
        }
      })
    )

    return NextResponse.json(
      {
        ...template,
        sensors: sensorsWithTags
      },
      { headers }
    )
  } catch (error) {
    console.error('GET error:', error)
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500, headers }
    )
  }
}

/* ================= UPDATE TEMPLATE ================= */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const templateId = Number(id)

    if (isNaN(templateId)) {
      return NextResponse.json(
        { message: 'Invalid template id' },
        { status: 400, headers }
      )
    }

    const { templateName, sensors } = await req.json()

    if (!templateName || !Array.isArray(sensors)) {
      return NextResponse.json(
        { message: 'Invalid payload' },
        { status: 400, headers }
      )
    }

    const existingTemplate = await prisma.template.findUnique({
      where: { id: templateId },
      include: { sensors: true },
    })

    if (!existingTemplate) {
      return NextResponse.json(
        { message: 'Template not found' },
        { status: 404, headers }
      )
    }

    const existingTags = existingTemplate.sensors.map(s => s.tagName)

    const toAdd = sensors.filter(
      (t: string) => !existingTags.includes(t)
    )

    const toRemove = existingTags.filter(
      t => !sensors.includes(t)
    )

    const updatedTemplate = await prisma.template.update({
      where: { id: templateId },
      data: {
        name: templateName,
        sensors: {
          deleteMany: { tagName: { in: toRemove } },
          create: toAdd.map(tagName => ({ tagName })),
        },
      },
      include: { sensors: true },
    })

    return NextResponse.json(
      { message: 'Template updated successfully', template: updatedTemplate },
      { headers }
    )
  } catch (error) {
    console.error('PUT error:', error)
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500, headers }
    )
  }
}

/* ================= DELETE TEMPLATE ================= */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const templateId = Number(id)

    if (isNaN(templateId)) {
      return NextResponse.json(
        { message: 'Invalid template id' },
        { status: 400, headers }
      )
    }

    // safety: template in use?
    const inUse = await prisma.deviceProvision.findFirst({
      where: { templateId },
    })

    if (inUse) {
      return NextResponse.json(
        { message: 'Template is in use and cannot be deleted' },
        { status: 409, headers }
      )
    }

    await prisma.template.delete({
      where: { id: templateId },
    })

    return NextResponse.json(
      { message: 'Template deleted successfully' },
      { headers }
    )
  } catch (error) {
    console.error('DELETE error:', error)
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500, headers }
    )
  }
}