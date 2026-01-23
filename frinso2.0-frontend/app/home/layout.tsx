// app/home/layout.tsx
'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Building2,
  Users,
  UserCog,
  Cpu,
  Bell,
  FileBarChart,
  ScrollText,
  Tag,
  FileText,
  Wifi,
  Ticket,
  CalendarClock,
  CreditCard,
  Server,
  Factory,
  RadioTower,
  Link2,
  ShieldCheck,
  ChevronDown,
  ChevronLeft,
  LogOut,
  KeyRound,
  Menu,
  HelpCircle,
  Settings,
  User,
  X,
  AlertCircle,
  Clock,
  LucideIcon,
} from 'lucide-react'

import ChangePasswordModal from '../components/ChangePasswordModal'

// ==================== RBAC PERMISSIONS (INLINE) ====================

type MenuItemKey = 
  | 'overview' | 'organization' | 'vendors' | 'user_management' | 'device_provision'
  | 'alerts' | 'reports' | 'logs' | 'tags' | 'templates' | 'template_dashboard'
  | 'mqtt' | 'tickets' | 'scheduling' | 'subscription' | 'my_subscriptions'
  | 'server_integration' | 'factory_registry' | 'addmass_rx' | 'assign_device'
  | 'role_permissions' | 'settings' | 'profile'

interface MenuItemConfig {
  key: MenuItemKey
  label: string
  href: string
  icon: string
}

interface RolePermissions {
  menuItems: MenuItemKey[]
}

const ROLE_PERMISSIONS: Record<string, RolePermissions> = {
  // SUPER_ADMIN - Full Access
  SUPER_ADMIN: {
    menuItems: [
      'overview', 'organization', 'vendors', 'user_management', 'device_provision',
      'alerts', 'reports', 'logs', 'tags', 'templates', 'template_dashboard',
      'mqtt', 'tickets', 'scheduling', 'subscription', 'my_subscriptions',
      'server_integration', 'factory_registry', 'addmass_rx', 'assign_device',
      'role_permissions', 'settings', 'profile'
    ]
  },
  // ADMIN - Almost Full Access
  ADMIN: {
    menuItems: [
      'overview', 'organization', 'vendors', 'user_management', 'device_provision',
      'alerts', 'reports', 'logs', 'tags', 'templates', 
      'mqtt', 'tickets', 'scheduling', 'subscription',
      'server_integration', 'factory_registry', 'addmass_rx', 'assign_device',
      'settings', 'profile'
    ]
  },
  // SUB_ADMIN - No Subscription access
  SUB_ADMIN: {
    menuItems: [
      'overview', 'organization', 'vendors', 'user_management', 'device_provision',
      'alerts', 'reports', 'logs', 'tags', 'templates', 
      'mqtt', 'tickets', 'scheduling',
      'server_integration', 'factory_registry', 'addmass_rx', 'assign_device',
      'settings', 'profile'
    ]
  },
  // ORGANIZATION - Manage own organization
  ORGANIZATION: {
    menuItems: [
      'overview',  'device_provision',
      'alerts', 'reports',  'tickets',
       'my_subscriptions', 'settings', 'profile'
    ]
  },
  // VENDOR - Manage own vendor devices
  VENDOR: {
    menuItems: [
      'overview',  'device_provision', 'alerts',
      'reports',  'tickets', 'my_subscriptions', 'settings', 'profile'
    ]
  },
  // END_USER - Limited access to assigned devices
  END_USER: {
    menuItems: [
      'overview', 'device_provision', 'alerts', 'reports','tickets', 'my_subscriptions','settings', 'profile'
    ]
  },
  // DEFAULT - Minimal access
  DEFAULT: {
    menuItems: ['overview', 'profile']
  }
}

