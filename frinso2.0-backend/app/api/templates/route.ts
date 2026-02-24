// 📁 app/api/templates/route.ts

import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders });
}

/* ================= GET ALL TEMPLATES ================= */
export async function GET() {
  try {
    const templates = await prisma.template.findMany({
      include: {
        solution: {
          include: {
            parameters: true, // ✅ Parameters from Solution
          },
        },
      },
      orderBy: { name: 'asc' },
    });

    // Map response to include solutionKey and solutionName
    const mappedTemplates = templates.map((t) => ({
      id: t.id,
      templateName: t.name,
      name: t.name,
      solutionId: t.solutionId,
      solutionKey: t.solution?.key || '',
      solutionName: t.solution?.name || '',
      solution: t.solution,
      createdAt: (t as any).createdAt,
    }));

    return NextResponse.json(
      { templates: mappedTemplates },
      { headers: corsHeaders }
    );
  } catch (error) {
    console.error('Error fetching templates:', error);
    return NextResponse.json(
      { message: 'Failed to fetch templates' },
      { status: 500, headers: corsHeaders }
    );
  }
}

/* ================= CREATE TEMPLATE ================= */
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { templateName, solutionKey } = body;

    // ✅ Validation - both required
    if (!templateName || !solutionKey) {
      return NextResponse.json(
        { message: 'templateName and solutionKey are required' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Prevent duplicate template name
    const existing = await prisma.template.findFirst({
      where: { name: templateName.trim() },
    });

    if (existing) {
      return NextResponse.json(
        { message: 'Template already exists' },
        { status: 409, headers: corsHeaders }
      );
    }

    // 🔍 Fetch solution by key
    const solution = await prisma.solution.findUnique({
      where: { key: solutionKey.trim().toLowerCase() },
      include: { parameters: true },
    });

    if (!solution) {
      return NextResponse.json(
        { message: 'Invalid solution key. Solution not found.' },
        { status: 400, headers: corsHeaders }
      );
    }

    // ✅ Create template with solutionId (NO sensors)
    const template = await prisma.template.create({
      data: {
        name: templateName.trim(),
        solutionId: solution.id,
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
        message: 'Template created successfully',
        template: {
          id: template.id,
          templateName: template.name,
          name: template.name,
          solutionId: template.solutionId,
          solutionKey: template.solution?.key,
          solutionName: template.solution?.name,
          solution: template.solution,
        },
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Error creating template:', error);
    return NextResponse.json(
      { message: 'Failed to create template' },
      { status: 500, headers: corsHeaders }
    );
  }
}