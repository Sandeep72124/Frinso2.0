// ==================== lib/auth.ts ====================
// Enhanced auth utilities with permission support

import { cookies } from "next/headers"
import { PrismaClient } from "@prisma/client"

const prisma = new PrismaClient()

// ==================== GET CURRENT USER ====================
export async function getCurrentUser() {
  try {
    const cookieStore = await cookies()

    const res = await fetch("http://localhost:3000/api/auth/me", {
      headers: {
        Cookie: cookieStore.toString(),
      },
      cache: "no-store",
    })

    if (!res.ok) return null

    const data = await res.json()
    return data?.user ?? null
  } catch (err) {
    console.error("getCurrentUser error:", err)
    return null
  }
}

// ==================== CHECK IF USER IS ADMIN ====================
export function isAdmin(role: string): boolean {
  return ['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(role)
}

// ==================== CHECK IF USER IS SUPER ADMIN ====================
export function isSuperAdmin(role: string): boolean {
  return role === 'SUPER_ADMIN'
}

// ==================== GET USER PERMISSIONS FROM DATABASE ====================
export async function getUserPermissions(userId: number, userRole: string) {
  try {
    // First check if user has a custom role assigned
    const user = await prisma.appUser.findUnique({
      where: { id: userId },
      select: {
        customRoleId: true,
        role: true,
      },
    })

    if (!user) return null

    let roleId: number | null = null

    // If user has custom role, use that
    if (user.customRoleId) {
      roleId = user.customRoleId
    } else {
      // Otherwise, find the default system role matching user's base role
      const defaultRole = await prisma.customRole.findFirst({
        where: {
          accessLevel: userRole,
          isSystem: true,
          isActive: true,
        },
      })
      roleId = defaultRole?.id ?? null
    }

    if (!roleId) return null

    // Fetch all permissions for this role
    const rolePermissions = await prisma.rolePermission.findMany({
      where: { roleId },
      include: {
        module: {
          select: {
            id: true,
            key: true,
            name: true,
            icon: true,
            href: true,
            sortOrder: true,
          },
        },
      },
      orderBy: {
        module: { sortOrder: 'asc' },
      },
    })

    // Build permissions object
    const permissions: Record<string, {
      canMenu: boolean
      canCreate: boolean
      canView: boolean
      canEdit: boolean
      canDelete: boolean
    }> = {}

    rolePermissions.forEach(p => {
      permissions[p.module.key] = {
        canMenu: p.canMenu,
        canCreate: p.canCreate,
        canView: p.canView,
        canEdit: p.canEdit,
        canDelete: p.canDelete,
      }
    })

    // Build menu items (only modules with canMenu = true)
    const menuItems = rolePermissions
      .filter(p => p.canMenu)
      .map(p => ({
        key: p.module.key,
        name: p.module.name,
        icon: p.module.icon,
        href: p.module.href,
        sortOrder: p.module.sortOrder,
      }))
      .sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0))

    return { permissions, menuItems }
  } catch (error) {
    console.error('Error fetching user permissions:', error)
    return null
  }
}

// ==================== CHECK SPECIFIC PERMISSION ====================
export async function hasPermission(
  userId: number,
  userRole: string,
  moduleKey: string,
  permissionType: 'canMenu' | 'canCreate' | 'canView' | 'canEdit' | 'canDelete'
): Promise<boolean> {
  try {
    const result = await getUserPermissions(userId, userRole)
    if (!result) return false

    return result.permissions[moduleKey]?.[permissionType] ?? false
  } catch {
    return false
  }
}

// ==================== GET ROLE INFO ====================
export async function getRoleInfo(userId: number, userRole: string) {
  try {
    const user = await prisma.appUser.findUnique({
      where: { id: userId },
      select: {
        customRoleId: true,
        customRole: {
          select: {
            id: true,
            name: true,
            displayName: true,
            dashboardType: true,
            accessLevel: true,
          },
        },
      },
    })

    if (user?.customRole) {
      return user.customRole
    }

    // Return default role info
    const defaultRole = await prisma.customRole.findFirst({
      where: {
        accessLevel: userRole,
        isSystem: true,
        isActive: true,
      },
      select: {
        id: true,
        name: true,
        displayName: true,
        dashboardType: true,
        accessLevel: true,
      },
    })

    return defaultRole
  } catch {
    return null
  }
}

// ==================== PERMISSION MIDDLEWARE FOR API ROUTES ====================
export async function checkApiPermission(
  userId: number,
  userRole: string,
  moduleKey: string,
  requiredPermission: 'canCreate' | 'canView' | 'canEdit' | 'canDelete'
): Promise<{ allowed: boolean; message?: string }> {
  // Super admins always have access
  if (isSuperAdmin(userRole)) {
    return { allowed: true }
  }

  const hasAccess = await hasPermission(userId, userRole, moduleKey, requiredPermission)

  if (!hasAccess) {
    return {
      allowed: false,
      message: `You don't have ${requiredPermission.replace('can', '').toLowerCase()} permission for ${moduleKey}`,
    }
  }

  return { allowed: true }
}