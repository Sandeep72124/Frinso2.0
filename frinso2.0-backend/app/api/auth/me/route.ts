// app/api/auth/me/route.ts

import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import jwt from 'jsonwebtoken'
import { cookies } from 'next/headers'

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
]

function getCorsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  }

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Credentials'] = 'true'
  }

  return headers
}

/* ================= OPTIONS ================= */
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin')
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeaders(origin),
  })
}

/* ================= GET ================= */
export async function GET(request: NextRequest) {
  const origin = request.headers.get('origin')
  const corsHeaders = getCorsHeaders(origin)

  try {
    const cookieStore = await cookies()
    
    // Get token from cookie
    const token = cookieStore.get('accessToken')?.value
    const userType = cookieStore.get('userType')?.value
    const userIdCookie = cookieStore.get('userId')?.value

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Not authenticated' },
        { status: 401, headers: corsHeaders }
      )
    }

    // Verify JWT
    let decoded: any
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET!)
    } catch (jwtError) {
      return NextResponse.json(
        { success: false, message: 'Invalid or expired token' },
        { status: 401, headers: corsHeaders }
      )
    }

    const userId = decoded.userId || userIdCookie
    const tokenUserType = decoded.userType || userType

    // ========== If Admin user (from User table) ==========
    if (tokenUserType === 'ADMIN') {
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
        }
      })

      if (!user || !user.isActive) {
        return NextResponse.json(
          { success: false, message: 'User not found or inactive' },
          { status: 404, headers: corsHeaders }
        )
      }

      return NextResponse.json({
        success: true,
        user: {
          id: user.id,
          name: 'Admin',
          email: user.email,
          role: user.role, // SUPER_ADMIN or ADMIN
          userType: 'ADMIN',
          isActive: user.isActive,
          createdAt: user.createdAt,
        }
      }, { headers: corsHeaders })
    }

    // ========== If App user (from AppUser table) ==========
    // This handles: SUPER_ADMIN, SUB_ADMIN, ORGANIZATION, VENDOR, END_USER
    const appUser = await prisma.appUser.findUnique({
      where: { id: parseInt(userId) },
      select: {
        id: true,
        name: true,
        email: true,
        contactNumber: true,
        role: true,
        isActive: true,
        organizationId: true,
        vendorId: true,
        templateId: true,
        phone: true,
        address: true,
        city: true,
        state: true,
        country: true,
        department: true,
        designation: true,
        profileImage: true,
        lastLogin: true,
        createdAt: true,
        allowedRoles: true,
        organization: {
          select: {
            id: true,
            name: true,
            email: true,
            domainName: true,
            appLogo: true
          }
        },
        vendor: {
          select: {
            id: true,
            name: true,
            email: true,
            contactNumber: true,
            organizationId: true
          }
        },
        template: {
          select: {
            id: true,
            name: true
          }
        }
      }
    })

    if (!appUser) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    if (!appUser.isActive) {
      return NextResponse.json(
        { success: false, message: 'User account is deactivated' },
        { status: 403, headers: corsHeaders }
      )
    }

    return NextResponse.json({
      success: true,
      user: {
        ...appUser,
        userType: 'APP_USER'
      }
    }, { headers: corsHeaders })

  } catch (error) {
    console.error('Auth me error:', error)
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    )
  }
}