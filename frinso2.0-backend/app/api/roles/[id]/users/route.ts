// ==================== app/api/roles/[id]/users/route.ts ====================
// GET users for a role, POST assign users to role, DELETE remove user from role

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

// ==================== GET - Fetch users assigned to this role ====================
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Auth optional for development
    // const user = await getAuthUser()
    // if (!user) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }

    const { id } = await params
    const roleId = parseInt(id)
    if (isNaN(roleId)) {
      return NextResponse.json({ success: false, error: 'Invalid role ID' }, { status: 400 })
    }

    // Fetch users assigned to this role
    const users = await prisma.appUser.findMany({
      where: { customRoleId: roleId },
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
      })),
    })
  } catch (error) {
    console.error('Error fetching role users:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch users' }, { status: 500 })
  }
}

// ==================== POST - Assign users to this role ====================
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const user = await getAuthUser()
    const userId = user?.id || 1

    // Optional for production
    // if (!user) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }
    // if (!isAdmin(user.role)) {
    //   return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 })
    // }

    const { id } = await params
    const roleId = parseInt(id)
    if (isNaN(roleId)) {
      return NextResponse.json({ success: false, error: 'Invalid role ID' }, { status: 400 })
    }

    // Check if role exists
    const role = await prisma.customRole.findUnique({ where: { id: roleId } })
    if (!role) {
      return NextResponse.json({ success: false, error: 'Role not found' }, { status: 404 })
    }

    const body = await request.json()
    const { userIds } = body

    if (!userIds || !Array.isArray(userIds)) {
      return NextResponse.json({ success: false, error: 'userIds array is required' }, { status: 400 })
    }

    // Assign role to users
    const result = await prisma.appUser.updateMany({
      where: { id: { in: userIds } },
      data: { customRoleId: roleId },
    })

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: userId,
        action: 'ASSIGN_USERS_TO_ROLE',
        entityType: 'ROLE',
        entityId: roleId,
        entityName: role.displayName,
        newValue: { userIds, count: result.count },
      },
    })

    return NextResponse.json({
      success: true,
      message: `${result.count} users assigned to ${role.displayName}`,
      assignedCount: result.count,
    })
  } catch (error) {
    console.error('Error assigning users:', error)
    return NextResponse.json({ success: false, error: 'Failed to assign users' }, { status: 500 })
  }
}

// ==================== DELETE - Remove user from this role ====================
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const authUser = await getAuthUser()
    const authUserId = authUser?.id || 1

    // Optional for production
    // if (!authUser) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }
    // if (!isAdmin(authUser.role)) {
    //   return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 })
    // }

    const { id } = await params
    const roleId = parseInt(id)
    if (isNaN(roleId)) {
      return NextResponse.json({ success: false, error: 'Invalid role ID' }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const targetUserId = searchParams.get('userId')

    if (!targetUserId) {
      return NextResponse.json({ success: false, error: 'userId is required' }, { status: 400 })
    }

    const targetUserIdNum = parseInt(targetUserId)

    // Remove custom role from user (set to null)
    await prisma.appUser.update({
      where: { id: targetUserIdNum },
      data: { customRoleId: null },
    })

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: authUserId,
        action: 'REMOVE_USER_FROM_ROLE',
        entityType: 'ROLE',
        entityId: roleId,
        newValue: { removedUserId: targetUserIdNum },
      },
    })

    return NextResponse.json({
      success: true,
      message: 'User removed from role',
    })
  } catch (error) {
    console.error('Error removing user:', error)
    return NextResponse.json({ success: false, error: 'Failed to remove user' }, { status: 500 })
  }
}