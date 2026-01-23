// context/AuthContext.tsx
'use client'

import { createContext, useContext, useState, useEffect, ReactNode } from 'react'
import { 
  getRolePermissions, 
  canAccessMenu, 
  canPerformAction, 
  getAllowedSubscriptionTypes,
  getMenuConfigForRole,
  MenuItemKey,
  ActionKey,
  MenuItemConfig
} from '@/lib/rbac/permissions'

// ==================== TYPES ====================

export interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  organizationId?: number
  vendorId?: number
  organization?: {
    id: number
    name: string
  }
  vendor?: {
    id: number
    name: string
  }
}

interface AuthContextType {
  user: AuthUser | null
  loading: boolean
  isAuthenticated: boolean
  
  // Permission helpers
  canAccessMenu: (menuItem: MenuItemKey) => boolean
  canPerformAction: (action: ActionKey) => boolean
  getAllowedSubscriptionTypes: () => ('ORGANIZATION' | 'VENDOR' | 'DEVICE')[]
  getMenuItems: () => MenuItemConfig[]
  
  // Auth actions
  login: (email: string, password: string) => Promise<boolean>
  logout: () => Promise<void>
  refreshUser: () => Promise<void>
}

// ==================== CONTEXT ====================

const AuthContext = createContext<AuthContextType | undefined>(undefined)

// ==================== PROVIDER ====================

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null)
  const [loading, setLoading] = useState(true)

  // Fetch user on mount
  useEffect(() => {
    fetchCurrentUser()
  }, [])

  const fetchCurrentUser = async () => {
    setLoading(true)
    try {
      const res = await fetch('http://localhost:3000/api/auth/me', {
        credentials: 'include'
      })
      const data = await res.json()
      
      if (data.success && data.user) {
        setUser(data.user)
        // Also store in localStorage for quick access
        localStorage.setItem('user', JSON.stringify(data.user))
      } else {
        // Try localStorage fallback
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
          setUser(JSON.parse(storedUser))
        } else {
          setUser(null)
        }
      }
    } catch (error) {
      console.error('Failed to fetch user:', error)
      // Try localStorage fallback
      const storedUser = localStorage.getItem('user')
      if (storedUser) {
        setUser(JSON.parse(storedUser))
      } else {
        setUser(null)
      }
    } finally {
      setLoading(false)
    }
  }

  const login = async (email: string, password: string): Promise<boolean> => {
    try {
      const res = await fetch('http://localhost:3000/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email, password })
      })

      if (!res.ok) {
        return false
      }

      const data = await res.json()
      
      // Fetch full user data
      await fetchCurrentUser()
      
      return true
    } catch (error) {
      console.error('Login failed:', error)
      return false
    }
  }

  const logout = async () => {
    try {
      await fetch('http://localhost:3000/api/auth/logout', {
        method: 'POST',
        credentials: 'include'
      })
    } catch (error) {
      console.error('Logout error:', error)
    } finally {
      setUser(null)
      localStorage.removeItem('user')
      localStorage.removeItem('userRole')
      window.location.href = '/'
    }
  }

  const refreshUser = async () => {
    await fetchCurrentUser()
  }

  // Permission helpers
  const checkMenuAccess = (menuItem: MenuItemKey): boolean => {
    if (!user) return false
    return canAccessMenu(user.role, menuItem)
  }

  const checkActionAccess = (action: ActionKey): boolean => {
    if (!user) return false
    return canPerformAction(user.role, action)
  }

  const getSubscriptionTypes = (): ('ORGANIZATION' | 'VENDOR' | 'DEVICE')[] => {
    if (!user) return []
    return getAllowedSubscriptionTypes(user.role)
  }

  const getMenuItems = (): MenuItemConfig[] => {
    if (!user) return []
    return getMenuConfigForRole(user.role)
  }

  const value: AuthContextType = {
    user,
    loading,
    isAuthenticated: !!user,
    canAccessMenu: checkMenuAccess,
    canPerformAction: checkActionAccess,
    getAllowedSubscriptionTypes: getSubscriptionTypes,
    getMenuItems,
    login,
    logout,
    refreshUser
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

// ==================== HOOK ====================

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

// ==================== PERMISSION HOOK ====================

export function usePermission() {
  const { user, canAccessMenu, canPerformAction, getAllowedSubscriptionTypes } = useAuth()
  
  return {
    role: user?.role || 'DEFAULT',
    canAccessMenu,
    canPerformAction,
    getAllowedSubscriptionTypes,
    
    // Shorthand helpers
    canView: (resource: string) => canPerformAction(`${resource}.view` as ActionKey),
    canCreate: (resource: string) => canPerformAction(`${resource}.create` as ActionKey),
    canEdit: (resource: string) => canPerformAction(`${resource}.edit` as ActionKey),
    canDelete: (resource: string) => canPerformAction(`${resource}.delete` as ActionKey),
  }
}