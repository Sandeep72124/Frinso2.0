import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

/* ================= CORS ================= */
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
}

export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders })
}

/* ================= GET SESSION - SIMPLE VERSION ================= */
export async function GET(request: Request) {
  try {
    // Get userId from query parameter
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get('userId')

    if (!userId) {
      return NextResponse.json(
        { error: 'userId required in query parameter' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Fetch user from database
    const user = await prisma.appUser.findUnique({
      where: { id: Number(userId) },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        organizationId: true,
        vendorId: true,
        contactNumber: true,
        isActive: true,
        department: true,
        designation: true,
        profileImage: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        country: true,
        zipCode: true,
        createdAt: true,
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'User not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Return user data
    return NextResponse.json(
      {
        success: true,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          organizationId: user.organizationId,
          vendorId: user.vendorId,
          contactNumber: user.contactNumber,
          department: user.department,
          designation: user.designation,
          profileImage: user.profileImage,
          phone: user.phone,
          address: user.address,
          city: user.city,
          state: user.state,
          country: user.country,
          zipCode: user.zipCode,
          createdAt: user.createdAt.toISOString(),
        },
      },
      { headers: corsHeaders }
    )
  } catch (error) {
    console.error('Session API error:', error)
    return NextResponse.json(
      { error: 'Failed to fetch session' },
      { status: 500, headers: corsHeaders }
    )
  }
}