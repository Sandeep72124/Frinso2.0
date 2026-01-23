import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET - Fetch all tags
export async function GET(request: NextRequest) {
  try {
    const tags = await prisma.tag.findMany({
      orderBy: {
        createdAt: 'desc',
      },
    });

    return NextResponse.json(tags, { status: 200 });
  } catch (error) {
    console.error('Error fetching tags:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// POST - Create a new tag
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { tagName, unit, scalingFactor, sensorAlias } = body;

    // Validation
    if (!tagName || !unit || scalingFactor === undefined || !sensorAlias) {
      return NextResponse.json(
        { message: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check if tag name already exists
    const existingTag = await prisma.tag.findFirst({
      where: {
        tagName: tagName.trim(),
      },
    });

    if (existingTag) {
      return NextResponse.json(
        { message: 'Tag name already exists' },
        { status: 409 }
      );
    }

    // Create new tag
    const newTag = await prisma.tag.create({
      data: {
        tagName: tagName.trim(),
        unit: unit.trim(),
        scalingFactor: parseFloat(scalingFactor),
        sensorAlias: sensorAlias.trim(),
      },
    });

    return NextResponse.json(newTag, { status: 201 });
  } catch (error) {
    console.error('Error creating tag:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}