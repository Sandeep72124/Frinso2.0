import { NextRequest, NextResponse } from 'next/server';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

// GET - Fetch a specific tag by ID
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tagId = parseInt(id);

    if (isNaN(tagId)) {
      return NextResponse.json(
        { message: 'Invalid tag ID' },
        { status: 400 }
      );
    }

    const tag = await prisma.tag.findUnique({
      where: { id: tagId },
    });

    if (!tag) {
      return NextResponse.json(
        { message: 'Tag not found' },
        { status: 404 }
      );
    }

    return NextResponse.json(tag, { status: 200 });
  } catch (error) {
    console.error('Error fetching tag:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// PUT - Update a tag
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tagId = parseInt(id);

    if (isNaN(tagId)) {
      return NextResponse.json(
        { message: 'Invalid tag ID' },
        { status: 400 }
      );
    }

    const body = await request.json();
    const { tagName, unit, scalingFactor, sensorAlias } = body;

    // Validation
    if (!tagName || !unit || scalingFactor === undefined || !sensorAlias) {
      return NextResponse.json(
        { message: 'All fields are required' },
        { status: 400 }
      );
    }

    // Check if tag exists
    const existingTag = await prisma.tag.findUnique({
      where: { id: tagId },
    });

    if (!existingTag) {
      return NextResponse.json(
        { message: 'Tag not found' },
        { status: 404 }
      );
    }

    // Check if new tag name conflicts with another tag
    const conflictingTag = await prisma.tag.findFirst({
      where: {
        tagName: tagName.trim(),
        NOT: { id: tagId },
      },
    });

    if (conflictingTag) {
      return NextResponse.json(
        { message: 'Tag name already exists' },
        { status: 409 }
      );
    }

    // Update tag
    const updatedTag = await prisma.tag.update({
      where: { id: tagId },
      data: {
        tagName: tagName.trim(),
        unit: unit.trim(),
        scalingFactor: parseFloat(scalingFactor),
        sensorAlias: sensorAlias.trim(),
      },
    });

    return NextResponse.json(updatedTag, { status: 200 });
  } catch (error) {
    console.error('Error updating tag:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

// DELETE - Delete a tag
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const tagId = parseInt(id);

    if (isNaN(tagId)) {
      return NextResponse.json(
        { message: 'Invalid tag ID' },
        { status: 400 }
      );
    }

    // Check if tag exists
    const existingTag = await prisma.tag.findUnique({
      where: { id: tagId },
    });

    if (!existingTag) {
      return NextResponse.json(
        { message: 'Tag not found' },
        { status: 404 }
      );
    }

    // Delete tag
    await prisma.tag.delete({
      where: { id: tagId },
    });

    return NextResponse.json(
      { 
        message: 'Tag deleted successfully',
        deletedTag: existingTag
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Error deleting tag:', error);
    return NextResponse.json(
      { 
        message: 'Internal server error',
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}