const ALL_MENU_ITEMS: MenuItemConfig[] = [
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

function getMenuConfigForRole(role: string): MenuItemConfig[] {
  const permissions = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.DEFAULT
  return ALL_MENU_ITEMS.filter(item => permissions.menuItems.includes(item.key))
}

function canAccessMenu(role: string, menuItem: MenuItemKey): boolean {
  const permissions = ROLE_PERMISSIONS[role] || ROLE_PERMISSIONS.DEFAULT
  return permissions.menuItems.includes(menuItem)
}

/* ================= ICON MAP ================= */
const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Building2,
  Users,
  UserCog,
  Cpu,
  Bell,
  FileBarChart,
  ScrollText,
  Tag,
  FileText,
  Wifi,
  Ticket,
  CalendarClock,
  CreditCard,
  Server,
  Factory,
  RadioTower,
  Link2,
  ShieldCheck,
  Settings,
  User,
}

/* ================= TYPES ================= */
interface AuthUser {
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

interface SubscriptionNotification {
  id: number
  subscriptionNumber: string
  name: string
  amount: number
  dueDate: string
  paymentStatus: 'PENDING' | 'OVERDUE' | 'CANCELLED'
  type: 'Organization' | 'Vendor' | 'Device'
}

/* ---------------- PAGE TITLE MAP ---------------- */
const PAGE_TITLES: Record<string, string> = {
  overview: 'Overview',
  vendors: 'Vendors',
  Organization_Management: 'Organization Management',
  User_Management: 'User Management',
  Device_Provision: 'Device Provision',
  Alert: 'Alerts',
  Report: 'Reports',
  Logs: 'Logs',
  Tag: 'Tags',
  Template: 'Templates',
  MQTT: 'MQTT Data',
  Ticket: 'Tickets',
  Scheduling: 'Scheduling',
  Subscription: 'Subscription',
  Server_Integration: 'Server Integration',
  Factory_Registry: 'Factory Registry',
  Addmass_RX: 'Addmass RX',
  Assign_Device: 'Assign Device',
  Role_Permissions: 'Role Permissions',
  TemplateDashboardPage: 'Template Dashboard',
  'my-subscriptions': 'My Subscriptions',
  Settings: 'Settings',
  Profile: 'Profile'
}

type OpenMenu = 'profile' | 'notifications' | null

export default function HomeLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const currentRoute = pathname || ''
  const currentKey = currentRoute.split('/').pop() || 'overview'
  const pageTitle = PAGE_TITLES[currentKey] || 'Dashboard'

