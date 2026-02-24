// app/api/auth/login/route.ts

import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import { prisma } from '@/lib/prisma'
import { cookies } from 'next/headers'

const ALLOWED_ORIGINS = [
  'http://localhost:3000',
  'http://localhost:3001',
  'http://127.0.0.1:3000',
  'http://127.0.0.1:3001',
]

function getCorsHeaders(origin: string | null) {
  const headers: Record<string, string> = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Requested-With',
  }

  if (origin && ALLOWED_ORIGINS.includes(origin)) {
    headers['Access-Control-Allow-Origin'] = origin
    headers['Access-Control-Allow-Credentials'] = 'true'
  }

  return headers
}

/* ================= OPTIONS (Preflight) ================= */
export async function OPTIONS(request: NextRequest) {
  const origin = request.headers.get('origin')
  
  return new NextResponse(null, {
    status: 200,
    headers: getCorsHeaders(origin),
  })
}

/* ================= POST (Login) ================= */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  const corsHeaders = getCorsHeaders(origin)

  try {
    const body = await request.json()
    const { email, password } = body

    if (!email || !password) {
      return NextResponse.json(
        { success: false, message: 'Email and password are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    // ========== STEP 1: Check in User table (Super Admin / Admin from User model) ==========
    const adminUsers = await prisma.user.findMany({
      where: { email, isActive: true },
    })

    for (const user of adminUsers) {
      const match = await bcrypt.compare(password, user.password)
 console.log('Password match result:', match);
      if (match) {
        const token = jwt.sign(
          { 
            userId: user.id, 
            role: user.role, 
            userType: 'ADMIN' 
          },
          process.env.JWT_SECRET!,
          { expiresIn: '8h' }
        )

        // Set cookies
        const cookieStore = await cookies()
        
        cookieStore.set('accessToken', token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 8 * 60 * 60, // 8 hours
        })

        cookieStore.set('userId', user.id.toString(), {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 8 * 60 * 60,
        })

        cookieStore.set('userType', 'ADMIN', {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 8 * 60 * 60,
        })

        console.log(`[LOGIN] Admin user logged in: ${email}, role: ${user.role}`)

        return NextResponse.json(
          { 
            success: true,
            role: user.role,
            userType: 'ADMIN',
            message: 'Login successful'
          },
          { headers: corsHeaders }
        )
      }
    }

    // ========== STEP 2: Check in AppUser table (Organization, Vendor, EndUser, etc.) ==========
    const appUsers = await prisma.appUser.findMany({
      where: { email, isActive: true },
      include: {
        organization: {
          select: { id: true, name: true, email: true }
        },
        vendor: {
          select: { id: true, name: true, email: true, organizationId: true }
        },
        template: {
          select: { id: true, name: true }
        }
      }
    })

    for (const user of appUsers) {
      const match = await bcrypt.compare(password, user.password)

      if (match) {
        const token = jwt.sign(
          { 
            userId: user.id, 
            role: user.role, 
            userType: 'APP_USER',
            organizationId: user.organizationId,
            vendorId: user.vendorId
          },
          process.env.JWT_SECRET!,
          { expiresIn: '8h' }
        )

        // Set cookies
        const cookieStore = await cookies()
        
        cookieStore.set('accessToken', token, {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 8 * 60 * 60,
        })

        cookieStore.set('userId', user.id.toString(), {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 8 * 60 * 60,
        })

        cookieStore.set('userType', 'APP_USER', {
          httpOnly: true,
          sameSite: 'lax',
          secure: process.env.NODE_ENV === 'production',
          path: '/',
          maxAge: 8 * 60 * 60,
        })

        // Update last login time
        await prisma.appUser.update({
          where: { id: user.id },
          data: { lastLogin: new Date() }
        })

        console.log(`[LOGIN] AppUser logged in: ${email}, role: ${user.role}, orgId: ${user.organizationId}, vendorId: ${user.vendorId}`)

        return NextResponse.json(
          { 
            success: true,
            role: user.role,
            userType: 'APP_USER',
            userId: user.id,
            name: user.name,
            email: user.email,
            organizationId: user.organizationId,
            vendorId: user.vendorId,
            organizationName: user.organization?.name || null,
            vendorName: user.vendor?.name || null,
            message: 'Login successful'
          },
          { headers: corsHeaders }
        )
      }
    }

    // ========== No match found ==========
    console.log(`[LOGIN] Failed login attempt for: ${email}`)
    
    return NextResponse.json(
      { success: false, message: 'Invalid email or password' },
      { status: 401, headers: corsHeaders }
    )

  } catch (error) {
    console.error('Login error:', error)
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    )
  }
}