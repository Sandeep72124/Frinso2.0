// lib/rbac/helpers.ts
import { UserRole } from '@prisma/client'
import { canPerformAction, ActionKey } from '@/lib/rbac/permissions'

export interface RBACUser {
  id: number
  role: UserRole | string
  userType?: 'ADMIN' | 'APP_USER'
  organizationId?: number | null
  vendorId?: number | null
}

/**
 * Builds Prisma WHERE clause for alert ownership
 * Used by RealTimeAlert, ConsumptionAlert, DailyKLDAlert
 */
export function alertOwnershipWhere(user: RBACUser) {
  // Admins see everything
  if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(user.role as string)) {
    return {}
  }

  // END USER → only alerts created by them
  if (user.role === 'END_USER') {
    return { createdByUserId: user.id }
  }

  // ORGANIZATION → only their organization alerts
  if (user.role === 'ORGANIZATION') {
    return { organizationId: user.organizationId }
  }

  // VENDOR → only their vendor alerts
  if (user.role === 'VENDOR') {
    return { vendorId: user.vendorId }
  }

  // Fallback safety
  return { createdByUserId: user.id }
}

/**
 * Builds Prisma WHERE clause for device ownership/visibility
 */
export function deviceOwnershipWhere(user: RBACUser) {
  // Admins see all devices
  if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(user.role as string)) {
    return {}
  }

  // ORGANIZATION → only devices in their organization
  if (user.role === 'ORGANIZATION' && user.organizationId) {
    return { organizationId: user.organizationId }
  }

  // VENDOR → only devices assigned to their vendor
  if (user.role === 'VENDOR' && user.vendorId) {
    return { vendorId: user.vendorId }
  }

  // END_USER → only devices assigned to them
  if (user.role === 'END_USER') {
    return { 
      assignedUsers: {
        some: { userId: user.id }
      }
    }
  }

  // Fallback - no access
  return { id: -1 } // Will match nothing
}

/**
 * Builds Prisma WHERE clause for vendor visibility
 */
export function vendorOwnershipWhere(user: RBACUser) {
  // Admins see all vendors
  if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(user.role as string)) {
    return {}
  }

  // ORGANIZATION → only vendors in their organization
  if (user.role === 'ORGANIZATION' && user.organizationId) {
    return { organizationId: user.organizationId }
  }

  // VENDOR → only their own vendor
  if (user.role === 'VENDOR' && user.vendorId) {
    return { id: user.vendorId }
  }

  // END_USER and others - no vendor access
  return { id: -1 }
}

/**
 * Builds Prisma WHERE clause for organization visibility
 */
export function organizationOwnershipWhere(user: RBACUser) {
  // Admins see all organizations
  if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(user.role as string)) {
    return {}
  }

  // ORGANIZATION → only their own organization
  if (user.role === 'ORGANIZATION' && user.organizationId) {
    return { id: user.organizationId }
  }

  // VENDOR → only their organization
  if (user.role === 'VENDOR' && user.organizationId) {
    return { id: user.organizationId }
  }

  // END_USER and others - no org access
  return { id: -1 }
}

/**
 * Builds Prisma WHERE clause for user management visibility
 */
export function userManagementWhere(user: RBACUser) {
  // Admins see all users
  if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(user.role as string)) {
    return {}
  }

  // ORGANIZATION → only users in their organization
  if (user.role === 'ORGANIZATION' && user.organizationId) {
    return { organizationId: user.organizationId }
  }

  // VENDOR → only users in their vendor
  if (user.role === 'VENDOR' && user.vendorId) {
    return { vendorId: user.vendorId }
  }

  // END_USER - only themselves
  return { id: user.id }
}

/**
 * Check if user has required permission(s)
 * Throws error if not allowed
 */
export function requirePermission(
  role: string,
  requiredActions: (ActionKey | string)[],
): void {
  const allowed = requiredActions.every(action =>
    canPerformAction(role, action as ActionKey)
  )

  if (!allowed) {
    throw new Error('FORBIDDEN')
  }
}

/**
 * Check if user has required permission(s)
 * Returns boolean instead of throwing
 */
export function hasPermission(
  role: string,
  requiredActions: (ActionKey | string)[],
): boolean {
  return requiredActions.every(action =>
    canPerformAction(role, action as ActionKey)
  )
}

/**
 * Check if user is an admin type
 */
export function isAdminRole(role: string): boolean {
  return ['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(role)
}

/**
 * Get user's scope for filtering data
 */
export function getUserScope(user: RBACUser): {
  scopeType: 'ALL' | 'ORGANIZATION' | 'VENDOR' | 'USER'
  organizationId?: number | null
  vendorId?: number | null
  userId: number
} {
  if (isAdminRole(user.role as string)) {
    return { scopeType: 'ALL', userId: user.id }
  }

  if (user.role === 'ORGANIZATION') {
    return { 
      scopeType: 'ORGANIZATION', 
      organizationId: user.organizationId,
      userId: user.id 
    }
  }

  if (user.role === 'VENDOR') {
    return { 
      scopeType: 'VENDOR', 
      vendorId: user.vendorId,
      organizationId: user.organizationId,
      userId: user.id 
    }
  }

  // END_USER or others
  return { scopeType: 'USER', userId: user.id }
}