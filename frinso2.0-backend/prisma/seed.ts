import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// ==================== ALL MODULES IN THE SYSTEM ====================
const MODULES = [
  { key: 'overview', name: 'Overview', description: 'Dashboard overview and statistics', icon: 'LayoutDashboard', href: '/home/overview', sortOrder: 1 },
  { key: 'organization', name: 'Organization', description: 'Organization management', icon: 'Building2', href: '/home/Organization_Management', sortOrder: 2 },
  { key: 'vendors', name: 'Vendors', description: 'Vendor management', icon: 'Users', href: '/home/vendors', sortOrder: 3 },
  { key: 'user_management', name: 'User Management', description: 'User accounts and profiles', icon: 'UserCog', href: '/home/User_Management', sortOrder: 4 },
  { key: 'device_provision', name: 'Device Provision', description: 'Device provisioning and setup', icon: 'Cpu', href: '/home/Device_Provision', sortOrder: 5 },
  { key: 'alerts', name: 'Alerts', description: 'Alert configuration and monitoring', icon: 'Bell', href: '/home/Alert', sortOrder: 6 },
  { key: 'reports', name: 'Reports', description: 'Report generation and analytics', icon: 'FileBarChart', href: '/home/Report', sortOrder: 7 },
  { key: 'logs', name: 'Logs', description: 'System and activity logs', icon: 'ScrollText', href: '/home/Logs', sortOrder: 8 },
  { key: 'tags', name: 'Tags', description: 'Tag management for categorization', icon: 'Tag', href: '/home/Tag', sortOrder: 9 },
  { key: 'templates', name: 'Templates', description: 'Device and report templates', icon: 'FileText', href: '/home/Template', sortOrder: 10 },
  { key: 'template_dashboard', name: 'Dashboards', description: 'Dashboard templates', icon: 'LayoutGrid', href: '/home/DashboardPage', sortOrder: 11 },
  { key: 'mqtt', name: 'MQTT Data', description: 'MQTT console and data', icon: 'Wifi', href: '/home/MQTT', sortOrder: 12 },
  { key: 'tickets', name: 'Tickets', description: 'Support ticket management', icon: 'Ticket', href: '/home/Ticket', sortOrder: 13 },
  { key: 'scheduling', name: 'Scheduling', description: 'Schedule management', icon: 'CalendarClock', href: '/home/Scheduling', sortOrder: 14 },
  { key: 'subscription', name: 'Subscription', description: 'Subscription management (Admin)', icon: 'CreditCard', href: '/home/Subscription', sortOrder: 15 },
  { key: 'my_subscriptions', name: 'My Subscriptions', description: 'Personal subscriptions', icon: 'CreditCard', href: '/home/my_subscriptions', sortOrder: 16 },
  { key: 'server_integration', name: 'Server Integration', description: 'Third-party server integration', icon: 'Server', href: '/home/Server_Integration', sortOrder: 17 },
  { key: 'factory_registry', name: 'Factory Registry', description: 'Factory device registry', icon: 'Factory', href: '/home/Factory_Registry', sortOrder: 18 },
  { key: 'addmass_rx', name: 'Addmass RX', description: 'Addmass RX management', icon: 'RadioTower', href: '/home/Addmass_RX', sortOrder: 19 },
  { key: 'assign_device', name: 'Assign Device', description: 'Device assignment', icon: 'Link2', href: '/home/Assign_Device', sortOrder: 20 },
  { key: 'role_permissions', name: 'Role Permissions', description: 'Manage roles and permissions', icon: 'ShieldCheck', href: '/home/Role_Permissions', sortOrder: 21 },
  { key: 'notifications', name: 'Notifications', description: 'Notification settings', icon: 'BellRing', href: '/home/Notifications', sortOrder: 22 },
  { key: 'help', name: 'Help', description: 'Help and documentation', icon: 'HelpCircle', href: '/home/Help', sortOrder: 23 },
  { key: 'contact', name: 'Contact', description: 'Contact management', icon: 'Phone', href: '/home/Contact', sortOrder: 24 },
  { key: 'settings', name: 'Settings', description: 'System settings', icon: 'Settings', href: '/home/Settings', sortOrder: 25 },
  { key: 'profile', name: 'Profile', description: 'User profile management', icon: 'User', href: '/home/Profile', sortOrder: 26 },
]