  // ========== AUTH STATE ==========
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null)
  const [openChangePassword, setOpenChangePassword] = useState(false)
  const [subscriptionNotifications, setSubscriptionNotifications] = useState<SubscriptionNotification[]>([])
  const [loadingNotifications, setLoadingNotifications] = useState(true)

  const [tooltip, setTooltip] = useState<{
    text: string
    top: number
    left: number
  } | null>(null)

  const headerRef = useRef<HTMLDivElement>(null)

  /* ========== FETCH CURRENT USER ========== */
  useEffect(() => {
    const fetchCurrentUser = async () => {
      setAuthLoading(true)
      try {
        const res = await fetch('http://localhost:3000/api/auth/me', {
          credentials: 'include'
        })
        const data = await res.json()
        
        if (data.success && data.user) {
          setCurrentUser(data.user)
          localStorage.setItem('user', JSON.stringify(data.user))
        } else {
          // Fallback to localStorage
          const storedUser = localStorage.getItem('user')
          if (storedUser) {
            setCurrentUser(JSON.parse(storedUser))
          }
        }
      } catch (error) {
        console.error('Failed to fetch user:', error)
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
          setCurrentUser(JSON.parse(storedUser))
        }
      } finally {
        setAuthLoading(false)
      }
    }

    fetchCurrentUser()
  }, [])

  /* ========== GET MENU ITEMS BASED ON ROLE ========== */
  const menuItems = currentUser 
    ? getMenuConfigForRole(currentUser.role) 
    : []

  /* ========== FETCH SUBSCRIPTION NOTIFICATIONS ========== */
  useEffect(() => {
    const fetchSubscriptionNotifications = async () => {
      try {
        setLoadingNotifications(true)
        const res = await fetch('http://localhost:3000/api/subscriptions')
        const data = await res.json()
        
        if (data.subscriptions) {
          const notifications = data.subscriptions
            .filter(
              (sub: any) => sub.paymentStatus === 'PENDING' || sub.paymentStatus === 'OVERDUE'
            )
            .map((sub: any) => ({
              id: sub.id,
              subscriptionNumber: sub.subscriptionNumber,
              name: sub.name,
              amount: sub.amount,
              dueDate: sub.dueDate || sub.endDate,
              paymentStatus: sub.paymentStatus,
              type: sub.type
            }))
          
          setSubscriptionNotifications(notifications)
        }
      } catch (error) {
        console.error('Failed to fetch subscription notifications:', error)
      } finally {
        setLoadingNotifications(false)
      }
    }

    fetchSubscriptionNotifications()
    const interval = setInterval(fetchSubscriptionNotifications, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  /* ---------- INLINE STYLES ---------- */
  const styles = `
    @keyframes slideIn {
      from { opacity: 0; transform: translateX(-20px); }
      to { opacity: 1; transform: translateX(0); }
    }
    @keyframes fadeIn {
      from { opacity: 0; }
      to { opacity: 1; }
    }
    @keyframes scaleIn {
      from { opacity: 0; transform: scale(0.95); }
      to { opacity: 1; transform: scale(1); }
    }
    @keyframes pulse {
      0%, 100% { opacity: 1; }
      50% { opacity: 0.5; }
    }
    .animate-slideIn { animation: slideIn 0.3s ease-out; }
    .animate-fadeIn { animation: fadeIn 0.2s ease-out; }
    .animate-scaleIn { animation: scaleIn 0.2s ease-out; }
    .animate-pulse { animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite; }
    .custom-scrollbar::-webkit-scrollbar { width: 6px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 3px; }
    .custom-scrollbar::-webkit-scrollbar-thumb:hover { background: #94a3b8; }
  `

  /* ---------- OUTSIDE CLICK ---------- */
  useEffect(() => {
    function handleOutside(e: MouseEvent) {
      if (!headerRef.current?.contains(e.target as Node)) {
        setOpenMenu(null)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [])

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' })
    } catch (e) {}
    localStorage.removeItem('user')
    localStorage.removeItem('userRole')
    window.location.href = '/'
  }

  const unreadCount = subscriptionNotifications.length

  // Get role badge color
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'SUPER_ADMIN': return 'bg-red-100 text-red-700'
      case 'SUB_ADMIN': return 'bg-orange-100 text-orange-700'
      case 'ORGANIZATION': return 'bg-blue-100 text-blue-700'
      case 'VENDOR': return 'bg-purple-100 text-purple-700'
      case 'END_USER': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  // Loading state
  if (authLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-gray-300 border-t-blue-500 rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    )
  }

  // Not logged in
  if (!currentUser) {
    return (
      <div className="flex h-screen items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        <div className="text-center bg-white p-8 rounded-2xl shadow-xl">
          <AlertCircle className="w-16 h-16 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-800 mb-2">Not Logged In</h2>
          <p className="text-gray-600 mb-6">Please login to continue</p>
          <Link
            href="/"
            className="inline-block px-6 py-3 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold rounded-lg"
          >
            Go to Login
          </Link>
        </div>
      </div>
    )
  }

  return (
    <>
      <style jsx global>{styles}</style>
      
      <div className="flex h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-indigo-50">
        {/* ================= SIDEBAR ================= */}
        <aside
          className={`bg-white border-r border-gray-200 flex flex-col shadow-lg
          transition-all duration-300 ease-in-out
          ${sidebarOpen ? 'w-72' : 'w-20'}`}
        >
          {/* LOGO / TOGGLE */}
          <div className={`border-b border-gray-200 flex items-center justify-between ${sidebarOpen ? 'px-6 py-5' : 'px-4 py-5'}`}>
            {sidebarOpen ? (
              <>
                <Image src="/frinso-logo.svg" alt="Frinso" width={120} height={36} priority />
                <button
                  onClick={() => setSidebarOpen(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <ChevronLeft size={20} className="text-gray-600" />
                </button>
              </>
            ) : (
              <button
                onClick={() => setSidebarOpen(true)}
                className="mx-auto p-2 rounded-lg hover:bg-gray-100 transition-colors"
              >
                <Menu size={24} className="text-gray-600" />
              </button>
            )}
          </div>

          {/* NAVIGATION - Role Based */}
          <nav className="flex-1 overflow-y-auto custom-scrollbar px-3 py-4 space-y-1">
            {menuItems.map((item: MenuItemConfig) => {
              const IconComponent = ICON_MAP[item.icon] || LayoutDashboard
              return (
                <SidebarItem
                  key={item.key}
                  icon={IconComponent}
                  label={item.label}
                  href={item.href}
                  collapsed={!sidebarOpen}
                  active={currentRoute === item.href}
                  setTooltip={setTooltip}
                />
              )
            })}
          </nav>

          {/* BOTTOM USER SECTION */}
          <div className="border-t border-gray-200 p-4">
            {sidebarOpen ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 px-3 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg">
                  <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold shadow-md">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{currentUser.name}</p>
                    <p className="text-xs text-gray-500 truncate">{currentUser.email}</p>
                    <span className={`inline-block mt-1 text-xs font-semibold px-2 py-0.5 rounded ${getRoleBadgeColor(currentUser.role)}`}>
                      {currentUser.role}
                    </span>
                  </div>
                </div>
                
                <button
                  onClick={handleLogout}
                  className="flex items-center justify-center gap-2 w-full px-4 py-2.5 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-lg transition-colors"
                >
                  <LogOut size={18} />
                  Logout
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogout}
                className="w-full p-2.5 rounded-lg hover:bg-red-50 transition-colors group"
                title="Logout"
              >
                <LogOut size={20} className="text-red-600 mx-auto" />
              </button>
            )}
          </div>
        </aside>

        {/* ================= MAIN CONTENT ================= */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {/* HEADER */}
          <header
            ref={headerRef}
            className="bg-white border-b border-gray-200 shadow-sm px-6 py-4 flex items-center gap-4 z-40"
          >
            {/* Page Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                <LayoutDashboard size={20} className="text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-800">{pageTitle}</h1>
                <p className="text-xs text-gray-500">Manage your {pageTitle.toLowerCase()}</p>
              </div>
            </div>

            {/* Right Side Actions */}
            <div className="ml-auto flex items-center gap-3">
              {/* Role Badge */}
              <span className={`hidden md:inline-block text-xs font-bold px-3 py-1.5 rounded-full ${getRoleBadgeColor(currentUser.role)}`}>
                {currentUser.role}
              </span>

              {/* Help Button */}
              <button className="p-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors group">
                <HelpCircle size={20} className="text-gray-600 group-hover:text-blue-600 transition-colors" />
              </button>

              {/* Notifications Bell */}
              <div className="relative">
                <button
                  onClick={() => setOpenMenu(openMenu === 'notifications' ? null : 'notifications')}
                  className="relative p-2.5 rounded-lg bg-gray-50 hover:bg-gray-100 transition-colors group"
                >
                  <Bell size={20} className={`${unreadCount > 0 ? 'text-red-600' : 'text-gray-600'} transition-colors`} />
                  {unreadCount > 0 && (
                    <span className="absolute top-1.5 right-1.5 w-5 h-5 bg-red-500 text-white text-xs font-bold rounded-full flex items-center justify-center ring-2 ring-white animate-pulse">
                      {unreadCount > 9 ? '9+' : unreadCount}
                    </span>
                  )}
                </button>

                {openMenu === 'notifications' && (
                  <div className="absolute right-0 mt-2 w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 animate-scaleIn max-h-[600px] overflow-hidden flex flex-col">
                    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-200 bg-gradient-to-r from-red-50 to-orange-50">
                      <div>
                        <h3 className="font-semibold text-gray-800">Payment Alerts</h3>
                        <p className="text-xs text-gray-500 mt-0.5">{unreadCount} pending/overdue</p>
                      </div>
                      <button onClick={() => setOpenMenu(null)} className="p-1 hover:bg-gray-100 rounded">
                        <X size={16} className="text-gray-500" />
                      </button>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto custom-scrollbar">
                      {loadingNotifications ? (
                        <div className="p-4 text-center">
                          <div className="inline-block w-6 h-6 border-3 border-gray-300 border-t-blue-500 rounded-full animate-spin" />
                        </div>
                      ) : unreadCount === 0 ? (
                        <div className="p-6 text-center">
                          <p className="text-gray-600 font-medium">All payments are up to date</p>
                        </div>
                      ) : (
                        <div className="space-y-2 p-3">
                          {subscriptionNotifications.map((notification) => (
                            <SubscriptionNotificationItem
                              key={notification.id}
                              notification={notification}
                              onClose={() => setOpenMenu(null)}
                            />
                          ))}
                        </div>
                      )}
                    </div>

                    {unreadCount > 0 && (
                      <div className="border-t border-gray-200 px-4 py-3 bg-gray-50">
                        <Link
                          href="/home/Subscription"
                          onClick={() => setOpenMenu(null)}
                          className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          View all subscriptions →
                        </Link>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Profile Menu */}
              <div className="relative">
                <button
                  onClick={() => setOpenMenu(openMenu === 'profile' ? null : 'profile')}
                  className="flex items-center gap-3 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-semibold shadow-md">
                    {currentUser.name.charAt(0)}
                  </div>
                  <div className="hidden lg:block text-left">
                    <p className="text-sm font-semibold text-gray-800">{currentUser.name}</p>
                    <p className="text-xs text-gray-500">{currentUser.role}</p>
                  </div>
                  <ChevronDown size={16} className={`text-gray-500 transition-transform ${openMenu === 'profile' ? 'rotate-180' : ''}`} />
                </button>

                {openMenu === 'profile' && (
                  <div className="absolute right-0 mt-2 w-56 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 animate-scaleIn">
                    <div className="px-4 py-3 border-b border-gray-200">
                      <p className="font-semibold text-gray-800">{currentUser.name}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{currentUser.email}</p>
                      <span className={`inline-block mt-2 text-xs font-bold px-2 py-1 rounded ${getRoleBadgeColor(currentUser.role)}`}>
                        {currentUser.role}
                      </span>
                    </div>

                    <div className="py-2">
                      {canAccessMenu(currentUser.role, 'profile') && (
                        <DropdownItem 
                          icon={User} 
                          label="Profile" 
                          onClick={() => {
                            window.location.href = '/home/Profile'
                            setOpenMenu(null)
                          }} 
                        />
                      )}
                      {canAccessMenu(currentUser.role, 'settings') && (
                        <DropdownItem 
                          icon={Settings} 
                          label="Settings" 
                          onClick={() => {
                            window.location.href = '/home/Settings'
                            setOpenMenu(null)
                          }} 
                        />
                      )}
                      <DropdownItem icon={KeyRound} label="Change Password" onClick={() => {
                        setOpenChangePassword(true)
                        setOpenMenu(null)
                      }} />
                    </div>

                    <div className="border-t border-gray-200 py-2">
                      <DropdownItem icon={LogOut} label="Logout" onClick={handleLogout} danger />
                    </div>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* MAIN CONTENT AREA */}
          <div className="flex-1 overflow-auto custom-scrollbar p-6">
            <div className="animate-fadeIn">
              {children}
            </div>
          </div>
        </main>

        {/* TOOLTIP */}
        {tooltip && (
          <div
            className="fixed z-[9999] bg-gray-900 text-white text-xs font-medium px-3 py-2 rounded-lg shadow-xl pointer-events-none animate-fadeIn"
            style={{ top: tooltip.top, left: tooltip.left, transform: 'translateY(-50%)' }}
          >
            {tooltip.text}
            <div className="absolute right-full top-1/2 -translate-y-1/2 border-4 border-transparent border-r-gray-900" />
          </div>
        )}

        {/* CHANGE PASSWORD MODAL */}
        {openChangePassword && (
          <ChangePasswordModal onClose={() => setOpenChangePassword(false)} />
        )}
      </div>
    </>
  )
}

/* ================= COMPONENTS ================= */

function SidebarItem({
  icon: Icon,
  label,
  href,
  collapsed,
  active,
  setTooltip,
}: {
  icon: LucideIcon
  label: string
  href: string
  collapsed: boolean
  active: boolean
  setTooltip: (tooltip: { text: string; top: number; left: number } | null) => void
}) {
  return (
    <Link
      href={href}
      onMouseEnter={(e) => {
        if (!collapsed) return
        const rect = e.currentTarget.getBoundingClientRect()
        setTooltip({
          text: label,
          top: rect.top + rect.height / 2,
          left: rect.right + 12,
        })
      }}
      onMouseLeave={() => setTooltip(null)}
      className={`group flex items-center px-3 py-2.5 rounded-lg transition-all duration-200
      ${collapsed ? 'justify-center' : 'gap-3'}
      ${active
        ? 'bg-gradient-to-r from-blue-500 to-indigo-600 text-white shadow-md'
        : 'text-gray-700 hover:bg-gray-100'
      }`}
    >
      <Icon size={20} className={!active ? 'group-hover:scale-110 transition-transform' : ''} />
      {!collapsed && (
        <span className={`text-sm font-medium ${active ? 'font-semibold' : ''}`}>
          {label}
        </span>
      )}
      {active && !collapsed && (
        <div className="ml-auto w-1.5 h-1.5 rounded-full bg-white" />
      )}
    </Link>
  )
}

function DropdownItem({ icon: Icon, label, onClick, danger = false }: {
  icon: LucideIcon
  label: string
  onClick: () => void
  danger?: boolean
}) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-3 px-4 py-2.5 text-sm transition-colors
      ${danger ? 'text-red-600 hover:bg-red-50' : 'text-gray-700 hover:bg-gray-50'}`}
    >
      <Icon size={18} />
      <span className="font-medium">{label}</span>
    </button>
  )
}

function SubscriptionNotificationItem({ notification, onClose }: { notification: SubscriptionNotification; onClose: () => void }) {
  const isOverdue = notification.paymentStatus === 'OVERDUE'
  
  return (
    <Link
      href="/home/Subscription"
      onClick={onClose}
      className={`block p-3 rounded-lg border-2 ${isOverdue ? 'bg-red-50 border-red-200' : 'bg-yellow-50 border-yellow-200'} hover:shadow-md transition-all cursor-pointer`}
    >
      <div className="flex items-start gap-3">
        <span className="text-lg flex-shrink-0">{isOverdue ? '⚠️' : '⏰'}</span>
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-2 mb-1">
            <div>
              <p className="font-semibold text-gray-800 text-sm">{notification.name}</p>
              <p className="text-xs text-gray-600">{notification.subscriptionNumber}</p>
            </div>
            <span className={`text-xs font-bold px-2 py-1 rounded-full flex-shrink-0 ${isOverdue ? 'bg-red-200 text-red-800' : 'bg-yellow-200 text-yellow-800'}`}>
              {notification.paymentStatus}
            </span>
          </div>
          <div className="flex items-center justify-between mt-2">
            <div className="text-xs text-gray-600">
              <p>Amount: <span className="font-semibold text-gray-800">₹{notification.amount.toLocaleString('en-IN')}</span></p>
              <p>Due: <span className="font-semibold">{new Date(notification.dueDate).toLocaleDateString('en-IN')}</span></p>
            </div>
            <span className="text-xs font-medium px-2 py-1 bg-blue-100 text-blue-700 rounded">
              {notification.type}
            </span>
          </div>
        </div>
      </div>
    </Link>
  )
}