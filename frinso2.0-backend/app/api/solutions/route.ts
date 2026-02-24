// 📁 app/api/solutions/route.ts

import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
};

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders });
}

// GET - Fetch all solutions with parameters
export async function GET(request: NextRequest) {
  try {
    const solutions = await prisma.solution.findMany({
      include: {
        parameters: {
          orderBy: {
            id: 'asc',
          },
        },
      },
      orderBy: {
        name: 'asc',
      },
    });

    return NextResponse.json(solutions, { status: 200, headers: corsHeaders });
  } catch (error) {
    console.error('Error fetching solutions:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500, headers: corsHeaders }
    );
  }
}

// POST - Create a new solution with parameters
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { key, name, parameters } = body;

    // Validation
    if (!key || !name) {
      return NextResponse.json(
        { message: 'Solution key and name are required' },
        { status: 400, headers: corsHeaders }
      );
    }

    // Check if solution key already exists
    const existingSolution = await prisma.solution.findUnique({
      where: { key: key.trim().toLowerCase() },
    });

    if (existingSolution) {
      return NextResponse.json(
        { message: 'Solution key already exists' },
        { status: 409, headers: corsHeaders }
      );
    }

    // Create solution with parameters (if provided)
    const newSolution = await prisma.solution.create({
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
        message: 'Solution created successfully',
        solution: newSolution 
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error('Error creating solution:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500, headers: corsHeaders }
    );
  }
}