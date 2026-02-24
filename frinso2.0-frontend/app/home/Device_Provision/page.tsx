'use client'

import { useEffect, useRef, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import io from 'socket.io-client'
import type { Socket } from 'socket.io-client'
import { DashboardModal } from '../DashboardModal/page'

/* ================= TYPES ================= */
/* ================= RBAC ================= */

type UserRole =
  | 'SUPER_ADMIN'
  | 'ADMIN'
  | 'SUB_ADMIN'
  | 'ORGANIZATION'
  | 'VENDOR'
  | 'END_USER'

type DeviceAction =
  | 'view'
  | 'edit'
  | 'delete'
  | 'data'
  | 'configure'
  | 'assign'
  | 'dashboard'
  | 'create'
  | 'export'
  | 'bulk_delete'

interface AuthUser {
  id: number
  name: string
  email: string
  role: UserRole
  organizationId?: number | null
  vendorId?: number | null
}

const DEVICE_ACTION_PERMISSIONS: Record<UserRole, DeviceAction[]> = {
  SUPER_ADMIN: ['view','edit','delete','data','configure','assign','dashboard','create','export','bulk_delete'],
  ADMIN: ['view','edit','delete','data','configure','assign','dashboard','create','export','bulk_delete'],
  SUB_ADMIN: ['view','edit','delete','data','configure','assign','dashboard','create'],
  ORGANIZATION: ['data','dashboard'],
  VENDOR: ['data','dashboard'],
  END_USER: ['data','dashboard'],
}

function hasPermission(role: UserRole, action: DeviceAction) {
  return DEVICE_ACTION_PERMISSIONS[role]?.includes(action)
}

function isAdminRole(role: UserRole) {
  return ['SUPER_ADMIN','ADMIN','SUB_ADMIN'].includes(role)
}

interface Organization {
  id: number
  name: string
}

interface Vendor {
  id: number
  name: string
  organizationId: number
}

interface AppUser {
  id: number
  name: string
  email: string
  organizationId?: number | null
  vendorId?: number | null
}

interface Template {
  id: number
  name: string
}

interface TagGroup {
  id: number
  name: string
}

interface DeviceProvision {
  id: number
  imeiNumber: string
  deviceName: string
  deviceAlias: string
  simNumber?: string
  latitude?: string
  longitude?: string
  status: 'ACTIVE' | 'INACTIVE'
  emoxStatus: string
  organizationId?: number
  organizationName?: string
  vendorId?: number
  vendorName?: string
  userId: number
  userName: string
  templateId?: number
  templateName?: string
  tagGroupId?: number
  tagGroupName?: string
  createdAt: string
  isOnline: boolean
}

interface MqttMessage {
  imeiNumber: string
  timestamp: string
  rssi?: number | string | null
  payload?: any
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

type OnboardingMethod = 'single' | 'bulk'

/* ================= DEVICE ACTION MENU COMPONENT ================= */
function DeviceActionMenu({
  deviceId,
  role,
}: {
  deviceId: number
  role: UserRole
}) {

  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)
  const router = useRouter()

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node) && 
          buttonRef.current && !buttonRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])
const deviceMenuOptions = [
  { label: 'Data', path: 'data', action: 'data' },
  { label: 'CSV Upload', path: 'modbus/csv-upload', action: 'configure' },
  { label: 'Template Data', path: 'template-data', action: 'configure' },
  { label: 'Modbus', path: 'modbus', action: 'configure' },
  { label: 'HWRA', path: 'hwra', action: 'configure' },
]


  const getDropdownPosition = () => {
    if (buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect()
      return {
        top: rect.bottom + window.scrollY + 5,
        left: rect.left + window.scrollX - 150,
      }
    }
    return { top: 0, left: 0 }
  }

  const position = open ? getDropdownPosition() : { top: 0, left: 0 }

  return (
    <>
      <button
        ref={buttonRef}
        onClick={() => setOpen(!open)}
        title="More options"
        style={{
          padding: '0.5rem 0.625rem',
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '0.375rem',
          cursor: 'pointer',
          fontSize: '1rem',
          transition: 'all 0.2s ease',
        }}
        onMouseOver={(e) => {
          e.currentTarget.style.backgroundColor = '#f3f4f6'
          e.currentTarget.style.transform = 'scale(1.05)'
        }}
        onMouseOut={(e) => {
          e.currentTarget.style.backgroundColor = 'white'
          e.currentTarget.style.transform = 'scale(1)'
        }}
      >
        ⋮
      </button>

      {open && (
        <div
          ref={menuRef}
          style={{
            position: 'fixed',
            top: `${position.top}px`,
            left: `${position.left}px`,
            width: '200px',
            maxHeight: '200px',
            overflowY: 'auto',
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '0.5rem',
            boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
            zIndex: 9999,
            animation: 'dropdownSlideIn 0.2s ease-out',
          }}
        >
          {deviceMenuOptions
  .filter(m => hasPermission(role, m.action as DeviceAction)).map((item, idx) => (
            <div
              key={item.path}
              onClick={() => {
                router.push(`/home/Device_Provision/${deviceId}/${item.path}`)
                setOpen(false)
              }}
              style={{
                padding: '0.75rem 1rem',
                fontSize: '0.875rem',
                cursor: 'pointer',
                borderBottom: idx < deviceMenuOptions.length - 1 ? '1px solid #f3f4f6' : 'none',
                transition: 'background-color 0.2s ease',
                minHeight: '45px',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = '#f3f4f6'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = 'white'
              }}
            >
              {item.label}
            </div>
          ))}
        </div>
      )}
    </>
  )
}

