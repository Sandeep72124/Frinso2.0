// 📁 app/api/solutions/[id]/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, PUT, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders });
}

// GET - Fetch a specific solution by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const solutionId = parseInt(id);

    if (isNaN(solutionId)) {
      return NextResponse.json(
        { message: 'Invalid solution ID' },
        { status: 400, headers: corsHeaders }
      );
    }

    const solution = await prisma.solution.findUnique({
      where: { id: solutionId },
      include: {
        parameters: {
          orderBy: { id: 'asc' },
        },
        templates: {
          select: {
            id: true,
            name: true,
          },
        },
      },
    });

    if (!solution) {
      return NextResponse.json(
        { message: 'Solution not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    return NextResponse.json(solution, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error('Error fetching solution:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

// PUT - Update a solution and its parameters
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const solutionId = parseInt(id);

    if (isNaN(solutionId)) {
      return NextResponse.json(
        { message: 'Invalid solution ID' },
        { status: 400, headers: corsHeaders }
      );
    }

    const body = await request.json();
    const { key, name, parameters } = body;

    // Validation
    if (!key || !name) {
      return NextResponse.json(
        { message: 'Solution key and name are required' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Check if solution exists
    const existingSolution = await prisma.solution.findUnique({
      where: { id: solutionId },
      include: { parameters: true },
    });

    if (!existingSolution) {
      return NextResponse.json(
        { message: 'Solution not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    // Check if new key conflicts with another solution
    const conflictingSolution = await prisma.solution.findFirst({
      where: {
        key: key.trim().toLowerCase(),
        NOT: { id: solutionId },
      },
    });

    if (conflictingSolution) {
      return NextResponse.json(
        { message: 'Solution key already exists' },
        { status: 409, headers: corsHeaders }
      );
    }

    // Update solution with parameters
    // First, delete existing parameters and recreate
    await prisma.solutionParameter.deleteMany({
      where: { solutionId: solutionId },
    });

    const updatedSolution = await prisma.solution.update({
      where: { id: solutionId },
      data: {
        key: key.trim().toLowerCase(),
        name: name.trim(),
        parameters: parameters && Array.isArray(parameters) && parameters.length > 0
          ? {
              create: parameters.map((param: any) => ({
                name: param.name?.trim() || '',
                unit: param.unit?.trim() || '',
                dataType: param.dataType?.trim() || 'number',
                rawSource: param.rawSource?.trim() || '',
                scaling: parseFloat(param.scaling) || 1,
              })),
            }
          : undefined,
      },
      include: {
        parameters: true,
      },
    });

    return NextResponse.json(
      { 
        message: 'Solution updated successfully',
        solution: updatedSolution 
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Error updating solution:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

// DELETE - Delete a solution (only if not used by any template)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const solutionId = parseInt(id);

    if (isNaN(solutionId)) {
      return NextResponse.json(
        { message: 'Invalid solution ID' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Check if solution exists
    const existingSolution = await prisma.solution.findUnique({
      where: { id: solutionId },
      include: {
        templates: true,
        parameters: true,
      },
    });

    if (!existingSolution) {
      return NextResponse.json(
        { message: 'Solution not found' },
        { status: 404, headers: corsHeaders }
      );
    }

    // Check if solution is used by any template
    if (existingSolution.templates.length > 0) {
      return NextResponse.json(
        { 
          message: 'Solution is in use by templates and cannot be deleted',
          templatesCount: existingSolution.templates.length,
          templates: existingSolution.templates.map(t => t.name),
        },
        { status: 409, headers: corsHeaders }
      );
    }

    // Delete parameters first (cascade should handle this, but being explicit)
    await prisma.solutionParameter.deleteMany({
      where: { solutionId: solutionId },
    });

    // Delete solution
    await prisma.solution.delete({
      where: { id: solutionId },
    });

    return NextResponse.json(
      { 
        message: 'Solution deleted successfully',
        deletedSolution: {
          id: existingSolution.id,
          key: existingSolution.key,
          name: existingSolution.name,
        }
      },
      { status: 200, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Error deleting solution:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500, headers: corsHeaders }
    );
  }
}