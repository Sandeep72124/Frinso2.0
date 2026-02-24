// ==================== app/api/users/available/route.ts ====================
// GET all users available for role assignment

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

function isAdmin(role: string): boolean {
  return ['SUPER_ADMIN', 'SUB_ADMIN'].includes(role)
}

// ==================== GET - Fetch all users with their current role assignment ====================
export async function GET(request: NextRequest) {
  try {
    // Auth optional for development
    // const user = await getAuthUser()
    // if (!user) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }
    // if (!isAdmin(user.role)) {
    //   return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 })
    // }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const excludeRoleId = searchParams.get('excludeRoleId')

    const where: any = { isActive: true }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ]
    }

    // Optionally exclude users already assigned to a specific role
    if (excludeRoleId) {
      where.NOT = { customRoleId: parseInt(excludeRoleId) }
    }

    const users = await prisma.appUser.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        contactNumber: true,
        role: true,
        isActive: true,
        organizationId: true,
        organization: { select: { name: true } },
        vendorId: true,
        vendor: { select: { name: true } },
        customRoleId: true,
        customRole: {
          select: {
            id: true,
            name: true,
            displayName: true,
          },
        },
      },
      orderBy: { name: 'asc' },
    })

    return NextResponse.json({
      success: true,
      users: users.map(u => ({
        id: u.id,
        name: u.name,
        email: u.email,
        contactNumber: u.contactNumber,
        baseRole: u.role,
        isActive: u.isActive,
        organizationId: u.organizationId,
        organizationName: u.organization?.name || null,
        vendorId: u.vendorId,
        vendorName: u.vendor?.name || null,
        customRoleId: u.customRoleId,
        customRoleName: u.customRole?.displayName || null,
      })),
    })
  } catch (error) {
    console.error('Error fetching users:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch users' }, { status: 500 })
  }
}