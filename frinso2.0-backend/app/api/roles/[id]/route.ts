// ==================== app/api/roles/[id]/route.ts ====================
// GET single role, PUT update role, DELETE role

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

// ==================== GET - Fetch single role ====================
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

    const role = await prisma.customRole.findUnique({
      where: { id: roleId },
      include: {
        _count: { select: { appUsers: true } },
        permissions: {
          include: {
            module: {
              select: { id: true, key: true, name: true, description: true, icon: true, href: true, sortOrder: true },
            },
          },
          orderBy: { module: { sortOrder: 'asc' } },
        },
      },
    })

    if (!role) {
      return NextResponse.json({ success: false, error: 'Role not found' }, { status: 404 })
    }

    return NextResponse.json({
      success: true,
      role: {
        id: role.id,
        name: role.name,
        displayName: role.displayName,
        description: role.description,
        dashboardType: role.dashboardType,
        accessLevel: role.accessLevel,
        isSystem: role.isSystem,
        isActive: role.isActive,
        usersCount: role._count.appUsers,
        createdAt: role.createdAt,
        updatedAt: role.updatedAt,
        permissions: role.permissions.map(p => ({
          id: p.id,
          moduleId: p.module.id,
          moduleKey: p.module.key,
          moduleName: p.module.name,
          moduleDescription: p.module.description,
          moduleIcon: p.module.icon,
          moduleHref: p.module.href,
          canMenu: p.canMenu,
          canCreate: p.canCreate,
          canView: p.canView,
          canEdit: p.canEdit,
          canDelete: p.canDelete,
        })),
      },
    })
  } catch (error) {
    console.error('Error fetching role:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch role' }, { status: 500 })
  }
}

// ==================== PUT - Update role ====================
export async function PUT(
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

    const existing = await prisma.customRole.findUnique({ where: { id: roleId } })
    if (!existing) {
      return NextResponse.json({ success: false, error: 'Role not found' }, { status: 404 })
    }

    const body = await request.json()
    const { displayName, description, dashboardType, accessLevel } = body

    // Only update non-system roles' basic info
    if (!existing.isSystem) {
      await prisma.customRole.update({
        where: { id: roleId },
        data: {
          displayName: displayName || existing.displayName,
          description: description !== undefined ? description : existing.description,
          dashboardType: dashboardType || existing.dashboardType,
          accessLevel: accessLevel || existing.accessLevel,
        },
      })
    }

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: userId,
        action: 'UPDATE_ROLE',
        entityType: 'ROLE',
        entityId: roleId,
        entityName: existing.displayName,
        oldValue: { displayName: existing.displayName, description: existing.description },
        newValue: { displayName, description },
      },
    })

    return NextResponse.json({ success: true, message: 'Role updated successfully' })
  } catch (error) {
    console.error('Error updating role:', error)
    return NextResponse.json({ success: false, error: 'Failed to update role' }, { status: 500 })
  }
}

// ==================== DELETE - Delete role (soft delete) ====================
export async function DELETE(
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

    const existing = await prisma.customRole.findUnique({
      where: { id: roleId },
      include: { _count: { select: { appUsers: true } } },
    })

    if (!existing) {
      return NextResponse.json({ success: false, error: 'Role not found' }, { status: 404 })
    }

    if (existing.isSystem) {
      return NextResponse.json({ success: false, error: 'System roles cannot be deleted' }, { status: 403 })
    }

    if (existing._count.appUsers > 0) {
      return NextResponse.json({
        success: false,
        error: `Cannot delete role. ${existing._count.appUsers} users are assigned to this role.`,
      }, { status: 400 })
    }

    // Soft delete
    await prisma.customRole.update({
      where: { id: roleId },
      data: { isActive: false },
    })

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: userId,
        action: 'DELETE_ROLE',
        entityType: 'ROLE',
        entityId: roleId,
        entityName: existing.displayName,
        oldValue: { name: existing.name, displayName: existing.displayName },
      },
    })

    return NextResponse.json({ success: true, message: 'Role deleted successfully' })
  } catch (error) {
    console.error('Error deleting role:', error)
    return NextResponse.json({ success: false, error: 'Failed to delete role' }, { status: 500 })
  }
}