'use client'

import { useState, useEffect, useCallback } from 'react'
import {
  Search, Plus, Download, Edit2, Trash2, Eye, X, Check, ChevronDown, Shield, Users,
  Loader2, AlertCircle, CheckCircle2, Info, Copy, RotateCcw, Filter, Lock, Unlock,
  Save, RefreshCw, UserPlus, UserMinus, UserCheck,
} from 'lucide-react'

// ==================== TYPES ====================
interface Permission {
  id?: number
  moduleId: number
  moduleKey: string
  moduleName: string
  moduleIcon?: string
  moduleHref?: string
  canMenu: boolean
  canCreate: boolean
  canView: boolean
  canEdit: boolean
  canDelete: boolean
}

interface Role {
  id: number
  name: string
  displayName: string
  description: string
  dashboardType: string
  accessLevel: string
  isSystem: boolean
  isActive: boolean
  usersCount: number
  createdAt: string
  updatedAt: string
  permissions: Permission[]
}

interface Module {
  id: number
  key: string
  name: string
  description?: string
  icon?: string
  href?: string
  sortOrder: number
}

interface AppUser {
  id: number
  name: string
  email: string
  contactNumber: string
  baseRole: string
  isActive: boolean
  organizationId: number | null
  organizationName: string | null
  vendorId: number | null
  vendorName: string | null
  customRoleId: number | null
  customRoleName?: string | null
}

interface Toast {
  id: string
  type: 'success' | 'error' | 'info' | 'warning'
  message: string
}

// ==================== CONSTANTS ====================
const DASHBOARD_TYPES = [
  { id: 'SUPER_ADMIN_DASHBOARD', name: 'Super Admin Dashboard' },
  { id: 'SUB_ADMIN_DASHBOARD', name: 'Sub Admin Dashboard' },
  { id: 'ORGANIZATION_DASHBOARD', name: 'Organization Dashboard' },
  { id: 'VENDOR_DASHBOARD', name: 'Vendor Dashboard' },
  { id: 'END_USER_DASHBOARD', name: 'End User Dashboard' },
]

const ACCESS_LEVELS = [
  { id: 'SUPER_ADMIN', name: 'Super Admin' },
  { id: 'SUB_ADMIN', name: 'Sub Admin' },
  { id: 'ORGANIZATION', name: 'Organization' },
  { id: 'VENDOR', name: 'Vendor' },
  { id: 'END_USER', name: 'End User' },
]

// ==================== TOAST CONTAINER ====================
function ToastContainer({ toasts, removeToast }: { toasts: Toast[]; removeToast: (id: string) => void }) {
  return (
    <div className="fixed top-4 right-4 z-[100] flex flex-col gap-2">
      {toasts.map((toast) => (
        <div key={toast.id} className={`flex items-center gap-3 px-4 py-3 rounded-xl shadow-2xl min-w-[320px] border animate-slideIn ${
          toast.type === 'success' ? 'bg-emerald-500 text-white border-emerald-400' :
          toast.type === 'error' ? 'bg-red-500 text-white border-red-400' :
          toast.type === 'warning' ? 'bg-amber-500 text-white border-amber-400' :
          'bg-blue-500 text-white border-blue-400'
        }`}>
          {toast.type === 'success' && <CheckCircle2 size={22} />}
          {toast.type === 'error' && <AlertCircle size={22} />}
          {toast.type === 'warning' && <AlertCircle size={22} />}
          {toast.type === 'info' && <Info size={22} />}
          <span className="flex-1 font-medium">{toast.message}</span>
          <button onClick={() => removeToast(toast.id)} className="p-1 hover:bg-white/20 rounded-lg">
            <X size={18} />
          </button>
        </div>
      ))}
    </div>
  )
}