/* ================= MAIN COMPONENT ================= */
export default function DeviceProvisionPage() {
  const [devices, setDevices] = useState<DeviceProvision[]>([])
    const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [vendors, setVendors] = useState<Vendor[]>([])
  const [users, setUsers] = useState<AppUser[]>([])
  const [templates, setTemplates] = useState<Template[]>([])
  const [tagGroups, setTagGroups] = useState<TagGroup[]>([])

  const [showModal, setShowModal] = useState(false)
  const [editingDevice, setEditingDevice] = useState<DeviceProvision | null>(null)
  const [onboardingMethod, setOnboardingMethod] = useState<OnboardingMethod>('single')

  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [bulkFile, setBulkFile] = useState<File | null>(null)

  const [selectedDevices, setSelectedDevices] = useState<number[]>([])
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)

  const [pageSize, setPageSize] = useState(10)
  const [showPageSizeDropdown, setShowPageSizeDropdown] = useState(false)
  const pageSizeRef = useRef<HTMLDivElement>(null)
  const pageSizeOptions = [5, 10, 50, 100, 500, 1000, 3000]

  // Dashboard Modal State
  const [dashboardModalOpen, setDashboardModalOpen] = useState(false)
  const [selectedDeviceForDashboard, setSelectedDeviceForDashboard] = useState<DeviceProvision | null>(null)

  // Track which EMOX status is expanded
  const [expandedEmoxStatus, setExpandedEmoxStatus] = useState<Set<number>>(new Set())

  const [form, setForm] = useState({
    organizationId: '',
    vendorId: '',
    userId: '',
    imeiNumber: '',
    deviceName: '',
    deviceAlias: '',
    simNumber: '',
    latitude: '',
    longitude: '',
    templateId: '',
    tagGroupId: '',
  })

  /* ================= TOAST FUNCTION ================= */
  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }
useEffect(() => {
  fetchCurrentUser()
}, [])

