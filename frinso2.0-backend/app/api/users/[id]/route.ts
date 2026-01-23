import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'PUT,DELETE,PATCH,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return new NextResponse(null, { headers: corsHeaders })
}

/* ================= VALIDATION FUNCTIONS ================= */
function validateEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

function validateContactNumber(contact: string): boolean {
  const contactRegex = /^[0-9]{10,}$/
  return contactRegex.test(contact)
}

/* ================= PATCH (for toggle status) ================= */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await req.json()

    // Validate ID
    const userId = Number(id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Check if user exists
    const userExists = await prisma.appUser.findUnique({
      where: { id: userId },
    })

    if (!userExists) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Update only isActive field
    const isActive =
      body.isActive === true || body.isActive === false ? body.isActive : userExists.isActive

    const user = await prisma.appUser.update({
      where: { id: userId },
      data: {
        isActive: isActive,
      },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: isActive
          ? 'User activated. Login access granted.'
          : 'User deactivated. Login access denied.',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          contactNumber: user.contactNumber,
          role: user.role,
          isActive: user.isActive,
          organizationId: user.organizationId,
          organizationName: user.organization?.name || null,
          vendorId: user.vendorId,
          vendorName: user.vendor?.name || null,
        },
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('PATCH user error:', err)
    return NextResponse.json(
      { error: 'Failed to update user status' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= PUT (UPDATE USER) ================= */
export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params
    const body = await req.json()

    // Validate ID
    const userId = Number(id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Check if user exists
    const userExists = await prisma.appUser.findUnique({
      where: { id: userId },
    })

    if (!userExists) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    /* ================= VALIDATION ================= */

    // Required fields
    if (!body.name || !body.email || !body.role || !body.contactNumber) {
      return NextResponse.json(
        { error: 'Missing required fields (name, email, role, contactNumber)' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Name validation
    if (typeof body.name !== 'string' || body.name.trim().length < 2) {
      return NextResponse.json(
        { error: 'Name must be at least 2 characters' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Email validation
    if (!validateEmail(body.email.trim().toLowerCase())) {
      return NextResponse.json(
        { error: 'Invalid email format' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Check email uniqueness (only if email changed)
    if (body.email.trim().toLowerCase() !== userExists.email) {
      const existingEmail = await prisma.appUser.findUnique({
        where: { email: body.email.trim().toLowerCase() },
      })

      if (existingEmail) {
        return NextResponse.json(
          { error: 'Email already exists in the system' },
          { status: 409, headers: corsHeaders }
        )
      }
    }

    // Contact validation
    if (!validateContactNumber(body.contactNumber.trim())) {
      return NextResponse.json(
        { error: 'Contact number must be numeric and at least 10 digits' },
        { status: 400, headers: corsHeaders }
      )
    }

    /* ================= RELATIONSHIP VALIDATION ================= */

    // Validate organization exists (if provided)
    if (body.organizationId) {
      const orgExists = await prisma.organization.findUnique({
        where: { id: Number(body.organizationId) },
      })

      if (!orgExists) {
        return NextResponse.json(
          { error: 'Organization not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      // Validate vendor exists (if both organization and vendor provided)
      if (body.vendorId) {
        const vendorExists = await prisma.vendor.findUnique({
          where: { id: Number(body.vendorId) },
        })

        if (!vendorExists) {
          return NextResponse.json(
            { error: 'Vendor not found' },
            { status: 404, headers: corsHeaders }
          )
        }

        // Verify vendor belongs to the selected organization
        if (vendorExists.organizationId !== Number(body.organizationId)) {
          return NextResponse.json(
            { error: 'Vendor does not belong to the selected organization' },
            { status: 400, headers: corsHeaders }
          )
        }
      }
    }

    /* ================= UPDATE USER ================= */

    const user = await prisma.appUser.update({
      where: { id: userId },
      data: {
        name: body.name.trim(),
        email: body.email.trim().toLowerCase(),
        contactNumber: body.contactNumber.trim(),
        role: body.role,
        organizationId: body.organizationId ? Number(body.organizationId) : null,
        vendorId: body.vendorId ? Number(body.vendorId) : null,
        allowedRoles: Array.isArray(body.allowedToCreateRoles) ? body.allowedToCreateRoles : [],
        isActive: body.isActive !== undefined ? body.isActive : true,
      },
      include: {
        organization: { select: { name: true } },
        vendor: { select: { name: true } },
      },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'User updated successfully',
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          contactNumber: user.contactNumber,
          role: user.role,
          isActive: user.isActive,
          organizationId: user.organizationId,
          organizationName: user.organization?.name || null,
          vendorId: user.vendorId,
          vendorName: user.vendor?.name || null,
        },
      },
      { headers: corsHeaders }
    )
  } catch (err: any) {
    console.error('PUT user error:', err)

    // Handle specific Prisma errors
    if (err.code === 'P2002') {
      return NextResponse.json(
        { error: 'Email already exists in the system' },
        { status: 409, headers: corsHeaders }
      )
    }

    return NextResponse.json(
      { error: err.message || 'Failed to update user' },
      { status: 500, headers: corsHeaders }
    )
  }
}

/* ================= DELETE (DELETE USER) ================= */
export async function DELETE(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params

    // Validate ID
    const userId = Number(id)
    if (isNaN(userId)) {
      return NextResponse.json(
        { error: 'Invalid user ID' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Check if user exists
    const userExists = await prisma.appUser.findUnique({
      where: { id: userId },
    })

    if (!userExists) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Delete user
    await prisma.appUser.delete({
      where: { id: userId },
    })

    return NextResponse.json(
      {
        success: true,
        message: 'User deleted successfully',
      },
      { headers: corsHeaders }
    )
  } catch (err) {
    console.error('DELETE user error:', err)
    return NextResponse.json(
      { error: 'Failed to delete user' },
      { status: 500, headers: corsHeaders }
    )
  }
}