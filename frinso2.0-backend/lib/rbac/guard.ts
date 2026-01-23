import { canPerformAction } from '@/lib/rbac/permissions'

export function requirePermission(
  role: string,
  requiredActions: string[],
) {
  const allowed = requiredActions.every(action =>
    canPerformAction(role, action as any)
  )

  if (!allowed) {
    throw new Error('FORBIDDEN')
  }
}