// ==================== MAIN COMPONENT ====================
export default function RolePermissionsPage() {
  const [roles, setRoles] = useState<Role[]>([])
  const [modules, setModules] = useState<Module[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [filterAccessLevel, setFilterAccessLevel] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [toasts, setToasts] = useState<Toast[]>([])
  
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showEditModal, setShowEditModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showDeleteModal, setShowDeleteModal] = useState(false)
  const [showUsersModal, setShowUsersModal] = useState(false)
  const [selectedRole, setSelectedRole] = useState<Role | null>(null)
  
  const [formData, setFormData] = useState({ name: '', displayName: '', description: '', dashboardType: '', accessLevel: '' })
  const [editingPermissions, setEditingPermissions] = useState<Permission[]>([])
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false)

  // Toast helpers
  const addToast = useCallback((type: Toast['type'], message: string) => {
    const id = Date.now().toString()
    setToasts(prev => [...prev, { id, type, message }])
    setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 4000)
  }, [])

  const removeToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id))
  }, [])

  // Fetch roles
  const fetchRoles = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:3000/api/roles', { credentials: 'include' })
      const data = await res.json()
      if (data.success) setRoles(data.roles)
      else addToast('error', data.error || 'Failed to fetch roles')
    } catch (err) { 
      console.error('Fetch roles error:', err)
      addToast('error', 'Failed to fetch roles') 
    }
  }, [addToast])

  // Fetch modules
  const fetchModules = useCallback(async () => {
    try {
      const res = await fetch('http://localhost:3000/api/modules', { credentials: 'include' })
      const data = await res.json()
      if (data.success) setModules(data.modules)
    } catch (err) { 
      console.error('Fetch modules error:', err) 
    }
  }, [])

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      await Promise.all([fetchRoles(), fetchModules()])
      setIsLoading(false)
    }
    loadData()
  }, [fetchRoles, fetchModules])

  // Filter roles
  const filteredRoles = roles.filter(role => {
    const matchesSearch = role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.displayName.toLowerCase().includes(searchQuery.toLowerCase())
    const matchesFilter = !filterAccessLevel || role.accessLevel === filterAccessLevel
    return matchesSearch && matchesFilter
  })

  // Reset form
  const resetForm = () => {
    setFormData({ name: '', displayName: '', description: '', dashboardType: '', accessLevel: '' })
    setEditingPermissions([])
    setHasUnsavedChanges(false)
  }

  // Handlers
  const handleCreate = () => {
    resetForm()
    const initialPermissions: Permission[] = modules.map(m => ({
      moduleId: m.id, moduleKey: m.key, moduleName: m.name, moduleIcon: m.icon, moduleHref: m.href,
      canMenu: false, canCreate: false, canView: false, canEdit: false, canDelete: false,
    }))
    setEditingPermissions(initialPermissions)
    setShowCreateModal(true)
  }

  const handleEdit = (role: Role) => {
    setSelectedRole(role)
    setFormData({
      name: role.name, displayName: role.displayName, description: role.description || '',
      dashboardType: role.dashboardType, accessLevel: role.accessLevel,
    })
    const permMap = new Map(role.permissions.map(p => [p.moduleKey, p]))
    const allPermissions: Permission[] = modules.map(m => {
      const existing = permMap.get(m.key)
      return {
        id: existing?.id, moduleId: m.id, moduleKey: m.key, moduleName: m.name,
        moduleIcon: m.icon, moduleHref: m.href,
        canMenu: existing?.canMenu ?? false, canCreate: existing?.canCreate ?? false,
        canView: existing?.canView ?? false, canEdit: existing?.canEdit ?? false, canDelete: existing?.canDelete ?? false,
      }
    })
    setEditingPermissions(allPermissions)
    setHasUnsavedChanges(false)
    setShowEditModal(true)
  }

  const handleView = (role: Role) => { setSelectedRole(role); setShowViewModal(true) }
  
  const handleDelete = (role: Role) => {
    if (role.isSystem) { addToast('error', 'System roles cannot be deleted'); return }
    setSelectedRole(role); setShowDeleteModal(true)
  }

  const handleManageUsers = (role: Role) => {
    setSelectedRole(role)
    setShowUsersModal(true)
  }

  // Submit create
  const submitCreate = async () => {
    if (!formData.displayName || !formData.dashboardType || !formData.accessLevel) {
      addToast('error', 'Please fill all required fields'); return
    }
    setIsSaving(true)
    try {
      const res = await fetch('http://localhost:3000/api/roles', {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          name: formData.displayName.toUpperCase().replace(/\s+/g, '_'),
          displayName: formData.displayName, description: formData.description,
          dashboardType: formData.dashboardType, accessLevel: formData.accessLevel,
          permissions: editingPermissions.map(p => ({
            moduleId: p.moduleId, canMenu: p.canMenu, canCreate: p.canCreate,
            canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete,
          })),
        }),
      })
      const data = await res.json()
      if (data.success) {
        addToast('success', 'Role created successfully')
        setShowCreateModal(false); resetForm(); fetchRoles()
      } else addToast('error', data.error || 'Failed to create role')
    } catch { addToast('error', 'Failed to create role') }
    finally { setIsSaving(false) }
  }

  // Submit edit
  const submitEdit = async () => {
    if (!selectedRole) return
    setIsSaving(true)
    try {
      if (!selectedRole.isSystem) {
        await fetch(`http://localhost:3000/api/roles/${selectedRole.id}`, {
          method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
          body: JSON.stringify({
            displayName: formData.displayName, description: formData.description,
            dashboardType: formData.dashboardType, accessLevel: formData.accessLevel,
          }),
        })
      }
      const permRes = await fetch(`http://localhost:3000/api/roles/${selectedRole.id}/permissions`, {
        method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          permissions: editingPermissions.map(p => ({
            moduleId: p.moduleId, canMenu: p.canMenu, canCreate: p.canCreate,
            canView: p.canView, canEdit: p.canEdit, canDelete: p.canDelete,
          })),
        }),
      })
      const permData = await permRes.json()
      if (permData.success) {
        addToast('success', 'Permissions updated successfully')
        setShowEditModal(false); setSelectedRole(null); resetForm(); fetchRoles()
      } else addToast('error', permData.error || 'Failed to update')
    } catch { addToast('error', 'Failed to update role') }
    finally { setIsSaving(false) }
  }

  // Confirm delete
  const confirmDelete = async () => {
    if (!selectedRole) return
    setIsSaving(true)
    try {
      const res = await fetch(`http://localhost:3000/api/roles/${selectedRole.id}`, { method: 'DELETE', credentials: 'include' })
      const data = await res.json()
      if (data.success) {
        addToast('success', 'Role deleted'); setShowDeleteModal(false); setSelectedRole(null); fetchRoles()
      } else addToast('error', data.error || 'Failed to delete')
    } catch { addToast('error', 'Failed to delete role') }
    finally { setIsSaving(false) }
  }

  // Permission toggles
  const togglePermission = (moduleKey: string, permType: 'canMenu' | 'canCreate' | 'canView' | 'canEdit' | 'canDelete') => {
    setEditingPermissions(prev => prev.map(p => p.moduleKey === moduleKey ? { ...p, [permType]: !p[permType] } : p))
    setHasUnsavedChanges(true)
  }

  const toggleModuleAll = (moduleKey: string) => {
    setEditingPermissions(prev => {
      const perm = prev.find(p => p.moduleKey === moduleKey)
      if (!perm) return prev
      const allEnabled = perm.canMenu && perm.canCreate && perm.canView && perm.canEdit && perm.canDelete
      return prev.map(p => p.moduleKey === moduleKey ? {
        ...p, canMenu: !allEnabled, canCreate: !allEnabled, canView: !allEnabled, canEdit: !allEnabled, canDelete: !allEnabled
      } : p)
    })
    setHasUnsavedChanges(true)
  }

  const toggleTypeAll = (permType: 'canMenu' | 'canCreate' | 'canView' | 'canEdit' | 'canDelete') => {
    setEditingPermissions(prev => {
      const allEnabled = prev.every(p => p[permType])
      return prev.map(p => ({ ...p, [permType]: !allEnabled }))
    })
    setHasUnsavedChanges(true)
  }

  // Clone role
  const handleClone = (role: Role) => {
    setFormData({
      name: `${role.name}_COPY`, displayName: `${role.displayName} (Copy)`,
      description: role.description || '', dashboardType: role.dashboardType, accessLevel: role.accessLevel,
    })
    const clonedPermissions: Permission[] = modules.map(m => {
      const existing = role.permissions.find(p => p.moduleKey === m.key)
      return {
        moduleId: m.id, moduleKey: m.key, moduleName: m.name, moduleIcon: m.icon, moduleHref: m.href,
        canMenu: existing?.canMenu ?? false, canCreate: existing?.canCreate ?? false,
        canView: existing?.canView ?? false, canEdit: existing?.canEdit ?? false, canDelete: existing?.canDelete ?? false,
      }
    })
    setEditingPermissions(clonedPermissions)
    setShowCreateModal(true)
    addToast('info', 'Role cloned - modify and save')
  }

  // Export CSV
  const handleExport = () => {
    const csv = [
      ['S.NO', 'Role Name', 'Display Name', 'Dashboard', 'Access Level', 'Users', 'System Role'].join(','),
      ...filteredRoles.map((r, i) => [i+1, r.name, r.displayName, r.dashboardType, r.accessLevel, r.usersCount, r.isSystem ? 'Yes' : 'No'].join(','))
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv' })
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob)
    a.download = `roles-${new Date().toISOString().split('T')[0]}.csv`; a.click()
    addToast('success', 'Exported successfully')
  }

  // Get access level color
  const getAccessLevelColor = (level: string) => {
    switch (level) {
      case 'SUPER_ADMIN': return 'bg-red-100 text-red-700 border-red-200'
      case 'SUB_ADMIN': return 'bg-orange-100 text-orange-700 border-orange-200'
      case 'ORGANIZATION': return 'bg-blue-100 text-blue-700 border-blue-200'
      case 'VENDOR': return 'bg-purple-100 text-purple-700 border-purple-200'
      case 'END_USER': return 'bg-green-100 text-green-700 border-green-200'
      default: return 'bg-gray-100 text-gray-700 border-gray-200'
    }
  }

  // Styles
  const styles = `
    @keyframes slideIn { from { opacity: 0; transform: translateX(20px); } to { opacity: 1; transform: translateX(0); } }
    @keyframes scaleIn { from { opacity: 0; transform: scale(0.95); } to { opacity: 1; transform: scale(1); } }
    .animate-slideIn { animation: slideIn 0.3s ease-out; }
    .animate-scaleIn { animation: scaleIn 0.2s ease-out; }
    .custom-scrollbar::-webkit-scrollbar { width: 8px; }
    .custom-scrollbar::-webkit-scrollbar-track { background: #f1f5f9; border-radius: 4px; }
    .custom-scrollbar::-webkit-scrollbar-thumb { background: #cbd5e1; border-radius: 4px; }
  `

  // Loading state
  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin mx-auto mb-4" />
          <p className="text-gray-600 font-medium">Loading roles...</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <style jsx global>{styles}</style>
      <ToastContainer toasts={toasts} removeToast={removeToast} />

      <div className="space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex flex-col sm:flex-row gap-3 flex-1">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input type="text" placeholder="Search roles..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-blue-500" />
              </div>
              <div className="relative min-w-[180px]">
                <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <select value={filterAccessLevel} onChange={(e) => setFilterAccessLevel(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 appearance-none bg-white">
                  <option value="">All Access Levels</option>
                  {ACCESS_LEVELS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={18} />
              </div>
            </div>
            <div className="flex items-center gap-3">
              <button onClick={fetchRoles} className="p-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 rounded-xl" title="Refresh">
                <RefreshCw size={20} />
              </button>
              <button onClick={handleExport} className="flex items-center gap-2 px-4 py-2.5 bg-emerald-500 hover:bg-emerald-600 text-white font-medium rounded-xl">
                <Download size={18} /><span className="hidden sm:inline">Export</span>
              </button>
              <button onClick={handleCreate} className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-medium rounded-xl shadow-sm">
                <Plus size={18} /><span>Add New Role</span>
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto custom-scrollbar">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-slate-50 to-gray-100 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">S.NO</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Role Name</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Dashboard Name</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Access Level</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-gray-600 uppercase">Users</th>
                  <th className="px-6 py-4 text-center text-xs font-bold text-gray-600 uppercase">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredRoles.length === 0 ? (
                  <tr><td colSpan={6} className="px-6 py-16 text-center">
                    <Shield className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium text-lg">No roles found</p>
                    <p className="text-gray-400 text-sm mt-1">Run `npx prisma db seed` to create default roles</p>
                  </td></tr>
                ) : filteredRoles.map((role, i) => (
                  <tr key={role.id} className="hover:bg-blue-50/50 transition-colors">
                    <td className="px-6 py-4"><span className="text-sm font-semibold text-gray-600">{i + 1}</span></td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center shadow-sm ${role.isSystem ? 'bg-gradient-to-br from-blue-500 to-indigo-600' : 'bg-gradient-to-br from-emerald-500 to-teal-600'}`}>
                          {role.isSystem ? <Lock size={18} className="text-white" /> : <Unlock size={18} className="text-white" />}
                        </div>
                        <div>
                          <p className="font-bold text-gray-800">{role.displayName}</p>
                          <p className="text-xs text-gray-500">{role.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4"><span className="text-sm text-gray-600">{DASHBOARD_TYPES.find(d => d.id === role.dashboardType)?.name || role.dashboardType}</span></td>
                    <td className="px-6 py-4"><span className={`inline-flex items-center px-3 py-1.5 rounded-full text-xs font-bold border ${getAccessLevelColor(role.accessLevel)}`}>{role.accessLevel}</span></td>
                    <td className="px-6 py-4">
                      <button 
                        onClick={() => handleManageUsers(role)}
                        className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition-colors"
                        title="Manage Users"
                      >
                        <Users size={16} />
                        <span className="text-sm font-semibold">{role.usersCount}</span>
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-1">
                        <button onClick={() => handleView(role)} className="p-2 text-blue-600 hover:bg-blue-100 rounded-lg" title="View"><Eye size={18} /></button>
                        <button onClick={() => handleEdit(role)} className="p-2 text-amber-600 hover:bg-amber-100 rounded-lg" title="Edit Permissions"><Edit2 size={18} /></button>
                        <button onClick={() => handleManageUsers(role)} className="p-2 text-indigo-600 hover:bg-indigo-100 rounded-lg" title="Manage Users"><UserPlus size={18} /></button>
                        {!role.isSystem && <button onClick={() => handleDelete(role)} className="p-2 text-red-600 hover:bg-red-100 rounded-lg" title="Delete"><Trash2 size={18} /></button>}
                        <button onClick={() => handleClone(role)} className="p-2 text-purple-600 hover:bg-purple-100 rounded-lg" title="Clone"><Copy size={18} /></button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
            <p className="text-sm text-gray-600">Showing <span className="font-bold">{filteredRoles.length}</span> of <span className="font-bold">{roles.length}</span> roles</p>
            <div className="flex items-center gap-4 text-xs text-gray-500">
              <span className="flex items-center gap-1.5"><Lock size={14} className="text-blue-500" /> System Role</span>
              <span className="flex items-center gap-1.5"><Unlock size={14} className="text-emerald-500" /> Custom Role</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {showCreateModal && <RoleFormModal title="Create New Role" formData={formData} setFormData={setFormData} permissions={editingPermissions}
        onTogglePermission={togglePermission} onToggleModuleAll={toggleModuleAll} onToggleTypeAll={toggleTypeAll}
        onSubmit={submitCreate} onClose={() => { setShowCreateModal(false); resetForm() }} isSaving={isSaving} isSystem={false} />}

      {showEditModal && selectedRole && <RoleFormModal title={`Edit Role: ${selectedRole.displayName}`} formData={formData} setFormData={setFormData}
        permissions={editingPermissions} onTogglePermission={togglePermission} onToggleModuleAll={toggleModuleAll} onToggleTypeAll={toggleTypeAll}
        onSubmit={submitEdit} onClose={() => { setShowEditModal(false); setSelectedRole(null); resetForm() }} isSaving={isSaving} isEdit isSystem={selectedRole.isSystem} hasUnsavedChanges={hasUnsavedChanges} />}

      {showViewModal && selectedRole && <ViewPermissionsModal role={selectedRole} onClose={() => { setShowViewModal(false); setSelectedRole(null) }} />}

      {showDeleteModal && selectedRole && <DeleteConfirmModal role={selectedRole} onConfirm={confirmDelete} onClose={() => { setShowDeleteModal(false); setSelectedRole(null) }} isSaving={isSaving} />}

      {showUsersModal && selectedRole && <ManageUsersModal role={selectedRole} onClose={() => { setShowUsersModal(false); setSelectedRole(null); fetchRoles() }} addToast={addToast} />}
    </>
  )
}

// ==================== ROLE FORM MODAL ====================
function RoleFormModal({ title, formData, setFormData, permissions, onTogglePermission, onToggleModuleAll, onToggleTypeAll, onSubmit, onClose, isSaving, isEdit = false, isSystem = false, hasUnsavedChanges = false }: any) {
  const [activeTab, setActiveTab] = useState<'basic' | 'permissions'>('basic')
  const [searchModule, setSearchModule] = useState('')
  const filteredPermissions = permissions.filter((p: any) => p.moduleName.toLowerCase().includes(searchModule.toLowerCase()))
  const totalPerms = permissions.length * 5
  const enabledPerms = permissions.reduce((acc: number, p: any) => acc + (p.canMenu?1:0) + (p.canCreate?1:0) + (p.canView?1:0) + (p.canEdit?1:0) + (p.canDelete?1:0), 0)
  const percentage = totalPerms > 0 ? Math.round((enabledPerms / totalPerms) * 100) : 0

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[92vh] overflow-hidden animate-scaleIn flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-indigo-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Shield size={22} className="text-white" /></div>
            <div><h2 className="text-xl font-bold text-white">{title}</h2>{isSystem && <p className="text-blue-200 text-xs">System Role - Only permissions can be modified</p>}</div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl"><X size={24} className="text-white" /></button>
        </div>

        <div className="flex border-b border-gray-200 bg-gray-50">
          <button onClick={() => setActiveTab('basic')} className={`flex-1 px-6 py-3.5 text-sm font-semibold ${activeTab === 'basic' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-600 hover:bg-gray-100'}`}>Basic Information</button>
          <button onClick={() => setActiveTab('permissions')} className={`flex-1 px-6 py-3.5 text-sm font-semibold relative ${activeTab === 'permissions' ? 'text-blue-600 border-b-2 border-blue-600 bg-white' : 'text-gray-600 hover:bg-gray-100'}`}>
            Module Permissions{hasUnsavedChanges && <span className="absolute top-2 right-4 w-2 h-2 bg-orange-500 rounded-full animate-pulse" />}
          </button>
        </div>

        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          {activeTab === 'basic' ? (
            <div className="max-w-2xl mx-auto space-y-5">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Dashboard Type <span className="text-red-500">*</span></label>
                  <select value={formData.dashboardType} onChange={(e) => setFormData({ ...formData, dashboardType: e.target.value })} disabled={isSystem}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100">
                    <option value="">Select Dashboard</option>
                    {DASHBOARD_TYPES.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Access Level <span className="text-red-500">*</span></label>
                  <select value={formData.accessLevel} onChange={(e) => setFormData({ ...formData, accessLevel: e.target.value })} disabled={isSystem}
                    className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100">
                    <option value="">Select Level</option>
                    {ACCESS_LEVELS.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Role Name <span className="text-red-500">*</span></label>
                <input type="text" value={formData.displayName} onChange={(e) => setFormData({ ...formData, displayName: e.target.value })} disabled={isSystem}
                  placeholder="Enter display name" className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100" />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} disabled={isSystem}
                  placeholder="Enter role description" rows={3} className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 resize-none disabled:bg-gray-100" />
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {permissions.length === 0 ? (
                <div className="text-center py-12">
                  <AlertCircle className="w-16 h-16 text-amber-400 mx-auto mb-4" />
                  <p className="text-gray-600 font-medium">No modules found</p>
                </div>
              ) : (
                <>
                  <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl p-4 border border-blue-200">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-semibold text-gray-700">Permission Coverage</span>
                      <span className="text-sm font-bold text-blue-600">{enabledPerms} / {totalPerms} ({percentage}%)</span>
                    </div>
                    <div className="w-full h-2 bg-blue-100 rounded-full"><div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all" style={{ width: `${percentage}%` }} /></div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pb-4 border-b border-gray-200">
                    <span className="text-sm font-semibold text-gray-700 mr-2">Quick Toggle:</span>
                    {(['canMenu', 'canCreate', 'canView', 'canEdit', 'canDelete'] as const).map(type => (
                      <button key={type} onClick={() => onToggleTypeAll(type)} className={`px-3 py-1.5 text-xs font-semibold rounded-lg ${
                        type === 'canMenu' ? 'bg-blue-100 text-blue-700 hover:bg-blue-200' : type === 'canCreate' ? 'bg-green-100 text-green-700 hover:bg-green-200' :
                        type === 'canView' ? 'bg-purple-100 text-purple-700 hover:bg-purple-200' : type === 'canEdit' ? 'bg-amber-100 text-amber-700 hover:bg-amber-200' : 'bg-red-100 text-red-700 hover:bg-red-200'
                      }`}>All {type.replace('can', '')}</button>
                    ))}
                  </div>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input type="text" placeholder="Search modules..." value={searchModule} onChange={(e) => setSearchModule(e.target.value)}
                      className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" />
                  </div>
                  <div className="grid gap-3">
                    {filteredPermissions.map((perm: any) => (
                      <PermissionRow key={perm.moduleKey} permission={perm} onToggle={(type: any) => onTogglePermission(perm.moduleKey, type)} onToggleAll={() => onToggleModuleAll(perm.moduleKey)} />
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-500">{hasUnsavedChanges && <span className="flex items-center gap-1.5 text-orange-600 font-medium"><AlertCircle size={16} />Unsaved changes</span>}</div>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="px-6 py-2.5 text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold rounded-xl" disabled={isSaving}>Cancel</button>
            <button onClick={onSubmit} disabled={isSaving} className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-semibold rounded-xl disabled:opacity-50 shadow-sm">
              {isSaving ? <><Loader2 size={18} className="animate-spin" /><span>Saving...</span></> : <><Save size={18} /><span>{isEdit ? 'Update' : 'Create'}</span></>}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

// ==================== PERMISSION ROW ====================
function PermissionRow({ permission, onToggle, onToggleAll }: any) {
  const allEnabled = permission.canMenu && permission.canCreate && permission.canView && permission.canEdit && permission.canDelete
  const someEnabled = permission.canMenu || permission.canCreate || permission.canView || permission.canEdit || permission.canDelete
  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${allEnabled ? 'bg-green-50 border-green-200' : someEnabled ? 'bg-blue-50/50 border-blue-200' : 'bg-gray-50 border-gray-200'}`}>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-gray-800">{permission.moduleName}</h4>
          {allEnabled && <span className="px-2 py-0.5 text-xs font-semibold bg-green-200 text-green-800 rounded-full">Full Access</span>}
        </div>
        <p className="text-xs text-gray-500 mt-0.5">{permission.moduleKey}</p>
      </div>
      <div className="flex items-center gap-2">
        {(['canMenu', 'canCreate', 'canView', 'canEdit', 'canDelete'] as const).map(type => (
          <button key={type} onClick={() => onToggle(type)} className={`px-3 py-1.5 text-xs font-bold border-2 rounded-full transition-all ${
            permission[type] ? (type === 'canMenu' ? 'bg-blue-500 text-white border-blue-500' : type === 'canCreate' ? 'bg-green-500 text-white border-green-500' :
            type === 'canView' ? 'bg-purple-500 text-white border-purple-500' : type === 'canEdit' ? 'bg-amber-500 text-white border-amber-500' : 'bg-red-500 text-white border-red-500')
            : 'bg-white text-gray-500 border-gray-300 hover:border-gray-400'
          }`}>{permission[type] && <Check size={12} className="inline mr-1" />}{type.replace('can', '')}</button>
        ))}
      </div>
      <button onClick={onToggleAll} className={`p-2.5 rounded-xl transition-colors ${allEnabled ? 'bg-green-200 text-green-700 hover:bg-green-300' : someEnabled ? 'bg-amber-200 text-amber-700 hover:bg-amber-300' : 'bg-gray-200 text-gray-600 hover:bg-gray-300'}`}>
        {allEnabled ? <Check size={18} /> : <RotateCcw size={18} />}
      </button>
    </div>
  )
}

// ==================== VIEW PERMISSIONS MODAL ====================
function ViewPermissionsModal({ role, onClose }: { role: Role; onClose: () => void }) {
  const [search, setSearch] = useState('')
  const filtered = role.permissions.filter(p => p.moduleName.toLowerCase().includes(search.toLowerCase()))
  const stats = { total: role.permissions.length * 5, enabled: role.permissions.reduce((acc, p) => acc + (p.canMenu?1:0) + (p.canCreate?1:0) + (p.canView?1:0) + (p.canEdit?1:0) + (p.canDelete?1:0), 0) }
  const percentage = stats.total > 0 ? Math.round((stats.enabled / stats.total) * 100) : 0

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden animate-scaleIn flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-indigo-600">
          <div><h2 className="text-xl font-bold text-white flex items-center gap-2"><Eye size={24} />{role.displayName}</h2><p className="text-blue-200 text-sm">{role.name} • {role.accessLevel}</p></div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl"><X size={24} className="text-white" /></button>
        </div>
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <div className="flex items-center justify-between mb-2"><span className="text-sm font-semibold text-gray-700">Permission Coverage</span><span className="text-sm font-bold text-blue-600">{stats.enabled}/{stats.total} ({percentage}%)</span></div>
          <div className="w-full h-2.5 bg-gray-200 rounded-full"><div className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full" style={{ width: `${percentage}%` }} /></div>
        </div>
        <div className="px-6 py-3 border-b border-gray-200">
          <div className="relative"><Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
            <input type="text" placeholder="Search modules..." value={search} onChange={(e) => setSearch(e.target.value)} className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500" /></div>
        </div>
        <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
          <div className="grid gap-3">
            {filtered.map(perm => {
              const enabledCount = [perm.canMenu, perm.canCreate, perm.canView, perm.canEdit, perm.canDelete].filter(Boolean).length
              return (
                <div key={perm.moduleKey} className={`flex items-center gap-4 p-4 rounded-xl border-2 ${enabledCount === 5 ? 'bg-green-50 border-green-200' : enabledCount === 0 ? 'bg-gray-50 border-gray-200 opacity-60' : 'bg-white border-gray-200'}`}>
                  <div className="flex-1"><div className="flex items-center gap-2"><h4 className="font-bold text-gray-800">{perm.moduleName}</h4>
                    {enabledCount === 5 && <span className="px-2 py-0.5 text-xs font-semibold bg-green-200 text-green-800 rounded-full">Full</span>}
                    {enabledCount === 0 && <span className="px-2 py-0.5 text-xs font-semibold bg-gray-200 text-gray-600 rounded-full">None</span>}</div></div>
                  <div className="flex items-center gap-2">
                    {(['canMenu', 'canCreate', 'canView', 'canEdit', 'canDelete'] as const).map(type => (
                      <div key={type} className={`px-3 py-1.5 text-xs font-bold rounded-full ${perm[type] ? (type === 'canMenu' ? 'bg-blue-100 text-blue-700' : type === 'canCreate' ? 'bg-green-100 text-green-700' :
                        type === 'canView' ? 'bg-purple-100 text-purple-700' : type === 'canEdit' ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700') : 'bg-gray-100 text-gray-400'}`}>
                        {perm[type] && <Check size={12} className="inline mr-1" />}{type.replace('can', '')}
                      </div>
                    ))}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <div className="flex items-center justify-end px-6 py-4 border-t border-gray-200 bg-gray-50">
          <button onClick={onClose} className="px-6 py-2.5 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-xl">Close</button>
        </div>
      </div>
    </div>
  )
}

// ==================== DELETE CONFIRM MODAL ====================
function DeleteConfirmModal({ role, onConfirm, onClose, isSaving }: { role: Role; onConfirm: () => void; onClose: () => void; isSaving: boolean }) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md animate-scaleIn">
        <div className="p-8 text-center">
          <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-5"><Trash2 className="w-10 h-10 text-red-600" /></div>
          <h3 className="text-2xl font-bold text-gray-800 mb-3">Delete Role?</h3>
          <p className="text-gray-600">Are you sure you want to delete <span className="font-bold">&quot;{role.displayName}&quot;</span>?</p>
          {role.usersCount > 0 && <div className="mt-5 p-4 bg-amber-50 border border-amber-200 rounded-xl"><p className="text-sm text-amber-700 flex items-center justify-center gap-2"><AlertCircle size={18} /><strong>{role.usersCount}</strong> users are assigned</p></div>}
        </div>
        <div className="flex items-center gap-3 px-6 py-4 bg-gray-50 rounded-b-2xl">
          <button onClick={onClose} className="flex-1 px-4 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 font-semibold rounded-xl" disabled={isSaving}>Cancel</button>
          <button onClick={onConfirm} disabled={isSaving} className="flex-1 flex items-center justify-center gap-2 px-4 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-xl disabled:opacity-50">
            {isSaving ? <><Loader2 size={18} className="animate-spin" />Deleting...</> : <><Trash2 size={18} />Delete</>}
          </button>
        </div>
      </div>
    </div>
  )
}

// ==================== MANAGE USERS MODAL ====================
function ManageUsersModal({ role, onClose, addToast }: { role: Role; onClose: () => void; addToast: (type: Toast['type'], message: string) => void }) {
  const [assignedUsers, setAssignedUsers] = useState<AppUser[]>([])
  const [availableUsers, setAvailableUsers] = useState<AppUser[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [searchAssigned, setSearchAssigned] = useState('')
  const [searchAvailable, setSearchAvailable] = useState('')
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([])
  const [activeTab, setActiveTab] = useState<'assigned' | 'available'>('assigned')

  // Fetch assigned users to this role
  const fetchAssignedUsers = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:3000/api/roles/${role.id}/users`, { credentials: 'include' })
      const data = await res.json()
      if (data.success) setAssignedUsers(data.users)
    } catch (err) {
      console.error('Error fetching assigned users:', err)
    }
  }, [role.id])

  // Fetch all available users
  const fetchAvailableUsers = useCallback(async () => {
    try {
      const res = await fetch(`http://localhost:3000/api/users/available`, { credentials: 'include' })
      const data = await res.json()
      if (data.success) setAvailableUsers(data.users)
    } catch (err) {
      console.error('Error fetching available users:', err)
    }
  }, [])

  useEffect(() => {
    const loadData = async () => {
      setIsLoading(true)
      await Promise.all([fetchAssignedUsers(), fetchAvailableUsers()])
      setIsLoading(false)
    }
    loadData()
  }, [fetchAssignedUsers, fetchAvailableUsers])

  // Filter users not already assigned
  const filteredAvailableUsers = availableUsers
    .filter(u => !assignedUsers.find(au => au.id === u.id))
    .filter(u => 
      u.name.toLowerCase().includes(searchAvailable.toLowerCase()) ||
      u.email.toLowerCase().includes(searchAvailable.toLowerCase())
    )

  const filteredAssignedUsers = assignedUsers.filter(u => 
    u.name.toLowerCase().includes(searchAssigned.toLowerCase()) ||
    u.email.toLowerCase().includes(searchAssigned.toLowerCase())
  )

  // Toggle user selection
  const toggleUserSelection = (userId: number) => {
    setSelectedUserIds(prev => 
      prev.includes(userId) 
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    )
  }

  // Select all available users (filtered)
  const selectAllAvailable = () => {
    const allIds = filteredAvailableUsers.map(u => u.id)
    setSelectedUserIds(prev => {
      const newIds = allIds.filter(id => !prev.includes(id))
      return [...prev, ...newIds]
    })
  }

  // Clear selection
  const clearSelection = () => setSelectedUserIds([])

  // Assign selected users to role
  const assignUsersToRole = async () => {
    if (selectedUserIds.length === 0) {
      addToast('warning', 'Please select users to assign')
      return
    }

    setIsSaving(true)
    try {
      const res = await fetch(`http://localhost:3000/api/roles/${role.id}/users`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ userIds: selectedUserIds }),
      })
      const data = await res.json()
      if (data.success) {
        addToast('success', data.message || `${selectedUserIds.length} users assigned to ${role.displayName}`)
        setSelectedUserIds([])
        await Promise.all([fetchAssignedUsers(), fetchAvailableUsers()])
        setActiveTab('assigned')
      } else {
        addToast('error', data.error || 'Failed to assign users')
      }
    } catch {
      addToast('error', 'Failed to assign users')
    } finally {
      setIsSaving(false)
    }
  }

  // Remove user from role
  const removeUserFromRole = async (userId: number) => {
    setIsSaving(true)
    try {
      const res = await fetch(`http://localhost:3000/api/roles/${role.id}/users?userId=${userId}`, {
        method: 'DELETE',
        credentials: 'include',
      })
      const data = await res.json()
      if (data.success) {
        addToast('success', 'User removed from role')
        await Promise.all([fetchAssignedUsers(), fetchAvailableUsers()])
      } else {
        addToast('error', data.error || 'Failed to remove user')
      }
    } catch {
      addToast('error', 'Failed to remove user')
    } finally {
      setIsSaving(false)
    }
  }

  const getRoleBadgeColor = (baseRole: string) => {
    switch (baseRole) {
      case 'SUPER_ADMIN': return 'bg-red-100 text-red-700'
      case 'SUB_ADMIN': return 'bg-orange-100 text-orange-700'
      case 'ORGANIZATION': return 'bg-blue-100 text-blue-700'
      case 'VENDOR': return 'bg-purple-100 text-purple-700'
      case 'END_USER': return 'bg-green-100 text-green-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl max-h-[90vh] overflow-hidden animate-scaleIn flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200 bg-gradient-to-r from-indigo-600 to-purple-600">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center">
              <Users size={22} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Manage Users - {role.displayName}</h2>
              <p className="text-indigo-200 text-sm">{role.accessLevel} • {assignedUsers.length} users assigned</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-white/20 rounded-xl">
            <X size={24} className="text-white" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 bg-gray-50">
          <button
            onClick={() => setActiveTab('assigned')}
            className={`flex-1 px-6 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 ${
              activeTab === 'assigned' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <UserCheck size={18} />
            Assigned Users ({assignedUsers.length})
          </button>
          <button
            onClick={() => setActiveTab('available')}
            className={`flex-1 px-6 py-3.5 text-sm font-semibold flex items-center justify-center gap-2 ${
              activeTab === 'available' ? 'text-indigo-600 border-b-2 border-indigo-600 bg-white' : 'text-gray-600 hover:bg-gray-100'
            }`}
          >
            <UserPlus size={18} />
            Add Users ({filteredAvailableUsers.length} available)
            {selectedUserIds.length > 0 && (
              <span className="px-2 py-0.5 bg-indigo-500 text-white text-xs rounded-full">{selectedUserIds.length}</span>
            )}
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto custom-scrollbar">
          {isLoading ? (
            <div className="flex items-center justify-center py-16">
              <Loader2 className="w-10 h-10 text-indigo-500 animate-spin" />
            </div>
          ) : activeTab === 'assigned' ? (
            <div className="p-6">
              {/* Search */}
              <div className="relative mb-4">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Search assigned users..."
                  value={searchAssigned}
                  onChange={(e) => setSearchAssigned(e.target.value)}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              {/* Assigned Users List */}
              {filteredAssignedUsers.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium">No users assigned to this role</p>
                  <p className="text-gray-400 text-sm mt-1">Click &quot;Add Users&quot; tab to assign users</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredAssignedUsers.map(user => (
                    <div key={user.id} className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl border border-gray-200 hover:border-indigo-300 transition-colors">
                      <div className="w-10 h-10 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white font-semibold shadow-md">
                        {user.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-800 truncate">{user.name}</p>
                        <p className="text-sm text-gray-500 truncate">{user.email}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${getRoleBadgeColor(user.baseRole)}`}>
                          {user.baseRole}
                        </span>
                        {user.organizationName && (
                          <span className="px-2.5 py-1 text-xs font-semibold bg-gray-100 text-gray-600 rounded-full">
                            {user.organizationName}
                          </span>
                        )}
                      </div>
                      <button
                        onClick={() => removeUserFromRole(user.id)}
                        disabled={isSaving}
                        className="p-2 text-red-600 hover:bg-red-100 rounded-lg transition-colors disabled:opacity-50"
                        title="Remove from role"
                      >
                        <UserMinus size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <div className="p-6">
              {/* Search & Actions */}
              <div className="flex items-center gap-3 mb-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder="Search users to add..."
                    value={searchAvailable}
                    onChange={(e) => setSearchAvailable(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  onClick={selectAllAvailable}
                  className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-700 font-medium rounded-xl text-sm"
                >
                  Select All
                </button>
                {selectedUserIds.length > 0 && (
                  <button
                    onClick={clearSelection}
                    className="px-4 py-2.5 bg-red-50 hover:bg-red-100 text-red-600 font-medium rounded-xl text-sm"
                  >
                    Clear ({selectedUserIds.length})
                  </button>
                )}
              </div>

              {/* Available Users List */}
              {filteredAvailableUsers.length === 0 ? (
                <div className="text-center py-12">
                  <UserCheck className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                  <p className="text-gray-500 font-medium">All users are already assigned</p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filteredAvailableUsers.map(user => {
                    const isSelected = selectedUserIds.includes(user.id)
                    return (
                      <div
                        key={user.id}
                        onClick={() => toggleUserSelection(user.id)}
                        className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                          isSelected
                            ? 'bg-indigo-50 border-indigo-400'
                            : 'bg-white border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <div className={`w-6 h-6 rounded-md border-2 flex items-center justify-center transition-all ${
                          isSelected ? 'bg-indigo-500 border-indigo-500' : 'border-gray-300'
                        }`}>
                          {isSelected && <Check size={14} className="text-white" />}
                        </div>
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-gray-400 to-gray-600 flex items-center justify-center text-white font-semibold">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-gray-800 truncate">{user.name}</p>
                          <p className="text-sm text-gray-500 truncate">{user.email}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={`px-2.5 py-1 text-xs font-bold rounded-full ${getRoleBadgeColor(user.baseRole)}`}>
                            {user.baseRole}
                          </span>
                          {user.customRoleName && (
                            <span className="px-2.5 py-1 text-xs font-semibold bg-purple-100 text-purple-700 rounded-full">
                              {user.customRoleName}
                            </span>
                          )}
                          {user.organizationName && (
                            <span className="px-2.5 py-1 text-xs font-semibold bg-gray-100 text-gray-600 rounded-full hidden md:inline-block">
                              {user.organizationName}
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 px-6 py-4 border-t border-gray-200 bg-gray-50">
          <div className="text-sm text-gray-500">
            {activeTab === 'available' && selectedUserIds.length > 0 && (
              <span className="flex items-center gap-1.5 text-indigo-600 font-medium">
                <UserPlus size={16} />
                {selectedUserIds.length} user(s) selected
              </span>
            )}
          </div>
          <div className="flex items-center gap-3">
            <button onClick={onClose} className="px-6 py-2.5 text-gray-700 bg-gray-200 hover:bg-gray-300 font-semibold rounded-xl">
              Close
            </button>
            {activeTab === 'available' && selectedUserIds.length > 0 && (
              <button
                onClick={assignUsersToRole}
                disabled={isSaving}
                className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-indigo-500 to-purple-600 text-white font-semibold rounded-xl disabled:opacity-50 shadow-sm"
              >
                {isSaving ? (
                  <><Loader2 size={18} className="animate-spin" /><span>Assigning...</span></>
                ) : (
                  <><UserPlus size={18} /><span>Assign {selectedUserIds.length} User(s)</span></>
                )}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}