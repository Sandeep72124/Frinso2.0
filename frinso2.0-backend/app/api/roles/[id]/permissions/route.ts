// ==================== app/api/roles/[id]/permissions/route.ts ====================
// GET permissions, PUT bulk update, PATCH single permission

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

// ==================== GET - Fetch permissions for a role ====================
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

    const permissions = await prisma.rolePermission.findMany({
      where: { roleId },
      include: {
        module: {
          select: { id: true, key: true, name: true, description: true, icon: true, href: true, sortOrder: true },
        },
      },
      orderBy: { module: { sortOrder: 'asc' } },
    })

    return NextResponse.json({
      success: true,
      permissions: permissions.map(p => ({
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
    })
  } catch (error) {
    console.error('Error fetching permissions:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch permissions' }, { status: 500 })
  }
}

// ==================== PUT - Bulk update ALL permissions for a role ====================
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

    const role = await prisma.customRole.findUnique({ where: { id: roleId } })
    if (!role) {
      return NextResponse.json({ success: false, error: 'Role not found' }, { status: 404 })
    }

    const body = await request.json()
    const { permissions } = body

    if (!permissions || !Array.isArray(permissions)) {
      return NextResponse.json({ success: false, error: 'Permissions array is required' }, { status: 400 })
    }

    // Get old permissions for logging
    const oldPermissions = await prisma.rolePermission.findMany({
      where: { roleId },
      include: { module: { select: { key: true } } },
    })

    // Update each permission
    for (const perm of permissions) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_moduleId: { roleId, moduleId: perm.moduleId },
        },
        update: {
          canMenu: perm.canMenu ?? false,
          canCreate: perm.canCreate ?? false,
          canView: perm.canView ?? false,
          canEdit: perm.canEdit ?? false,
          canDelete: perm.canDelete ?? false,
        },
        create: {
          roleId,
          moduleId: perm.moduleId,
          canMenu: perm.canMenu ?? false,
          canCreate: perm.canCreate ?? false,
          canView: perm.canView ?? false,
          canEdit: perm.canEdit ?? false,
          canDelete: perm.canDelete ?? false,
        },
      })
    }

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: userId,
        action: 'UPDATE_PERMISSIONS',
        entityType: 'ROLE',
        entityId: roleId,
        entityName: role.displayName,
        oldValue: oldPermissions.map(p => ({
          module: p.module.key,
          canMenu: p.canMenu,
          canCreate: p.canCreate,
          canView: p.canView,
          canEdit: p.canEdit,
          canDelete: p.canDelete,
        })),
        newValue: permissions,
      },
    })

    return NextResponse.json({ success: true, message: 'Permissions updated successfully' })
  } catch (error) {
    console.error('Error updating permissions:', error)
    return NextResponse.json({ success: false, error: 'Failed to update permissions' }, { status: 500 })
  }
}

// ==================== PATCH - Update single permission (real-time toggle) ====================
export async function PATCH(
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

    const body = await request.json()
    const { moduleId, permissionType, value } = body

    if (!moduleId || !permissionType || value === undefined) {
      return NextResponse.json({
        success: false,
        error: 'moduleId, permissionType, and value are required',
      }, { status: 400 })
    }

    const validTypes = ['canMenu', 'canCreate', 'canView', 'canEdit', 'canDelete']
    if (!validTypes.includes(permissionType)) {
      return NextResponse.json({ success: false, error: 'Invalid permission type' }, { status: 400 })
    }

    // Update or create permission
    const permission = await prisma.rolePermission.upsert({
      where: {
        roleId_moduleId: { roleId, moduleId },
      },
      update: {
        [permissionType]: value,
      },
      create: {
        roleId,
        moduleId,
        [permissionType]: value,
      },
    })

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: userId,
        action: 'UPDATE_SINGLE_PERMISSION',
        entityType: 'PERMISSION',
        entityId: permission.id,
        newValue: { moduleId, [permissionType]: value },
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Permission updated successfully',
      permission: {
        id: permission.id,
        moduleId: permission.moduleId,
        canMenu: permission.canMenu,
        canCreate: permission.canCreate,
        canView: permission.canView,
        canEdit: permission.canEdit,
        canDelete: permission.canDelete,
      },
    })
  } catch (error) {
    console.error('Error updating permission:', error)
    return NextResponse.json({ success: false, error: 'Failed to update permission' }, { status: 500 })
  }
}