import { UserRole } from '@prisma/client'

export interface RBACUser {
  id: number
  role: UserRole
  organizationId?: number | null
  vendorId?: number | null
}

/**
 * Builds Prisma WHERE clause for alert ownership
 * Used by RealTimeAlert, ConsumptionAlert, DailyKLDAlert
 */
export function alertOwnershipWhere(user: RBACUser) {
  // Admins see everything
  if (['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(user.role)) {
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