// ==================== DEFAULT SYSTEM ROLES ====================
const DEFAULT_ROLES = [
  {
    name: 'SUPER_ADMIN',
    displayName: 'Super Admin',
    description: 'Full system access with all permissions',
    dashboardType: 'SUPER_ADMIN_DASHBOARD',
    accessLevel: 'SUPER_ADMIN',
    isSystem: true,
    permissions: MODULES.map(m => ({
      moduleKey: m.key,
      canMenu: true,
      canCreate: true,
      canView: true,
      canEdit: true,
      canDelete: true,
    })),
  },
  {
    name: 'SUB_ADMIN',
    displayName: 'Sub Admin',
    description: 'Administrative access without subscription management',
    dashboardType: 'SUB_ADMIN_DASHBOARD',
    accessLevel: 'SUB_ADMIN',
    isSystem: true,
    permissions: [
      { moduleKey: 'overview', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'organization', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'vendors', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'user_management', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'device_provision', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'alerts', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'reports', canMenu: true, canCreate: true, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'logs', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'tags', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'templates', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'template_dashboard', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'mqtt', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'tickets', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'scheduling', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'subscription', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'my_subscriptions', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'server_integration', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'factory_registry', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'addmass_rx', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'assign_device', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'role_permissions', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'notifications', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'help', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'contact', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'settings', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'profile', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
    ],
  },
  {
    name: 'ORGANIZATION',
    displayName: 'Organization',
    description: 'Organization level access for managing their own resources',
    dashboardType: 'ORGANIZATION_DASHBOARD',
    accessLevel: 'ORGANIZATION',
    isSystem: true,
    permissions: [
      { moduleKey: 'overview', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'organization', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'vendors', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'user_management', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'device_provision', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'alerts', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'reports', canMenu: true, canCreate: true, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'logs', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'tags', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'templates', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'template_dashboard', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'mqtt', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'tickets', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'scheduling', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'subscription', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'my_subscriptions', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'server_integration', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'factory_registry', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'addmass_rx', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'assign_device', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'role_permissions', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'notifications', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'help', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'contact', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'settings', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'profile', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
    ],
  },
  {
    name: 'VENDOR',
    displayName: 'Vendor',
    description: 'Vendor level access for managing vendor resources',
    dashboardType: 'VENDOR_DASHBOARD',
    accessLevel: 'VENDOR',
    isSystem: true,
    permissions: [
      { moduleKey: 'overview', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'organization', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'vendors', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'user_management', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'device_provision', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'alerts', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: true },
      { moduleKey: 'reports', canMenu: true, canCreate: true, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'logs', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'tags', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'templates', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'template_dashboard', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'mqtt', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'tickets', canMenu: true, canCreate: true, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'scheduling', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'subscription', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'my_subscriptions', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'server_integration', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'factory_registry', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'addmass_rx', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'assign_device', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'role_permissions', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'notifications', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'help', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'contact', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'settings', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'profile', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
    ],
  },
  {
    name: 'END_USER',
    displayName: 'End User',
    description: 'End user with limited access to assigned devices',
    dashboardType: 'END_USER_DASHBOARD',
    accessLevel: 'END_USER',
    isSystem: true,
    permissions: [
      { moduleKey: 'overview', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'organization', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'vendors', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'user_management', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'device_provision', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'alerts', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'reports', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'logs', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'tags', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'templates', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'template_dashboard', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'mqtt', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'tickets', canMenu: true, canCreate: true, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'scheduling', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'subscription', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'my_subscriptions', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'server_integration', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'factory_registry', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'addmass_rx', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'assign_device', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'role_permissions', canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false },
      { moduleKey: 'notifications', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'help', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'contact', canMenu: true, canCreate: false, canView: true, canEdit: false, canDelete: false },
      { moduleKey: 'settings', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
      { moduleKey: 'profile', canMenu: true, canCreate: false, canView: true, canEdit: true, canDelete: false },
    ],
  },
]

async function main() {
  console.log('🌱 Starting database seed...')

  /* ===================== USERS (EXISTING – DO NOT TOUCH) ===================== */
  const email = 'services@frinsotech.com'

  await prisma.user.upsert({
    where: { email_role: { email, role: 'SUPER_ADMIN' } },
    update: {},
    create: {
      email,
      password: await bcrypt.hash('dev@admin#2026', 10),
      role: 'SUPER_ADMIN',
    },
  })

  await prisma.user.upsert({
    where: { email_role: { email, role: 'ADMIN' } },
    update: {},
    create: {
      email,
      password: await bcrypt.hash('dev@admin#2025', 10),
      role: 'ADMIN',
    },
  })

  /* ===================== SOLUTIONS (EXISTING – DO NOT TOUCH) ===================== */
  await prisma.solution.upsert({
    where: { key: 'water' },
    update: {},
    create: {
      key: 'water',
      name: 'Water Monitoring',
      parameters: {
        create: [
          { name: 'Flow', unit: 'm3/hr', dataType: 'float32', rawSource: 'RAW_83', scaling: 1 },
          { name: 'Totalizer', unit: 'm3', dataType: 'uint32', rawSource: 'RAW_84', scaling: 1 },
          { name: 'Totalizer 1', unit: 'm3', dataType: 'uint32', rawSource: 'RAW_85', scaling: 1 },
          { name: 'Totalizer 2', unit: 'm3', dataType: 'uint32', rawSource: 'RAW_86', scaling: 1 },
          { name: 'Level', unit: 'm', dataType: 'float32', rawSource: 'RAW_87', scaling: 1 },
          { name: 'PV01', unit: '-', dataType: 'uint16', rawSource: 'RAW_88', scaling: 1 },
          { name: 'Inst_flow_rate', unit: 'm3/hr', dataType: 'float32', rawSource: 'RAW_89', scaling: 1 },
          { name: 'Pos_Cumu_Flow_Int', unit: 'm3', dataType: 'uint32', rawSource: 'RAW_90', scaling: 1 },
          { name: 'Pos_Cumu_Flow_Dec', unit: 'm3', dataType: 'uint32', rawSource: 'RAW_91', scaling: 1 },
          { name: 'Forword_total_flow', unit: 'm3', dataType: 'uint32', rawSource: 'RAW_92', scaling: 1 },
        ],
      },
    },
  })

  await prisma.solution.upsert({
    where: { key: 'effluent' },
    update: {},
    create: {
      key: 'effluent',
      name: 'Effluent Monitoring',
      parameters: {
        create: [
          { name: 'BOD', unit: 'mg/L', dataType: 'float32', rawSource: 'RAW_12', scaling: 1 },
          { name: 'COD', unit: 'mg/L', dataType: 'float32', rawSource: 'RAW_13', scaling: 1 },
          { name: 'TSS', unit: 'mg/L', dataType: 'float32', rawSource: 'RAW_14', scaling: 1 },
        ],
      },
    },
  })

  await prisma.solution.upsert({
    where: { key: 'energy' },
    update: {},
    create: {
      key: 'energy',
      name: 'Energy Monitoring',
      parameters: {
        create: [
          { name: 'Voltage', unit: 'V', dataType: 'float32', rawSource: 'RAW_21', scaling: 1 },
          { name: 'Current', unit: 'A', dataType: 'float32', rawSource: 'RAW_22', scaling: 1 },
        ],
      },
    },
  })

  /* ===================== MODULES (NEW) ===================== */
  console.log('📦 Creating modules...')
  for (const module of MODULES) {
    await prisma.module.upsert({
      where: { key: module.key },
      update: {
        name: module.name,
        description: module.description,
        icon: module.icon,
        href: module.href,
        sortOrder: module.sortOrder,
      },
      create: module,
    })
  }
  console.log(`✅ Created ${MODULES.length} modules`)

  /* ===================== CUSTOM ROLES WITH PERMISSIONS (NEW) ===================== */
  console.log('🔐 Creating default roles with permissions...')

  for (const roleData of DEFAULT_ROLES) {
    const { permissions, ...roleInfo } = roleData

    // Create or update role
    const role = await prisma.customRole.upsert({
      where: { name: roleInfo.name },
      update: {
        displayName: roleInfo.displayName,
        description: roleInfo.description,
        dashboardType: roleInfo.dashboardType,
        accessLevel: roleInfo.accessLevel,
        isSystem: roleInfo.isSystem,
      },
      create: roleInfo,
    })

    // Create permissions for this role
    for (const perm of permissions) {
      const module = await prisma.module.findUnique({
        where: { key: perm.moduleKey },
      })

      if (module) {
        await prisma.rolePermission.upsert({
          where: {
            roleId_moduleId: {
              roleId: role.id,
              moduleId: module.id,
            },
          },
          update: {
            canMenu: perm.canMenu,
            canCreate: perm.canCreate,
            canView: perm.canView,
            canEdit: perm.canEdit,
            canDelete: perm.canDelete,
          },
          create: {
            roleId: role.id,
            moduleId: module.id,
            canMenu: perm.canMenu,
            canCreate: perm.canCreate,
            canView: perm.canView,
            canEdit: perm.canEdit,
            canDelete: perm.canDelete,
          },
        })
      }
    }

    console.log(`  ✅ Created role: ${role.displayName} with ${permissions.length} permissions`)
  }

  console.log('🎉 Database seed completed!')
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })