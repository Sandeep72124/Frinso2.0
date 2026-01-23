// lib/rbac/permissions.ts
// Role-Based Access Control Configuration

import { UserRole } from '@prisma/client'

// ==================== SIDEBAR MENU ITEMS ====================
export type MenuItemKey = 
  | 'overview'
  | 'organization'
  | 'vendors'
  | 'user_management'
  | 'device_provision'
  | 'alerts'
  | 'reports'
  | 'logs'
  | 'tags'
  | 'templates'
  | 'template_dashboard'
  | 'mqtt'
  | 'tickets'
  | 'scheduling'
  | 'subscription'
  | 'my_subscriptions'
  | 'server_integration'
  | 'factory_registry'
  | 'addmass_rx'
  | 'assign_device'
  | 'role_permissions'
  | 'settings'
  | 'profile'

// ==================== PAGE ACTIONS ====================
export type ActionKey =
  // Device Provision Actions
  | 'device_provision.view'
  | 'device_provision.create'
  | 'device_provision.edit'
  | 'device_provision.delete'
  | 'device_provision.data'        // View device data only
  | 'device_provision.configure'   // Modbus config etc
  | 'device_provision.assign'
  
  // Subscription Actions
  | 'subscription.view_all'
  | 'subscription.view_own'
  | 'subscription.create'
  | 'subscription.edit'
  | 'subscription.delete'
  | 'subscription.view_organization'
  | 'subscription.view_vendor'
  | 'subscription.view_device'
  
  // User Management Actions
  | 'user_management.view'
  | 'user_management.create'
  | 'user_management.edit'
  | 'user_management.delete'
  
  // Organization Actions
  | 'organization.view'
  | 'organization.create'
  | 'organization.edit'
  | 'organization.delete'
  
  // Vendor Actions
  | 'vendor.view'
  | 'vendor.create'
  | 'vendor.edit'
  | 'vendor.delete'
  
  // Alert Actions
  | 'alerts.view'
  | 'alerts.create'
  | 'alerts.edit'
  | 'alerts.delete'
  
  // Report Actions
  | 'reports.view'
  | 'reports.create'
  | 'reports.export'
  
  // General
  | 'settings.view'
  | 'settings.edit'

// ==================== ROLE PERMISSIONS ====================

export interface RolePermissions {
  menuItems: MenuItemKey[]
  actions: ActionKey[]
  subscriptionTypes: ('ORGANIZATION' | 'VENDOR' | 'DEVICE')[]  // Which subscription types can view
}

export const ROLE_PERMISSIONS: Record<string, RolePermissions> = {
  // ========== SUPER ADMIN - Full Access ==========
  SUPER_ADMIN: {
    menuItems: [
      'overview',
      'organization',
      'vendors',
      'user_management',
      'device_provision',
      'alerts',
      'reports',
      'logs',
      'tags',
      'templates',
      'template_dashboard',
      'mqtt',
      'tickets',
      'scheduling',
      'subscription',
      'my_subscriptions',
      'server_integration',
      'factory_registry',
      'addmass_rx',
      'assign_device',
      'role_permissions',
      'settings',
      'profile'
    ],
    actions: [
      'device_provision.view', 'device_provision.create', 'device_provision.edit', 
      'device_provision.delete', 'device_provision.data', 'device_provision.configure', 'device_provision.assign',
      'subscription.view_all', 'subscription.view_own', 'subscription.create', 'subscription.edit', 'subscription.delete',
      'subscription.view_organization', 'subscription.view_vendor', 'subscription.view_device',
      'user_management.view', 'user_management.create', 'user_management.edit', 'user_management.delete',
      'organization.view', 'organization.create', 'organization.edit', 'organization.delete',
      'vendor.view', 'vendor.create', 'vendor.edit', 'vendor.delete',
      'alerts.view', 'alerts.create', 'alerts.edit', 'alerts.delete',
      'reports.view', 'reports.create', 'reports.export',
      'settings.view', 'settings.edit'
    ],
    subscriptionTypes: ['ORGANIZATION', 'VENDOR', 'DEVICE']
  },

  // ========== SUB ADMIN - Almost Full Access (No Role Permissions) ==========
  SUB_ADMIN: {
    menuItems: [
      'overview',
      'organization',
      'vendors',
      'user_management',
      'device_provision',
      'alerts',
      'reports',
      'logs',
      'tags',
      'templates',
      'template_dashboard',
      'mqtt',
      'tickets',
      'scheduling',
      'subscription',
      
      'server_integration',
      'factory_registry',
      'addmass_rx',
      'assign_device',
      'settings',
      'profile'
    ],
    actions: [
      'device_provision.view', 'device_provision.create', 'device_provision.edit', 
      'device_provision.data', 'device_provision.configure', 'device_provision.assign',
      'subscription.view_all', 'subscription.view_own', 'subscription.create', 'subscription.edit',
      'subscription.view_organization', 'subscription.view_vendor', 'subscription.view_device',
      'user_management.view', 'user_management.create', 'user_management.edit',
      'organization.view', 'organization.create', 'organization.edit',
      'vendor.view', 'vendor.create', 'vendor.edit',
      'alerts.view', 'alerts.create', 'alerts.edit',
      'reports.view', 'reports.create', 'reports.export',
      'settings.view', 'settings.edit'
    ],
    subscriptionTypes: ['ORGANIZATION', 'VENDOR', 'DEVICE']
  },

  // ========== ORGANIZATION - Manage own organization ==========
  ORGANIZATION: {
    menuItems: [
      'overview',
      'vendors',
      'user_management',
      'device_provision',
      'alerts',
      'reports',
      'tickets',
      'scheduling',
      'my_subscriptions',
      'settings',
      'profile'
    ],
    actions: [
      'device_provision.view', 'device_provision.create', 'device_provision.edit', 
      'device_provision.data', 'device_provision.configure', 'device_provision.assign',
      'subscription.view_own', 'subscription.view_organization',
      'user_management.view', 'user_management.create', 'user_management.edit',
      'vendor.view', 'vendor.create', 'vendor.edit',
      'alerts.view', 'alerts.create', 'alerts.edit',
      'reports.view', 'reports.create', 'reports.export',
      'settings.view', 'settings.edit'
    ],
    subscriptionTypes: ['ORGANIZATION']
  },

  // ========== VENDOR - Manage own vendor devices ==========
  VENDOR: {
    menuItems: [
      'overview',
      'user_management',
      'device_provision',
      'alerts',
      'reports',
      'tickets',
      'my_subscriptions',
      'settings',
      'profile'
    ],
    actions: [
      'device_provision.view', 'device_provision.data', 'device_provision.edit',
      'subscription.view_own', 'subscription.view_vendor',
      'user_management.view',
      'alerts.view', 'alerts.create', 'alerts.edit',
      'reports.view', 'reports.export',
      'settings.view', 'settings.edit'
    ],
    subscriptionTypes: ['VENDOR']
  },

  // ========== END USER - Limited access to assigned devices ==========
  END_USER: {
    menuItems: [
      'overview',
      'device_provision',
      'alerts',
      'reports',
      'my_subscriptions',
      'profile'
    ],
    actions: [
      'device_provision.view', 'device_provision.data',  // Only view and data
      'subscription.view_own', 'subscription.view_device',
      'alerts.view',
      'reports.view',
      'settings.view'
    ],
    subscriptionTypes: ['DEVICE']
  },

  // ========== DEFAULT - Minimal access ==========
  DEFAULT: {
    menuItems: [
      'overview',
      'profile'
    ],
    actions: [
      'settings.view'
    ],
    subscriptionTypes: []
  }
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Get permissions for a specific role
 */
export function getRolePermissions(role: string): RolePermissions {
  return ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.DEFAULT
}

/**
 * Check if role has access to a menu item
 */
export function canAccessMenu(role: string, menuItem: MenuItemKey): boolean {
  const permissions = getRolePermissions(role)
  return permissions.menuItems.includes(menuItem)
}

/**
 * Check if role can perform an action
 */
export function canPerformAction(role: string, action: ActionKey): boolean {
  const permissions = getRolePermissions(role)
  return permissions.actions.includes(action)
}

/**
 * Get allowed subscription types for role
 */
export function getAllowedSubscriptionTypes(role: string): ('ORGANIZATION' | 'VENDOR' | 'DEVICE')[] {
  const permissions = getRolePermissions(role)
  return permissions.subscriptionTypes
}

/**
 * Check if role can view a specific subscription type
 */
export function canViewSubscriptionType(role: string, subscriptionType: 'ORGANIZATION' | 'VENDOR' | 'DEVICE'): boolean {
  const permissions = getRolePermissions(role)
  return permissions.subscriptionTypes.includes(subscriptionType)
}

/**
 * Get filtered menu items for a role
 */
export function getMenuItemsForRole(role: string): MenuItemKey[] {
  const permissions = getRolePermissions(role)
  return permissions.menuItems
}

// ==================== MENU ITEM CONFIG ====================

export interface MenuItemConfig {
  key: MenuItemKey
  label: string
  href: string
  icon: string  // Icon name from lucide-react
}

export const ALL_MENU_ITEMS: MenuItemConfig[] = [
  { key: 'overview', label: 'Overview', href: '/home/overview', icon: 'LayoutDashboard' },
  { key: 'organization', label: 'Organization', href: '/home/Organization_Management', icon: 'Building2' },
  { key: 'vendors', label: 'Vendors', href: '/home/vendors', icon: 'Users' },
  { key: 'user_management', label: 'User Management', href: '/home/User_Management', icon: 'UserCog' },
  { key: 'device_provision', label: 'Device Provision', href: '/home/Device_Provision', icon: 'Cpu' },
  { key: 'alerts', label: 'Alerts', href: '/home/Alert', icon: 'Bell' },
  { key: 'reports', label: 'Reports', href: '/home/Report', icon: 'FileBarChart' },
  { key: 'logs', label: 'Logs', href: '/home/Logs', icon: 'ScrollText' },
  { key: 'tags', label: 'Tags', href: '/home/Tag', icon: 'Tag' },
  { key: 'templates', label: 'Templates', href: '/home/Template', icon: 'FileText' },
  { key: 'template_dashboard', label: 'Template Dashboards', href: '/home/TemplateDashboardPage', icon: 'FileText' },
  { key: 'mqtt', label: 'MQTT Data', href: '/home/MQTT', icon: 'Wifi' },
  { key: 'tickets', label: 'Tickets', href: '/home/Ticket', icon: 'Ticket' },
  { key: 'scheduling', label: 'Scheduling', href: '/home/Scheduling', icon: 'CalendarClock' },
  { key: 'subscription', label: 'Subscription', href: '/home/Subscription', icon: 'CreditCard' },
  { key: 'my_subscriptions', label: 'My Subscriptions', href: '/home/my-subscriptions', icon: 'CreditCard' },
  { key: 'server_integration', label: 'Server Integration', href: '/home/Server_Integration', icon: 'Server' },
  { key: 'factory_registry', label: 'Factory Registry', href: '/home/Factory_Registry', icon: 'Factory' },
  { key: 'addmass_rx', label: 'Addmass RX', href: '/home/Addmass_RX', icon: 'RadioTower' },
  { key: 'assign_device', label: 'Assign Device', href: '/home/Assign_Device', icon: 'Link2' },
  { key: 'role_permissions', label: 'Role Permissions', href: '/home/Role_Permissions', icon: 'ShieldCheck' },
  { key: 'settings', label: 'Settings', href: '/home/Settings', icon: 'Settings' },
  { key: 'profile', label: 'Profile', href: '/home/Profile', icon: 'User' },
]

/**
 * Get menu items config for a specific role
 */
export function getMenuConfigForRole(role: string): MenuItemConfig[] {
  const allowedKeys = getMenuItemsForRole(role)
  return ALL_MENU_ITEMS.filter(item => allowedKeys.includes(item.key))
}