// ==================== app/api/modules/route.ts ====================
// GET all modules

import { NextRequest, NextResponse } from 'next/server'
import { PrismaClient } from '@prisma/client'
import { cookies } from 'next/headers'
import jwt from 'jsonwebtoken'

const prisma = new PrismaClient()

// ==================== AUTH HELPER ====================
async function getAuthUser() {
  try {
    const cookieStore = await cookies()
    const token = cookieStore.get('token')?.value

    if (!token) return null

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'your-secret-key'
    ) as { id: number; email: string; role: string }

    const user = await prisma.appUser.findUnique({
      where: { id: decoded.id },
      select: { id: true, email: true, role: true, name: true },
    })

    return user
  } catch (error) {
    console.error('Auth error:', error)
    return null
  }
}

// ==================== GET - Fetch all modules ====================
export async function GET(request: NextRequest) {
  try {
    // Auth check - optional for development
    // const user = await getAuthUser()
    // if (!user) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }

    const modules = await prisma.module.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      select: {
        id: true,
        key: true,
        name: true,
        description: true,
        icon: true,
        href: true,
        sortOrder: true,
      },
    })

    return NextResponse.json({ success: true, modules })
  } catch (error) {
    console.error('Error fetching modules:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch modules' }, { status: 500 })
  }
}