async function fetchCurrentUser() {
  try {
    const res = await fetch('http://localhost:3000/api/auth/me', {
      credentials: 'include',
    })
    const data = await res.json()

    if (data?.success && data.user) {
      setCurrentUser(data.user)
      localStorage.setItem('user', JSON.stringify(data.user))
    } else {
      const cached = localStorage.getItem('user')
      if (cached) setCurrentUser(JSON.parse(cached))
    }
  } catch {
    const cached = localStorage.getItem('user')
    if (cached) setCurrentUser(JSON.parse(cached))
  } finally {
    setAuthLoading(false)
  }
}

  /* ================= CLICK OUTSIDE HANDLER ================= */
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (pageSizeRef.current && !pageSizeRef.current.contains(e.target as Node)) {
        setShowPageSizeDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  /* ================= SOCKET CONNECTION ================= */
  useEffect(() => {
    const socket = io('http://localhost:3000', {
      path: '/api/socket',
      transports: ['websocket'],
    })

    socket.on('connect', () => {
      console.log('🟢 Socket connected:', socket.id)
    })

    socket.on('mqtt_message', (data: any) => {
      console.log('📡 MQTT update received:', data)
      if (expandedEmoxStatus.size === 0) {
        fetchDevices()
      }
    })

    socket.on('device_status', () => {
      console.log("Device status updated")
      if (expandedEmoxStatus.size === 0) {
        fetchDevices()
      }
    })

    return () => {
      socket.disconnect()
    }
  }, [expandedEmoxStatus])

  /* ================= FETCH DATA ================= */

  useEffect(() => {
    fetchOrganizations()
    fetchVendors()
    fetchUsers()
    fetchTemplates()
    fetchTagGroups()
  }, [])

  useEffect(() => {
    if (currentUser) {
      fetchDevices()
    }
  }, [currentUser])

  async function fetchDevices() {
    if (!currentUser) return

    try {
      // 🔥 Send userId and userRole to backend for RBAC filtering
      const url = new URL('http://localhost:3000/api/device-provisions')
      url.searchParams.append('userId', currentUser.id.toString())
      url.searchParams.append('userRole', currentUser.role)

      const res = await fetch(url.toString(), {
        credentials: 'include'  // ✅ ADDED
      })
      const data = await res.json()
      
      // Backend already filtered the devices based on role
      setDevices(data.devices || [])

      console.log(`✅ Loaded ${data.devices?.length || 0} devices for ${currentUser.role}`)

    } catch (error) {
      showToast('Failed to fetch devices', 'error')
      console.error('❌ Fetch devices error:', error)
    }
  }

  async function fetchOrganizations() {
    try {
      const res = await fetch('http://localhost:3000/api/organizations', {
        credentials: 'include',
      })
      const data = await res.json()
      setOrganizations(data.data || [])
    } catch (error) {
      showToast('Failed to fetch organizations', 'error')
    }
  }

  async function fetchVendors() {
    try {
      const res = await fetch('http://localhost:3000/api/vendors', {
        credentials: 'include',
      })
      const data = await res.json()
      setVendors(data.vendors || [])
    } catch (error) {
      showToast('Failed to fetch vendors', 'error')
    }
  }

  async function fetchUsers() {
    try {
      const res = await fetch('http://localhost:3000/api/users', {
        credentials: 'include',
      })
      const data = await res.json()
      setUsers(data.users || [])
    } catch (error) {
      showToast('Failed to fetch users', 'error')
    }
  }

  async function fetchTemplates() {
    try {
      const res = await fetch('http://localhost:3000/api/templates', {
        credentials: 'include',
      })
      const data = await res.json()
      setTemplates(data.templates || [])
    } catch (error) {
      showToast('Failed to fetch templates', 'error')
    }
  }

  async function fetchTagGroups() {
    try {
      const res = await fetch('http://localhost:3000/api/tag-groups', {
        credentials: 'include',
      })
      const data = await res.json()
      setTagGroups(data.tagGroups || [])
    } catch (error) {
      showToast('Failed to fetch tag groups', 'error')
    }
  }

  /* ================= FILTERED DATA ================= */

  const filteredVendors = useMemo(() => {
    if (!form.organizationId) return []
    return vendors.filter((v) => v.organizationId === Number(form.organizationId))
  }, [form.organizationId, vendors])

  const filteredUsers = useMemo(() => {
    if (form.vendorId) {
      return users.filter((u) => u.vendorId === Number(form.vendorId))
    }
    if (form.organizationId) {
      return users.filter((u) => u.organizationId === Number(form.organizationId))
    }
    return users
  }, [form.vendorId, form.organizationId, users])

  /* ================= PAGINATION ================= */

  const searchedDevices = useMemo(() => {
    if (!search.trim()) {
      return devices
    }
    
    const searchLower = search.toLowerCase().trim()
    
    return devices.filter((d) => 
      d.imeiNumber.toLowerCase().includes(searchLower) ||
      d.deviceName.toLowerCase().includes(searchLower) ||
      d.deviceAlias.toLowerCase().includes(searchLower) ||
      d.userName.toLowerCase().includes(searchLower) ||
      (d.organizationName?.toLowerCase().includes(searchLower) || false) ||
      (d.vendorName?.toLowerCase().includes(searchLower) || false) ||
      (d.templateName?.toLowerCase().includes(searchLower) || false)
    )
  }, [devices, search])

  const totalPages = Math.ceil(searchedDevices.length / pageSize)
  const paginatedDevices = searchedDevices.slice((page - 1) * pageSize, page * pageSize)

  /* ================= BULK DELETE HANDLERS ================= */

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedDevices(paginatedDevices.map((d) => d.id))
    } else {
      setSelectedDevices([])
    }
  }

  const handleSelectDevice = (id: number, checked: boolean) => {
    if (checked) {
      setSelectedDevices([...selectedDevices, id])
    } else {
      setSelectedDevices(selectedDevices.filter((deviceId) => deviceId !== id))
    }
  }

  const handleBulkDelete = () => {
    if (selectedDevices.length === 0) {
      showToast('No devices selected', 'error')
      return
    }
    setShowDeleteConfirm(true)
  }

  const confirmBulkDelete = async () => {
    setDeleting(true)
    setShowDeleteConfirm(false)
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions/bulk-delete', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',  // ✅ Already there
        body: JSON.stringify({ ids: selectedDevices }),
      })
      if (!res.ok) throw new Error('Failed to delete devices')
      const result = await res.json()
      setDevices((prev) => prev.filter((d) => !selectedDevices.includes(d.id)))
      setSelectedDevices([])
      showToast(`✅ ${result.deleted} device(s) deleted successfully!`, 'success')
      fetchDevices()
    } catch (error: any) {
      showToast(error.message || 'Failed to delete devices', 'error')
    } finally {
      setDeleting(false)
    }
  }

  /* ================= HANDLERS ================= */

  const toggleEmoxStatus = async (deviceId: number) => {
    if (expandedEmoxStatus.has(deviceId)) {
      setExpandedEmoxStatus(new Set())
      return
    }

    try {
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}`, {
        credentials: 'include'  // ✅ ADDED
      })
      if (!res.ok) throw new Error('Failed to fetch device status')
      
      const data = await res.json()
      
      setDevices((prevDevices) =>
        prevDevices.map((device) =>
          device.id === deviceId
            ? {
                ...device,
                emoxStatus: data.emoxStatus,
                isOnline: data.isOnline,
              }
            : device
        )
      )

      setExpandedEmoxStatus(new Set([deviceId]))
    } catch (error) {
      showToast('Failed to fetch device status', 'error')
      console.error('Error fetching device status:', error)
    }
  }

  function openCreate() {
    setEditingDevice(null)
    setOnboardingMethod('single')
    setForm({
      organizationId: '',
      vendorId: '',
      userId: '',
      imeiNumber: '',
      deviceName: '',
      deviceAlias: '',
      simNumber: '',
      latitude: '',
      longitude: '',
      templateId: '',
      tagGroupId: '',
    })
    setBulkFile(null)
    setShowModal(true)
  }

  function openEdit(device: DeviceProvision) {
    setEditingDevice(device)
    setOnboardingMethod('single')
    setForm({
      organizationId: device.organizationId ? String(device.organizationId) : '',
      vendorId: device.vendorId ? String(device.vendorId) : '',
      userId: String(device.userId),
      imeiNumber: device.imeiNumber,
      deviceName: device.deviceName,
      deviceAlias: device.deviceAlias,
      simNumber: device.simNumber || '',
      latitude: device.latitude || '',
      longitude: device.longitude || '',
      templateId: device.templateId ? String(device.templateId) : '',
      tagGroupId: device.tagGroupId ? String(device.tagGroupId) : '',
    })
    setShowModal(true)
  }

  // Open dashboard for device
  function openDashboard(device: DeviceProvision) {
    if (!device.templateId) {
      showToast('Device does not have a template assigned', 'error')
      return
    }
    setSelectedDeviceForDashboard(device)
    setDashboardModalOpen(true)
  }

  async function handleSubmit() {
    if (onboardingMethod === 'bulk') {
      await handleBulkUpload()
      return
    }

     if (!form.userId || !form.imeiNumber || !form.deviceName || !form.deviceAlias || !form.simNumber || !form.templateId) {
    showToast('Please fill all required fields (User, IMEI, Device Name, Device Alias, SIM Number, Template)', 'error')
    return
  }

    try {
      setLoading(true)

      const url = editingDevice
        ? `http://localhost:3000/api/device-provisions/${editingDevice.id}`
        : `http://localhost:3000/api/device-provisions`

      const method = editingDevice ? 'PUT' : 'POST'

      const res = await fetch(url, {
        method,
        credentials: 'include',  // ✅ Already there
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to save device')
      }

      const successMessage = editingDevice
        ? '🎉 Device updated successfully!'
        : '🎉 Device added successfully!'

      showToast(successMessage, 'success')
      setShowModal(false)
      setForm({
        organizationId: '',
        vendorId: '',
        userId: '',
        imeiNumber: '',
        deviceName: '',
        deviceAlias: '',
        simNumber:'',
        latitude: '',
        longitude: '',
        templateId: '',
        tagGroupId: '',
      })
      fetchDevices()
    } catch (error: any) {
      showToast(error.message || 'Failed to save device', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleBulkUpload() {
    if (!bulkFile) {
      showToast('Please select a file to upload', 'error')
      return
    }

    if (!form.userId) {
      showToast('Please select a User', 'error')
      return
    }

    try {
      setLoading(true)

      const formData = new FormData()
      formData.append('file', bulkFile)
      formData.append('organizationId', form.organizationId || '')
      formData.append('vendorId', form.vendorId || '')
      formData.append('userId', form.userId)

      const res = await fetch('http://localhost:3000/api/device-provisions/bulk', {
        method: 'POST',
        credentials: 'include',  // ✅ Already there
        body: formData,
      })

      if (!res.ok) {
        const errorData = await res.json()
        throw new Error(errorData.error || 'Failed to upload devices')
      }

      showToast('🎉 Devices uploaded successfully!', 'success')
      setShowModal(false)
      setBulkFile(null)
      setForm({
        organizationId: '',
        vendorId: '',
        userId: '',
        imeiNumber: '',
        deviceName: '',
        deviceAlias: '',
        simNumber:'',
        latitude: '',
        longitude: '',
        templateId: '',
        tagGroupId: '',
      })
      fetchDevices()
    } catch (error: any) {
      showToast(error.message || 'Failed to upload devices', 'error')
    } finally {
      setLoading(false)
    }
  }

  async function handleDelete(id: number) {
    if (!confirm('Are you sure you want to delete this device?')) return

    try {
      const res = await fetch(`http://localhost:3000/api/device-provisions/${id}`, {
        method: 'DELETE',
        credentials: 'include',  // ✅ Already there
      })

      if (!res.ok) throw new Error('Failed to delete device')

      showToast('🎉 Device deleted successfully!', 'success')
      fetchDevices()
    } catch (error) {
      showToast('Failed to delete device', 'error')
    }
  }

  function exportCSV() {
    if (devices.length === 0) {
      showToast('No data to export', 'error')
      return
    }

    const headers = [
      'IMEI Number',
      'Device Name',
      'Device Alias',
      'Organization',
      'Vendor',
      'User',
      'Template',
      'Tag Group',
      'EMOX Status',
      'Status',
    ]

    const rows = devices.map((d) => [
      d.imeiNumber,
      d.deviceName,
      d.deviceAlias,
      d.organizationName || '-',
      d.vendorName || '-',
      d.userName,
      d.templateName || '-',
      d.tagGroupName || '-',
      d.emoxStatus,
      d.status,
    ])

    const csv = headers.join(',') + '\n' + rows.map((r) => r.join(',')).join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    a.download = 'devices.csv'
    a.click()

    showToast('📥 Data exported successfully!', 'success')
  }

  async function downloadTemplate() {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions/template', {
        credentials: 'include'  // ✅ ADDED
      })
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      
      const a = document.createElement('a')
      a.href = url
      a.download = 'device_template.xlsx'
      a.click()

      showToast('📥 Template downloaded successfully!', 'success')
    } catch (error) {
      showToast('Failed to download template', 'error')
    }
  }
