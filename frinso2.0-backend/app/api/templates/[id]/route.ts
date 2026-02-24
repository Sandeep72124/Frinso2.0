// 📁 app/api/templates/[id]/route.ts

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

export async function OPTIONS() {
  return new NextResponse(null, { headers });
}

/* ================= GET SINGLE TEMPLATE ================= */
export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const templateId = Number(id);

    if (isNaN(templateId)) {
      return NextResponse.json(
        { message: 'Invalid template id' },
        { status: 400, headers }
      );
    }

    // Fetch template with solution and parameters
    const template = await prisma.template.findUnique({
      where: { id: templateId },
      include: {
        solution: {
          include: {
            parameters: true, // ✅ Parameters come from Solution
          },
        },
      },
    });

    if (!template) {
      return NextResponse.json(
        { message: 'Template not found' },
        { status: 404, headers }
      );
    }

    // Return formatted response
    return NextResponse.json(
      {
        id: template.id,
        name: template.name,
        templateName: template.name,
        solutionId: template.solutionId,
        solutionKey: template.solution?.key || '',
        solutionName: template.solution?.name || '',
        solution: template.solution,
      },
      { headers }
    );
  } catch (error) {
    console.error('GET template error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500, headers }
    );
  }
}

/* ================= UPDATE TEMPLATE ================= */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const templateId = Number(id);

    if (isNaN(templateId)) {
      return NextResponse.json(
        { message: 'Invalid template id' },
        { status: 400, headers }
      );
    }

    const body = await req.json();
    const { templateName, solutionKey } = body;

    // Validation
    if (!templateName && !solutionKey) {
      return NextResponse.json(
        { message: 'Nothing to update. Provide templateName or solutionKey.' },
        { status: 400, headers }
      );
    }

    // Check if template exists
    const existingTemplate = await prisma.template.findUnique({
      where: { id: templateId },
    });

    if (!existingTemplate) {
      return NextResponse.json(
        { message: 'Template not found' },
        { status: 404, headers }
      );
    }

    // Check for name conflict if updating name
    if (templateName) {
      const conflicting = await prisma.template.findFirst({
        where: {
          name: templateName.trim(),
          NOT: { id: templateId },
        },
      });

      if (conflicting) {
        return NextResponse.json(
          { message: 'Template name already exists' },
          { status: 409, headers }
        );
      }
    }

    // Get solutionId if solutionKey is provided
    let solutionId: number | undefined;
    if (solutionKey) {
      const solution = await prisma.solution.findUnique({
        where: { key: solutionKey.trim().toLowerCase() },
      });

      if (!solution) {
        return NextResponse.json(
          { message: 'Invalid solution key' },
          { status: 400, headers }
        );
      }

      solutionId = solution.id;
    }

    // Update template
    const updatedTemplate = await prisma.template.update({
      where: { id: templateId },
      data: {
        name: templateName?.trim() ?? existingTemplate.name,
        solutionId: solutionId ?? existingTemplate.solutionId,
      },
      include: {
        solution: {
          include: {
            parameters: true,
          },
        },
      },
    });

    return NextResponse.json(
      {
        message: 'Template updated successfully',
        template: {
          id: updatedTemplate.id,
          name: updatedTemplate.name,
          templateName: updatedTemplate.name,
          solutionId: updatedTemplate.solutionId,
          solutionKey: updatedTemplate.solution?.key,
          solutionName: updatedTemplate.solution?.name,
          solution: updatedTemplate.solution,
        },
      },
      { headers }
    );
  } catch (error) {
    console.error('PUT template error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500, headers }
    );
  }
}

/* ================= DELETE TEMPLATE ================= */
export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    const templateId = Number(id);

    if (isNaN(templateId)) {
      return NextResponse.json(
        { message: 'Invalid template id' },
        { status: 400, headers }
      );
    }

    // Check if template exists
    const existingTemplate = await prisma.template.findUnique({
      where: { id: templateId },
    });

    if (!existingTemplate) {
      return NextResponse.json(
        { message: 'Template not found' },
        { status: 404, headers }
      );
    }

    // 🔒 Safety: Check if template is in use by any device
    const inUse = await prisma.deviceProvision.findFirst({
      where: { templateId },
    });

    if (inUse) {
      return NextResponse.json(
        { message: 'Template is in use and cannot be deleted' },
        { status: 409, headers }
      );
    }

    // Delete template
    await prisma.template.delete({
      where: { id: templateId },
    });

    return NextResponse.json(
      { message: 'Template deleted successfully' },
      { headers }
    );
  } catch (error) {
    console.error('DELETE template error:', error);
    return NextResponse.json(
      { message: 'Internal Server Error' },
      { status: 500, headers }
    );
  }
}