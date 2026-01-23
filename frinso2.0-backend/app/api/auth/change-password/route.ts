// app/api/auth/change-password/route.ts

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
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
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

/* ================= POST ================= */
export async function POST(request: NextRequest) {
  const origin = request.headers.get('origin')
  const corsHeaders = getCorsHeaders(origin)

  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('accessToken')?.value
    const userType = cookieStore.get('userType')?.value

    if (!token) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized' },
        { status: 401, headers: corsHeaders }
      )
    }

    // Verify token
    let decoded: any
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET!)
    } catch (error) {
      return NextResponse.json(
        { success: false, message: 'Invalid token' },
        { status: 401, headers: corsHeaders }
      )
    }

    const { current, password } = await request.json()

    if (!current || !password) {
      return NextResponse.json(
        { success: false, message: 'Current password and new password are required' },
        { status: 400, headers: corsHeaders }
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { success: false, message: 'New password must be at least 8 characters' },
        { status: 400, headers: corsHeaders }
      )
    }

    const tokenUserType = decoded.userType || userType

    // ========== If Admin user ==========
    if (tokenUserType === 'ADMIN') {
      const user = await prisma.user.findUnique({
        where: { id: decoded.userId }
      })

      if (!user) {
        return NextResponse.json(
          { success: false, message: 'User not found' },
          { status: 404, headers: corsHeaders }
        )
      }

      // Verify current password
      const isValidPassword = await bcrypt.compare(current, user.password)
      if (!isValidPassword) {
        return NextResponse.json(
          { success: false, message: 'Current password is incorrect' },
          { status: 400, headers: corsHeaders }
        )
      }

      // Update password
      const hashedPassword = await bcrypt.hash(password, 10)
      await prisma.user.update({
        where: { id: user.id },
        data: { password: hashedPassword }
      })

      return NextResponse.json(
        { success: true, message: 'Password updated successfully' },
        { headers: corsHeaders }
      )
    }

    // ========== If App user ==========
    const appUser = await prisma.appUser.findUnique({
      where: { id: parseInt(decoded.userId) }
    })

    if (!appUser) {
      return NextResponse.json(
        { success: false, message: 'User not found' },
        { status: 404, headers: corsHeaders }
      )
    }

    // Verify current password
    const isValidPassword = await bcrypt.compare(current, appUser.password)
    if (!isValidPassword) {
      return NextResponse.json(
        { success: false, message: 'Current password is incorrect' },
        { status: 400, headers: corsHeaders }
      )
    }

    // Update password
    const hashedPassword = await bcrypt.hash(password, 10)
    await prisma.appUser.update({
      where: { id: appUser.id },
      data: { password: hashedPassword }
    })

    return NextResponse.json(
      { success: true, message: 'Password updated successfully' },
      { headers: corsHeaders }
    )

  } catch (error) {
    console.error('Change password error:', error)
    return NextResponse.json(
      { success: false, message: 'Internal server error' },
      { status: 500, headers: corsHeaders }
    )
  }
}