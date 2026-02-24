// ==================== app/api/roles/route.ts ====================
// GET all roles, POST create new role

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

// ==================== GET - Fetch all roles ====================
export async function GET(request: NextRequest) {
  try {
    // Auth check - optional for development, enable in production
    // const user = await getAuthUser()
    // if (!user) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }
    // if (!isAdmin(user.role)) {
    //   return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 })
    // }

    const { searchParams } = new URL(request.url)
    const search = searchParams.get('search') || ''
    const accessLevel = searchParams.get('accessLevel') || ''

    const where: any = { isActive: true }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { displayName: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ]
    }

    if (accessLevel) {
      where.accessLevel = accessLevel
    }

    const roles = await prisma.customRole.findMany({
      where,
      orderBy: [{ isSystem: 'desc' }, { createdAt: 'desc' }],
      include: {
        _count: { select: { appUsers: true } },
        permissions: {
          include: {
            module: {
              select: { id: true, key: true, name: true, icon: true, href: true, sortOrder: true },
            },
          },
          orderBy: { module: { sortOrder: 'asc' } },
        },
      },
    })

    const formattedRoles = roles.map(role => ({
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
        moduleIcon: p.module.icon,
        moduleHref: p.module.href,
        canMenu: p.canMenu,
        canCreate: p.canCreate,
        canView: p.canView,
        canEdit: p.canEdit,
        canDelete: p.canDelete,
      })),
    }))

    return NextResponse.json({ success: true, roles: formattedRoles })
  } catch (error) {
    console.error('Error fetching roles:', error)
    return NextResponse.json({ success: false, error: 'Failed to fetch roles' }, { status: 500 })
  }
}

// ==================== POST - Create new role ====================
export async function POST(request: NextRequest) {
  try {
    // Get user if available, otherwise use default
    const user = await getAuthUser()
    const userId = user?.id || 1 // Default to admin user ID 1

    // Optional: Uncomment for production
    // if (!user) {
    //   return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    // }
    // if (!isAdmin(user.role)) {
    //   return NextResponse.json({ success: false, error: 'Access denied' }, { status: 403 })
    // }

    const body = await request.json()
    const { name, displayName, description, dashboardType, accessLevel, permissions } = body

    if (!name || !displayName || !dashboardType || !accessLevel) {
      return NextResponse.json({
        success: false,
        error: 'Name, display name, dashboard type, and access level are required',
      }, { status: 400 })
    }

    // Check duplicate
    const existing = await prisma.customRole.findUnique({ where: { name } })
    if (existing) {
      return NextResponse.json({ success: false, error: 'Role with this name already exists' }, { status: 400 })
    }

    // Create role
    const role = await prisma.customRole.create({
      data: {
        name,
        displayName,
        description: description || '',
        dashboardType,
        accessLevel,
        isSystem: false,
        createdById: userId,
      },
    })

    // Create permissions
    if (permissions && Array.isArray(permissions)) {
      for (const perm of permissions) {
        await prisma.rolePermission.create({
          data: {
            roleId: role.id,
            moduleId: perm.moduleId,
            canMenu: perm.canMenu || false,
            canCreate: perm.canCreate || false,
            canView: perm.canView || false,
            canEdit: perm.canEdit || false,
            canDelete: perm.canDelete || false,
          },
        })
      }
    }

    // Log activity
    await prisma.permissionLog.create({
      data: {
        userId: userId,
        action: 'CREATE_ROLE',
        entityType: 'ROLE',
        entityId: role.id,
        entityName: role.displayName,
        newValue: { name, displayName, dashboardType, accessLevel },
      },
    })

    return NextResponse.json({
      success: true,
      message: 'Role created successfully',
      role: { id: role.id, name: role.name, displayName: role.displayName },
    })
  } catch (error) {
    console.error('Error creating role:', error)
    return NextResponse.json({ success: false, error: 'Failed to create role' }, { status: 500 })
  }
}