if (authLoading) {
  return <div>Loading...</div>
}

if (!currentUser) {
  return <div>Unauthorized</div>
}

  return (
    <div style={{ padding: '2rem', backgroundColor: '#f9fafb', minHeight: '100vh', position: 'relative' }}>
      {/* Toast Notification */}
      {toast && (
        <div
          style={{
            position: 'fixed',
            top: '2rem',
            right: '2rem',
            backgroundColor: toast.type === 'success' ? '#10b981' : '#ef4444',
            color: 'white',
            padding: '1rem 1.5rem',
            borderRadius: '0.75rem',
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.9375rem',
            fontWeight: '500',
            minWidth: '300px',
            animation: 'slideInRight 0.4s ease-out, fadeOut 0.3s ease-in 3.7s',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>{toast.type === 'success' ? '✓' : '✕'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
          }}
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '1rem',
              padding: '2rem',
              maxWidth: '400px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '3rem', textAlign: 'center', marginBottom: '1rem' }}>⚠️</div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', textAlign: 'center', marginBottom: '1rem' }}>
              Confirm Deletion
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', marginBottom: '2rem' }}>
              Are you sure you want to delete {selectedDevices.length} device{selectedDevices.length > 1 ? 's' : ''}?
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: '#e5e7eb',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmBulkDelete}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
          @keyframes slideInRight {
            from {
              transform: translateX(100%);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }

          @keyframes fadeOut {
            from {
              opacity: 1;
            }
            to {
              opacity: 0;
            }
          }

          @keyframes fadeIn {
            from { opacity: 0; }
            to { opacity: 1; }
          }

          @keyframes slideUp {
            from {
              transform: translateY(20px);
              opacity: 0;
            }
            to {
              transform: translateY(0);
              opacity: 1;
            }
          }

          @keyframes dropdownSlideIn {
            from {
              opacity: 0;
              transform: translateY(-10px);
            }
            to {
              opacity: 1;
              transform: translateY(0);
            }
          }

          .toggle-switch {
            position: relative;
            display: inline-block;
            width: 52px;
            height: 28px;
          }

          .toggle-switch input {
            opacity: 0;
            width: 0;
            height: 0;
          }

          .toggle-slider {
            position: absolute;
            cursor: pointer;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: #e5e7eb;
            transition: 0.3s;
            borderRadius: 28px;
          }

          .toggle-slider:before {
            position: absolute;
            content: "";
            height: 20px;
            width: 20px;
            left: 4px;
            bottom: 4px;
            background-color: white;
            transition: 0.3s;
            border-radius: 50%;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2);
          }

          input:checked + .toggle-slider {
            background-color: #10b981;
          }

          input:checked + .toggle-slider:before {
            transform: translateX(24px);
          }

          .toggle-slider:hover {
            box-shadow: 0 0 8px rgba(16, 185, 129, 0.3);
          }

          div[style*="overflowY: auto"]::-webkit-scrollbar {
            width: 6px;
          }

          div[style*="overflowY: auto"]::-webkit-scrollbar-track {
            background: #f3f4f6;
            border-radius: 10px;
          }

          div[style*="overflowY: auto"]::-webkit-scrollbar-thumb {
            background: #0891b2;
            border-radius: 10px;
          }

          div[style*="overflowY: auto"]::-webkit-scrollbar-thumb:hover {
            background: #0e7490;
          }
        `}
      </style>

      {/* Header */}
      <div
        style={{
          marginBottom: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <h1
          style={{
            fontSize: '1.875rem',
            fontWeight: '700',
            color: '#111827',
            margin: 0,
          }}
        >
          Device Provision
        </h1>

        <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
         {isAdminRole(currentUser.role) && selectedDevices.length > 0 && (
  <button
    onClick={handleBulkDelete}
    disabled={deleting}
    style={{
      backgroundColor: deleting ? '#9ca3af' : '#ef4444',
      color: 'white',
      padding: '0.625rem 1.25rem',
      borderRadius: '0.5rem',
      border: 'none',
      cursor: deleting ? 'not-allowed' : 'pointer',
      fontSize: '0.875rem',
      fontWeight: '500',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
      transition: 'all 0.2s ease',
    }}
  >
    {deleting ? '⏳ Deleting...' : `🗑️ Delete ${selectedDevices.length} Selected`}
  </button>
)}


          <button
            onClick={exportCSV}
            style={{
              backgroundColor: '#0891b2',
              color: 'white',
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease',
            }}
          >
            <span>⬇</span> Export Data
          </button>
{isAdminRole(currentUser.role) &&  (
          <button
            onClick={openCreate}
            style={{
              backgroundColor: '#0891b2',
              color: 'white',
              padding: '0.625rem 1.25rem',
              borderRadius: '0.5rem',
              border: 'none',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              transition: 'all 0.2s ease',
            }}
          >
            <span style={{ fontSize: '1.125rem' }}>+</span> Add New
          </button>)}
        </div>
      </div>

      {/* Search Bar */}
      <div style={{ marginBottom: '1.5rem' }}>
        <input
          type="text"
          placeholder="Search by IMEI, device name, alias or organization..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{
            width: '100%',
            maxWidth: '28rem',
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            border: '1px solid #e5e7eb',
            fontSize: '0.875rem',
            outline: 'none',
            transition: 'border-color 0.2s ease',
          }}
        />
      </div>

      {/* Table */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '0.75rem',
          overflow: 'hidden',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  <input
                    type="checkbox"
                    checked={paginatedDevices.length > 0 && paginatedDevices.every((d) => selectedDevices.includes(d.id))}
                    onChange={(e) => handleSelectAll(e.target.checked)}
                    style={{ width: '1.125rem', height: '1.125rem', cursor: 'pointer', accentColor: '#0891b2' }}
                  />
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  S.NO
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  IMEI NO.
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  DEVICE NAME
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  DEVICE ALIAS
                </th>
                {/* Show Organization column only for ORGANIZATION, VENDOR, and ADMIN roles */}
                {(currentUser.role === 'ORGANIZATION' || currentUser.role === 'VENDOR' || isAdminRole(currentUser.role)) && (
                  <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    ORGANIZATION NAME
                  </th>
                )}
               
            {isAdminRole(currentUser.role) && (    <th style={{ 
  padding: '1rem', 
  textAlign: 'left', 
  fontSize: '0.75rem', 
  fontWeight: '700', 
  color: '#111827', 
  textTransform: 'uppercase', 
  letterSpacing: '0.05em' 
}}>
  SIM NUMBER
</th>
)}
 {/* Show EMOX STATUS only for ADMIN roles */}
                {isAdminRole(currentUser.role) && (
                  <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    EMQX STATUS
                  </th>
                  
                )}
                <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  DASHBOARD
                </th>
                <th style={{ padding: '1rem', textAlign: 'center', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  STATUS
                </th>
                <th style={{ padding: '1rem', textAlign: 'left', fontSize: '0.75rem', fontWeight: '700', color: '#111827', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                  ACTION
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedDevices.length > 0 ? (
                paginatedDevices.map((device, index) => (
                  <tr
                    key={device.id}
                    style={{
                      borderBottom: '1px solid #f3f4f6',
                      transition: 'background-color 0.2s ease',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f9fafb')}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'white')}
                  >
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <input
                        type="checkbox"
                        checked={selectedDevices.includes(device.id)}
                        onChange={(e) => handleSelectDevice(device.id, e.target.checked)}
                        style={{ width: '1.125rem', height: '1.125rem', cursor: 'pointer', accentColor: '#0891b2' }}
                      />
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827' }}>
                      {(page - 1) * pageSize + index + 1}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827', fontWeight: '500' }}>
                      {device.imeiNumber}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827' }}>
                      {device.deviceName}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {device.deviceAlias}
                    </td>
                    
                    {/* Show Organization column only for ORGANIZATION, VENDOR, and ADMIN roles */}
                    {(currentUser.role === 'ORGANIZATION' || currentUser.role === 'VENDOR' || isAdminRole(currentUser.role)) && (
                      <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827' }}>
                        {device.organizationName || '-'}
                      </td>
                    )}
                    {isAdminRole(currentUser.role) && ( <td style={{ 
  padding: '1rem', 
  fontSize: '0.875rem', 
  color: '#6b7280' 
}}>
  {device.simNumber || '-'}
</td>)}
                    {/* EMOX STATUS - Show only for ADMIN roles */}
                    {isAdminRole(currentUser.role) && (
                      <td style={{ padding: '1rem', textAlign: 'center' }}>
                        {expandedEmoxStatus.has(device.id) ? (
                          <div
                            onClick={() => toggleEmoxStatus(device.id)}
                            style={{
                              padding: '0.5rem 0.875rem',
                              borderRadius: '0.375rem',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backgroundColor: device.isOnline ? '#dcfce7' : '#fee2e2',
                              color: device.isOnline ? '#166534' : '#991b1b',
                              border: device.isOnline ? '1px solid #86efac' : '1px solid #fca5a5',
                              display: 'inline-block',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                              lineHeight: '1.4',
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.opacity = '0.8'
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.opacity = '1'
                            }}
                          >
                            <div style={{ fontWeight: '700', marginBottom: '0.125rem' }}>
                              {device.isOnline ? 'Connected' : 'Disconnected'}
                            </div>
                            <div style={{ fontSize: '0.7rem', fontWeight: '500' }}>
                              {device.isOnline 
                                ? device.emoxStatus.replace('Connected ', '') 
                                : 'N/A'}
                            </div>
                          </div>
                        ) : (
                          <button
                            onClick={() => toggleEmoxStatus(device.id)}
                            style={{
                              padding: '0.375rem 0.875rem',
                              borderRadius: '0.375rem',
                              fontSize: '0.75rem',
                              fontWeight: '600',
                              backgroundColor: '#10b981',
                              color: 'white',
                              border: 'none',
                              cursor: 'pointer',
                              transition: 'all 0.2s ease',
                            }}
                            onMouseOver={(e) => {
                              e.currentTarget.style.backgroundColor = '#059669'
                            }}
                            onMouseOut={(e) => {
                              e.currentTarget.style.backgroundColor = '#10b981'
                            }}
                          >
                            Click
                          </button>
                        )}
                      </td>
                    )}
                    

                    {/* DASHBOARD BUTTON */}
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <button
                        onClick={() => openDashboard(device)}
                        disabled={!device.templateId}
                        title={device.templateId ? 'Open template dashboard' : 'No template assigned'}
                        style={{
                          backgroundColor: 'transparent',
                          border: 'none',
                          cursor: device.templateId ? 'pointer' : 'not-allowed',
                          fontSize: '1.25rem',
                          transition: 'transform 0.2s ease, opacity 0.2s ease',
                          opacity: device.templateId ? 1 : 0.5,
                        }}
                        onMouseOver={(e) => {
                          if (device.templateId) {
                            e.currentTarget.style.transform = 'scale(1.2)'
                          }
                        }}
                        onMouseOut={(e) => {
                          if (device.templateId) {
                            e.currentTarget.style.transform = 'scale(1)'
                          }
                        }}
                      >
                        ↗
                      </button>
                    </td>

                    {/* STATUS COLUMN */}
                    <td style={{ padding: '1rem', textAlign: 'center' }}>
                      <span
                        style={{
                          padding: '0.35rem 0.75rem',
                          borderRadius: '999px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          textTransform: 'uppercase',
                          backgroundColor: device.status === 'ACTIVE' ? '#dcfce7' : '#fee2e2',
                          color: device.status === 'ACTIVE' ? '#166534' : '#991b1b',
                          border: device.status === 'ACTIVE'
                            ? '1px solid #86efac'
                            : '1px solid #fca5a5',
                        }}
                      >
                        {device.status === 'ACTIVE' ? 'ACTIVE' : 'INACTIVE'}
                      </span>
                    </td>

                    {/* ACTIONS */}
                    <td style={{ padding: '1rem' }}>
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                       {hasPermission(currentUser.role, 'edit') && ( <button
                          onClick={() => openEdit(device)}
                          title="Edit device"
                          style={{
                            padding: '0.5rem 0.625rem',
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          ✏️
                        </button>)}
                   {hasPermission(currentUser.role, 'delete') && (     <button
                          onClick={() => handleDelete(device.id)}
                          title="Delete device"
                          style={{
                            padding: '0.5rem 0.625rem',
                            backgroundColor: 'white',
                            border: '1px solid #e5e7eb',
                            borderRadius: '0.375rem',
                            cursor: 'pointer',
                            fontSize: '1rem',
                            color: '#dc2626',
                            transition: 'all 0.2s ease',
                          }}
                        >
                          🗑️
                        </button>)}
                      {hasPermission(currentUser.role, 'data') && (
  <DeviceActionMenu
    deviceId={device.id}
    role={currentUser.role}
  />
)}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={
                      // Calculate colspan based on visible columns
                      // Base: 6 (checkbox, S.NO, IMEI, Device Name, Device Alias, Dashboard, Status, Action)
                      // +1 if Organization shown (ORGANIZATION, VENDOR, or ADMIN)
                      // +1 if EMOX STATUS shown (ADMIN only)
                      6 + 
                      ((currentUser.role === 'ORGANIZATION' || currentUser.role === 'VENDOR' || isAdminRole(currentUser.role)) ? 1 : 0) +
                      (isAdminRole(currentUser.role) ? 1 : 0)
                    }
                    style={{
                      padding: '3rem',
                      textAlign: 'center',
                      color: '#9ca3af',
                      fontSize: '0.875rem',
                    }}
                  >
                    {search ? 'No devices found matching your search' : 'No devices added yet. Click "Add New" to create one.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {searchedDevices.length > 0 && (
          <div
            style={{
              padding: '1rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #e5e7eb',
              backgroundColor: '#fafafa',
              flexWrap: 'wrap',
              gap: '1rem',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Items per page</span>
              <div ref={pageSizeRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowPageSizeDropdown(!showPageSizeDropdown)}
                  style={{
                    padding: '0.5rem 2.5rem 0.5rem 1rem',
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    position: 'relative',
                    minWidth: '80px',
                    transition: 'all 0.2s ease',
                  }}
                >
                  {pageSize}
                  <span style={{ position: 'absolute', right: '0.75rem', top: '50%', transform: 'translateY(-50%)', fontSize: '0.75rem' }}>▼</span>
                </button>
                {showPageSizeDropdown && (
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '100%',
                      left: 0,
                      marginBottom: '0.5rem',
                      width: '100%',
                      maxHeight: '240px',
                      overflowY: 'auto',
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '0.5rem',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                      zIndex: 9999,
                      animation: 'dropdownSlideIn 0.2s ease-out',
                    }}
                  >
                    {pageSizeOptions.map((option) => (
                      <div
                        key={option}
                        onClick={() => {
                          setPageSize(option)
                          setPage(1)
                          setShowPageSizeDropdown(false)
                        }}
                        style={{
                          padding: '0.75rem 1rem',
                          fontSize: '0.875rem',
                          cursor: 'pointer',
                          backgroundColor: pageSize === option ? '#f0f9ff' : 'white',
                          color: pageSize === option ? '#0891b2' : '#374151',
                          fontWeight: pageSize === option ? '600' : '400',
                          transition: 'background-color 0.2s ease',
                        }}
                      >
                        {option}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, searchedDevices.length)} of {searchedDevices.length}
              </span>
            </div>

            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: page === 1 ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: page === 1 ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: page === 1 ? '#9ca3af' : '#374151',
                  transition: 'all 0.2s ease',
                }}
              >
                ← Previous
              </button>

              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: page === totalPages ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: page === totalPages ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  color: page === totalPages ? '#9ca3af' : '#374151',
                  transition: 'all 0.2s ease',
                }}
              >
                Next →
              </button>
            </div>
          </div>
        )}
      </div>

      {/* DEVICE CREATE/EDIT MODAL */}
      {showModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 50,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            backdropFilter: 'blur(4px)',
            animation: 'fadeIn 0.2s ease-out',
          }}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '1rem',
              width: '90%',
              maxWidth: '42rem',
              padding: '2rem',
              position: 'relative',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              animation: 'slideUp 0.3s ease-out',
              maxHeight: '90vh',
              overflowY: 'auto',
            }}
          >
            <button
              onClick={() => setShowModal(false)}
              style={{
                position: 'absolute',
                top: '1.25rem',
                right: '1.25rem',
                fontSize: '1.5rem',
                color: '#9ca3af',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '0.25rem',
                borderRadius: '0.375rem',
                transition: 'all 0.2s ease',
              }}
              onMouseOver={(e) => {
                e.currentTarget.style.color = '#111827'
                e.currentTarget.style.backgroundColor = '#f3f4f6'
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.color = '#9ca3af'
                e.currentTarget.style.backgroundColor = 'transparent'
              }}
            >
              ✕
            </button>

            <h2
              style={{
                fontSize: '1.5rem',
                fontWeight: '700',
                color: '#111827',
                marginBottom: '1.75rem',
                textAlign: 'center',
              }}
            >
              {editingDevice ? 'Edit Device' : 'Device Form'}
            </h2>

            {!editingDevice && (
              <div style={{ marginBottom: '1.5rem' }}>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#0891b2',
                    marginBottom: '0.75rem',
                  }}
                >
                  Onboarding Method
                </label>
                <div style={{ display: 'flex', gap: '1.5rem' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="onboardingMethod"
                      value="single"
                      checked={onboardingMethod === 'single'}
                      onChange={(e) => setOnboardingMethod(e.target.value as OnboardingMethod)}
                      style={{ width: '1.125rem', height: '1.125rem', cursor: 'pointer', accentColor: '#0891b2' }}
                    />
                    <span style={{ fontSize: '0.875rem', color: '#111827' }}>Single Entry</span>
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', cursor: 'pointer' }}>
                    <input
                      type="radio"
                      name="onboardingMethod"
                      value="bulk"
                      checked={onboardingMethod === 'bulk'}
                      onChange={(e) => setOnboardingMethod(e.target.value as OnboardingMethod)}
                      style={{ width: '1.125rem', height: '1.125rem', cursor: 'pointer', accentColor: '#0891b2' }}
                    />
                    <span style={{ fontSize: '0.875rem', color: '#111827' }}>Bulk Entry</span>
                  </label>
                </div>
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
              {/* Organization Dropdown */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Select Organization <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                </label>
                <select
                  value={form.organizationId}
                  onChange={(e) => setForm({ ...form, organizationId: e.target.value, vendorId: '' })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.organizationId ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: 'white',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">Choose an organization...</option>
                  {organizations.map((org) => (
                    <option key={org.id} value={org.id}>
                      {org.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Vendor Dropdown */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Select Vendor <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                </label>
                <select
                  value={form.vendorId}
                  onChange={(e) => setForm({ ...form, vendorId: e.target.value })}
                  disabled={!form.organizationId}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.vendorId ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: !form.organizationId ? '#f9fafb' : 'white',
                    cursor: !form.organizationId ? 'not-allowed' : 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    if (form.organizationId) {
                      e.currentTarget.style.borderColor = '#0891b2'
                      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                    }
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">Choose a vendor...</option>
                  {filteredVendors.map((vendor) => (
                    <option key={vendor.id} value={vendor.id}>
                      {vendor.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* User Dropdown */}
              <div>
                <label
                  style={{
                    display: 'block',
                    fontSize: '0.875rem',
                    fontWeight: '500',
                    color: '#374151',
                    marginBottom: '0.5rem',
                  }}
                >
                  Select User <span style={{ color: '#dc2626' }}>*</span>
                </label>
                <select
                  value={form.userId}
                  onChange={(e) => setForm({ ...form, userId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '0.75rem 1rem',
                    borderRadius: '0.5rem',
                    border: '1px solid #e5e7eb',
                    fontSize: '0.875rem',
                    color: form.userId ? '#111827' : '#9ca3af',
                    outline: 'none',
                    backgroundColor: 'white',
                    cursor: 'pointer',
                    transition: 'all 0.2s ease',
                  }}
                  onFocus={(e) => {
                    e.currentTarget.style.borderColor = '#0891b2'
                    e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                  }}
                  onBlur={(e) => {
                    e.currentTarget.style.borderColor = '#e5e7eb'
                    e.currentTarget.style.boxShadow = 'none'
                  }}
                >
                  <option value="">Choose a user...</option>
                  {filteredUsers.map((user) => (
                    <option key={user.id} value={user.id}>
                      {user.name} ({user.email})
                    </option>
                  ))}
                </select>
              </div>

              {/* Single Entry Fields */}
              {onboardingMethod === 'single' && (
                <>
                  {/* IMEI Number */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      IMEI Number <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter IMEI number"
                      value={form.imeiNumber}
                      onChange={(e) => setForm({ ...form, imeiNumber: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #e5e7eb',
                        fontSize: '0.875rem',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#0891b2'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {/* Device Name */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Device Name <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter device name"
                      value={form.deviceName}
                      onChange={(e) => setForm({ ...form, deviceName: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #e5e7eb',
                        fontSize: '0.875rem',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#0891b2'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>

                  {/* Device Alias */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Device Alias <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <input
                      type="text"
                      placeholder="Enter device alias"
                      value={form.deviceAlias}
                      onChange={(e) => setForm({ ...form, deviceAlias: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #e5e7eb',
                        fontSize: '0.875rem',
                        outline: 'none',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#0891b2'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    />
                  </div>
                  <div>
  <label style={{ 
    display: 'block', 
    fontSize: '0.875rem', 
    fontWeight: '500', 
    color: '#374151', 
    marginBottom: '0.5rem' 
  }}>
    SIM Number <span style={{ color: '#dc2626' }}>*</span>
  </label>
  <input
    type="text"
    placeholder="e.g., 89918740507060221294"
    value={form.simNumber}
    onChange={(e) => {
      // Only allow numbers
      const value = e.target.value.replace(/\D/g, '')
      setForm({ ...form, simNumber: value })
    }}
    maxLength={20}
    style={{
      width: '100%',
      padding: '0.75rem 1rem',
      borderRadius: '0.5rem',
      border: '1px solid #e5e7eb',
      fontSize: '0.875rem',
      outline: 'none',
      transition: 'all 0.2s ease',
    }}
    onFocus={(e) => {
      e.currentTarget.style.borderColor = '#0891b2'
      e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
    }}
    onBlur={(e) => {
      e.currentTarget.style.borderColor = '#e5e7eb'
      e.currentTarget.style.boxShadow = 'none'
    }}
  />
  <p style={{ 
    fontSize: '0.75rem', 
    color: '#6b7280', 
    marginTop: '0.25rem' 
  }}>
    Enter 19-20 digit SIM card number (ICCID)
  </p>
</div>

                  {/* Latitude and Longitude */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Latitude <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., 19.0760"
                        value={form.latitude}
                        onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.5rem',
                          border: '1px solid #e5e7eb',
                          fontSize: '0.875rem',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = '#0891b2'
                          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = '#e5e7eb'
                          e.currentTarget.style.boxShadow = 'none'
                        }}
                      />
                    </div>

                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                        Longitude <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                      </label>
                      <input
                        type="text"
                        placeholder="e.g., 72.8777"
                        value={form.longitude}
                        onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                        style={{
                          width: '100%',
                          padding: '0.75rem 1rem',
                          borderRadius: '0.5rem',
                          border: '1px solid #e5e7eb',
                          fontSize: '0.875rem',
                          outline: 'none',
                          transition: 'all 0.2s ease',
                        }}
                        onFocus={(e) => {
                          e.currentTarget.style.borderColor = '#0891b2'
                          e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                        }}
                        onBlur={(e) => {
                          e.currentTarget.style.borderColor = '#e5e7eb'
                          e.currentTarget.style.boxShadow = 'none'
                        }}
                      />
                    </div>
                  </div>

                  {/* Template Dropdown */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Choose a template <span style={{ color: '#dc2626' }}>*</span>
                    </label>
                    <select
                      value={form.templateId}
                      onChange={(e) => setForm({ ...form, templateId: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #e5e7eb',
                        fontSize: '0.875rem',
                        color: form.templateId ? '#111827' : '#9ca3af',
                        outline: 'none',
                        backgroundColor: 'white',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#0891b2'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <option value="">Select a template...</option>
                      {templates.map((template) => (
                        <option key={template.id} value={template.id}>
                          {template.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Tag Group Dropdown */}
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Choose Tag Group <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>(Optional)</span>
                    </label>
                    <select
                      value={form.tagGroupId}
                      onChange={(e) => setForm({ ...form, tagGroupId: e.target.value })}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #e5e7eb',
                        fontSize: '0.875rem',
                        color: form.tagGroupId ? '#111827' : '#9ca3af',
                        outline: 'none',
                        backgroundColor: 'white',
                        transition: 'all 0.2s ease',
                      }}
                      onFocus={(e) => {
                        e.currentTarget.style.borderColor = '#0891b2'
                        e.currentTarget.style.boxShadow = '0 0 0 3px rgba(8, 145, 178, 0.1)'
                      }}
                      onBlur={(e) => {
                        e.currentTarget.style.borderColor = '#e5e7eb'
                        e.currentTarget.style.boxShadow = 'none'
                      }}
                    >
                      <option value="">Select a tag group...</option>
                      {tagGroups.map((tag) => (
                        <option key={tag.id} value={tag.id}>
                          {tag.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </>
              )}

              {/* Bulk Entry Fields */}
              {onboardingMethod === 'bulk' && (
                <>
                  <div>
                    <button
                      onClick={downloadTemplate}
                      style={{
                        backgroundColor: '#3b82f6',
                        color: 'white',
                        padding: '0.75rem 1.5rem',
                        borderRadius: '0.5rem',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.875rem',
                        fontWeight: '500',
                        width: '100%',
                        transition: 'all 0.2s ease',
                      }}
                      onMouseOver={(e) => {
                        e.currentTarget.style.backgroundColor = '#2563eb'
                      }}
                      onMouseOut={(e) => {
                        e.currentTarget.style.backgroundColor = '#3b82f6'
                      }}
                    >
                      Download Excel File
                    </button>
                  </div>

                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: '500', color: '#374151', marginBottom: '0.5rem' }}>
                      Upload CSV or Excel File
                    </label>
                    <input
                      type="file"
                      accept=".csv,.xlsx,.xls"
                      onChange={(e) => setBulkFile(e.target.files?.[0] || null)}
                      style={{
                        width: '100%',
                        padding: '0.75rem 1rem',
                        borderRadius: '0.5rem',
                        border: '1px solid #e5e7eb',
                        fontSize: '0.875rem',
                        outline: 'none',
                        backgroundColor: 'white',
                        transition: 'all 0.2s ease',
                      }}
                    />
                    {bulkFile && (
                      <p style={{ fontSize: '0.75rem', color: '#10b981', marginTop: '0.5rem' }}>
                        ✓ File selected: {bulkFile.name}
                      </p>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Buttons */}
            <div style={{ marginTop: '2rem', display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
              <button
                onClick={() => setShowModal(false)}
                style={{
                  backgroundColor: 'white',
                  color: '#374151',
                  padding: '0.75rem 2rem',
                  borderRadius: '0.5rem',
                  border: '1px solid #e5e7eb',
                  cursor: 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.backgroundColor = '#f3f4f6'
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.backgroundColor = 'white'
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleSubmit}
                disabled={loading}
                style={{
                  backgroundColor: '#0891b2',
                  color: 'white',
                  padding: '0.75rem 3rem',
                  borderRadius: '0.5rem',
                  border: 'none',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontSize: '0.875rem',
                  fontWeight: '500',
                  opacity: loading ? 0.7 : 1,
                  transition: 'all 0.2s ease',
                }}
                onMouseOver={(e) => {
                  if (!loading) {
                    e.currentTarget.style.backgroundColor = '#0e7490'
                    e.currentTarget.style.transform = 'translateY(-1px)'
                    e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                  }
                }}
                onMouseOut={(e) => {
                  if (!loading) {
                    e.currentTarget.style.backgroundColor = '#0891b2'
                    e.currentTarget.style.transform = 'translateY(0)'
                    e.currentTarget.style.boxShadow = 'none'
                  }
                }}
              >
                {loading ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD MODAL */}
      {selectedDeviceForDashboard && (
        <DashboardModal
          deviceId={selectedDeviceForDashboard.id}
          templateId={selectedDeviceForDashboard.templateId}
          templateName={selectedDeviceForDashboard.templateName}
          isOpen={dashboardModalOpen}
          onClose={() => {
            setDashboardModalOpen(false)
            setSelectedDeviceForDashboard(null)
          }}
        />
      )}
    </div>
  )
} 