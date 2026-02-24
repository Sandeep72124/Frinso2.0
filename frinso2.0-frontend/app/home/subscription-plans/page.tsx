'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  X, Plus, Search, Trash2, CheckCircle, Package, Users, Building2, Cpu,
  CreditCard, Tag, Percent, Eye, AlertTriangle, Clock, User, Smartphone, Wifi
} from 'lucide-react'

type DeviceSelection = 'ALL' | 'SELECTED'
type PlanType = 'ORGANIZATION' | 'VENDOR' | 'DEVICE'
type PlanCategory = 'DASHBOARD' | 'SIM'

interface DeviceDetail {
  id: number
  deviceName: string
  deviceAlias?: string
  imeiNumber?: string
  simNumber?: string
}

interface SubscriptionPlan {
  id: number
  name: string
  description: string
  duration: number
  planType: PlanType
  planCategory?: PlanCategory
  entityId?: number
  entityName?: string
  deviceSelection?: DeviceSelection
  totalDevices?: number
  pricePerDevice?: number
  dashboardPrice?: number
  simPrice?: number
  totalPrice?: number
  offers?: any[]
  deviceDetails?: DeviceDetail[]
  isActive: boolean
  createdAt: string
}

interface EndUser {
  id: number
  name: string
  email: string
  contactNumber: string
  role: string
  organizationId?: number
  vendorId?: number
  organization?: { name: string }
  vendor?: { name: string }
}

const PLAN_TYPES = [
  { value: 'ORGANIZATION' as const, label: 'Organization', icon: Building2, color: '#667eea' },
  { value: 'VENDOR' as const, label: 'Vendor', icon: Users, color: '#f093fb' },
  { value: 'DEVICE' as const, label: 'End User', icon: User, color: '#fa709a' }
]

const DURATION_OPTIONS = [
  { label: '1 Month', value: 30 },
  { label: '3 Months', value: 90 },
  { label: '6 Months', value: 180 },
  { label: '1 Year', value: 365 },
  { label: '3 Years', value: 1095 },
  { label: '5 Years', value: 1825 }
]

export default function SubscriptionPlansPage() {
  const router = useRouter()
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showOfferModal, setShowOfferModal] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<number | null>(null)
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('ALL')
  const [filterCategory, setFilterCategory] = useState('ALL')
  const [deviceSearchTerm, setDeviceSearchTerm] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    planType: 'ORGANIZATION' as PlanType,
    duration: '365',
    entityId: '',
    deviceSelection: 'ALL' as DeviceSelection,
    selectedDevices: [] as string[],
    pricePerDevice: '',
    dashboardPrice: '1250',
    simPrice: '700',
    offers: [] as Array<{ id: string; name: string; discountType: 'PERCENTAGE' | 'FIXED'; discountValue: number }>,
    isActive: true
  })

  const [currentOffer, setCurrentOffer] = useState({
    name: '',
    discountType: 'PERCENTAGE' as 'PERCENTAGE' | 'FIXED',
    discountValue: ''
  })

  const [organizations, setOrganizations] = useState<any[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [endUsers, setEndUsers] = useState<EndUser[]>([])
  const [selectedEntityDevices, setSelectedEntityDevices] = useState<any[]>([])
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' })
  const [planCategory, setPlanCategory] = useState<PlanCategory>('DASHBOARD')
  const [viewDevices, setViewDevices] = useState<DeviceDetail[]>([])
  const [viewDevicesLoading, setViewDevicesLoading] = useState(false)

  useEffect(() => {
    fetchPlans()
    fetchOrganizations()
    fetchVendors()
    fetchDevices()
    fetchEndUsers()
  }, [])

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/organizations', { credentials: 'include' })
      const data = await res.json()
      setOrganizations(data.data || [])
    } catch (error) { console.error('Failed:', error) }
  }

  const fetchVendors = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/vendors', { credentials: 'include' })
      const data = await res.json()
      setVendors(data.vendors || [])
    } catch (error) { console.error('Failed:', error) }
  }

  const fetchDevices = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions', { credentials: 'include' })
      const data = await res.json()
      setDevices(data.devices || [])
    } catch (error) { console.error('Failed:', error) }
  }

  const fetchEndUsers = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/users', { credentials: 'include' })
      const data = await res.json()
      setEndUsers((data.users || []).filter((u: any) => u.role === 'END_USER'))
    } catch (error) { setEndUsers([]) }
  }

  const fetchEntityDevices = async (entityId: string, entityType: PlanType) => {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions', { credentials: 'include' })
      const data = await res.json()
      const allDevices = data.devices || []
      let filtered: any[] = []
      if (entityType === 'ORGANIZATION') filtered = allDevices.filter((d: any) => d.organizationId === parseInt(entityId))
      else if (entityType === 'VENDOR') filtered = allDevices.filter((d: any) => d.vendorId === parseInt(entityId))
      else if (entityType === 'DEVICE') filtered = allDevices.filter((d: any) => d.userId === parseInt(entityId))
      setSelectedEntityDevices(filtered)
    } catch (error) { setSelectedEntityDevices([]) }
  }

  const fetchPlans = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/subscription-plans', { credentials: 'include' })
      const data = await res.json()
      if (data.success) setPlans(data.plans || [])
    } catch (error) { console.error('Failed:', error) }
    finally { setLoading(false) }
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const handleEntitySelect = (entityId: string) => {
    setFormData({ ...formData, entityId, selectedDevices: [] })
    if (formData.planType) fetchEntityDevices(entityId, formData.planType)
  }

  // 🔥 UPDATED: calculateTotalPrice now handles ALL plan types uniformly
  const calculateTotalPrice = () => {
    let total = 0
    const ppd = parseFloat(formData.pricePerDevice) || 0
    const dp = parseFloat(formData.dashboardPrice) || 0
    const sp = parseFloat(formData.simPrice) || 0
    
    // Get device count based on selection mode
    const getDeviceCount = () => {
      if (formData.planType === 'DEVICE') {
        // END_USER: use selection if SELECTED mode, else all devices
        return formData.deviceSelection === 'SELECTED' && formData.selectedDevices.length > 0
          ? formData.selectedDevices.length
          : selectedEntityDevices.length || 1
      }
      // ORG & VENDOR: same logic
      return formData.deviceSelection === 'ALL' 
        ? selectedEntityDevices.length 
        : formData.selectedDevices.length
    }

    const cnt = getDeviceCount()

    if (planCategory === 'SIM') {
      total = sp * cnt
    } else {
      total = ppd * cnt + dp + sp
    }

    formData.offers.forEach(offer => {
      total = offer.discountType === 'PERCENTAGE' ? total - (total * offer.discountValue / 100) : total - offer.discountValue
    })
    return Math.max(0, total)
  }

  const handleAddOffer = () => {
    if (!currentOffer.name || !currentOffer.discountValue) { showToast('Please fill offer details', 'error'); return }
    setFormData({ ...formData, offers: [...formData.offers, { id: Date.now().toString(), name: currentOffer.name, discountType: currentOffer.discountType, discountValue: parseFloat(currentOffer.discountValue) }] })
    setCurrentOffer({ name: '', discountType: 'PERCENTAGE', discountValue: '' })
    setShowOfferModal(false)
    showToast('✓ Offer added!', 'success')
  }

  const handleRemoveOffer = (offerId: string) => {
    setFormData({ ...formData, offers: formData.offers.filter(o => o.id !== offerId) })
  }

  // 🔥 UPDATED: getDeviceDetailsForSubmit handles ALL plan types with selection
  const getDeviceDetailsForSubmit = (): DeviceDetail[] => {
    let devicesToInclude: any[] = []
    
    if (formData.deviceSelection === 'ALL') {
      devicesToInclude = selectedEntityDevices
    } else {
      devicesToInclude = selectedEntityDevices.filter((d: any) => formData.selectedDevices.includes(d.id.toString()))
    }
    
    // Fallback: if no selection but devices exist (e.g., END_USER with ALL)
    if (devicesToInclude.length === 0 && selectedEntityDevices.length > 0) {
      devicesToInclude = selectedEntityDevices
    }
    
    return devicesToInclude.map((d: any) => ({
      id: d.id,
      deviceName: d.deviceName || '',
      deviceAlias: d.deviceAlias || '',
      imeiNumber: d.imeiNumber || '',
      simNumber: d.simNumber || ''
    }))
  }

  // 🔥 UPDATED: handleSubmit validates ALL plan types for device/SIM
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!formData.name) { showToast('Please enter plan name', 'error'); return }
    
    // Price validation based on category
    if (planCategory === 'SIM') {
      if (!formData.simPrice || parseFloat(formData.simPrice) <= 0) { showToast('Please enter valid SIM price', 'error'); return }
    } else {
      if (!formData.pricePerDevice || parseFloat(formData.pricePerDevice) <= 0) { showToast('Please enter valid price per device', 'error'); return }
    }
    
    // Entity selection required for all types
    if (!formData.entityId) {
      const entityLabel = formData.planType === 'ORGANIZATION' ? 'an Organization' : formData.planType === 'VENDOR' ? 'a Vendor' : 'an End User'
      showToast(`Please select ${entityLabel}`, 'error')
      return
    }

    // 🔥 Device validation for ALL plan types (ORG, VENDOR, END_USER)
    if (selectedEntityDevices.length === 0) {
      showToast('No devices found for this entity. Cannot create plan.', 'error')
      return
    }
    if (formData.deviceSelection === 'SELECTED' && formData.selectedDevices.length === 0) {
      showToast('Please select at least one device', 'error')
      return
    }

    try {
      let entityName = ''
      let totalDeviceCount = 0
      let selectedDeviceIds: number[] = []

      if (formData.planType === 'ORGANIZATION') {
        entityName = organizations.find(o => o.id.toString() === formData.entityId)?.name || ''
      } else if (formData.planType === 'VENDOR') {
        entityName = vendors.find(v => v.id.toString() === formData.entityId)?.name || ''
      } else {
        entityName = endUsers.find(u => u.id.toString() === formData.entityId)?.name || ''
      }

      // 🔥 Uniform device count logic for ALL types
      if (formData.deviceSelection === 'ALL') {
        totalDeviceCount = selectedEntityDevices.length
      } else {
        totalDeviceCount = formData.selectedDevices.length
        selectedDeviceIds = formData.selectedDevices.map(d => parseInt(d))
      }

      const deviceDetails = getDeviceDetailsForSubmit()

      const payload = {
        name: formData.name,
        description: formData.description,
        planType: formData.planType,
        duration: parseInt(formData.duration),
        entityId: parseInt(formData.entityId),
        entityName,
        deviceSelection: formData.deviceSelection,
        selectedDevices: selectedDeviceIds,
        deviceDetails: JSON.stringify(deviceDetails),
        totalDevices: totalDeviceCount,
        pricePerDevice: parseFloat(formData.pricePerDevice || '0'),
        dashboardPrice: parseFloat(formData.dashboardPrice || '0'),
        simPrice: parseFloat(formData.simPrice || '0'),
        totalPrice: calculateTotalPrice(),
        offers: JSON.stringify(formData.offers),
        planCategory,
        features: JSON.stringify([]),
        isActive: formData.isActive
      }

      const res = await fetch('http://localhost:3000/api/subscription-plans', {
        method: 'POST', credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })
      const responseData = await res.json()
      if (!res.ok) throw new Error(responseData.error || 'Failed to create plan')
      showToast('✓ Plan created successfully!', 'success')
      setShowForm(false)
      resetForm()
      fetchPlans()
    } catch (error: any) {
      showToast(error.message || 'Failed to create plan', 'error')
    }
  }

  const handleViewPlan = async (plan: SubscriptionPlan) => {
    setSelectedPlan(plan)
    setShowViewModal(true)
    if (plan.deviceDetails && plan.deviceDetails.length > 0) { setViewDevices(plan.deviceDetails); return }
    if (!plan.entityId) { setViewDevices([]); return }
    setViewDevicesLoading(true)
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions', { credentials: 'include' })
      const data = await res.json()
      const allDevices = data.devices || []
      let filtered: any[] = []
      if (plan.planType === 'ORGANIZATION') filtered = allDevices.filter((d: any) => d.organizationId === plan.entityId)
      else if (plan.planType === 'VENDOR') filtered = allDevices.filter((d: any) => d.vendorId === plan.entityId)
      else if (plan.planType === 'DEVICE') filtered = allDevices.filter((d: any) => d.userId === plan.entityId)
      setViewDevices(filtered.map((d: any) => ({ id: d.id, deviceName: d.deviceName || '', deviceAlias: d.deviceAlias || '', imeiNumber: d.imeiNumber || '', simNumber: d.simNumber || '' })))
    } catch (error) { setViewDevices([]) }
    finally { setViewDevicesLoading(false) }
  }

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:3000/api/subscription-plans/${id}`, { method: 'DELETE', credentials: 'include' })
      if (!res.ok) throw new Error('Failed')
      showToast('✓ Plan deleted!', 'success')
      setShowDeleteConfirm(null)
      fetchPlans()
    } catch (error) { showToast('Failed to delete', 'error') }
  }

  const resetForm = () => {
    setFormData({ name: '', description: '', planType: 'ORGANIZATION', duration: '365', entityId: '', deviceSelection: 'ALL', selectedDevices: [], pricePerDevice: '', dashboardPrice: '1250', simPrice: '700', offers: [], isActive: true })
    setSelectedEntityDevices([])
    setPlanCategory('DASHBOARD')
    setDeviceSearchTerm('')
  }

  const filteredPlans = plans.filter(plan => {
    const matchSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchType = filterType === 'ALL' || plan.planType === filterType
    const matchCat = filterCategory === 'ALL' || plan.planCategory === filterCategory
    return matchSearch && matchType && matchCat
  })

  const filteredDevices = selectedEntityDevices.filter(device => {
    const s = deviceSearchTerm.toLowerCase()
    return device.deviceName?.toLowerCase().includes(s) || device.deviceAlias?.toLowerCase().includes(s) || device.imeiNumber?.toLowerCase().includes(s) || device.simNumber?.toLowerCase().includes(s)
  })

  const stats = {
    total: plans.length, active: plans.filter(p => p.isActive).length,
    dashboard: plans.filter(p => p.planCategory === 'DASHBOARD').length,
    sim: plans.filter(p => p.planCategory === 'SIM').length,
    organization: plans.filter(p => p.planType === 'ORGANIZATION').length,
    vendor: plans.filter(p => p.planType === 'VENDOR').length,
    device: plans.filter(p => p.planType === 'DEVICE').length
  }

  const getCategoryBadge = (category?: string) => {
    if (category === 'SIM') return { bg: '#fef3c7', color: '#92400e', border: '#f59e0b', icon: '📶', label: 'SIM Plan' }
    return { bg: '#e0e7ff', color: '#4338ca', border: '#667eea', icon: '📊', label: 'Dashboard Plan' }
  }
  const getPlanGradient = (category?: string) => {
    if (category === 'SIM') return 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)'
    return 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'
  }

  // 🔥 Reusable Device Selection Component for ALL plan types
  const renderDeviceSelection = () => {
    if (!formData.entityId || selectedEntityDevices.length === 0) return null
    
    const isSIM = planCategory === 'SIM'
    const accentColor = isSIM ? '#f59e0b' : '#667eea'
    const bgLight = isSIM ? '#fffbeb' : '#f8fafc'
    const bgAccent = isSIM ? 'linear-gradient(135deg, #fef3c7, #fde68a)' : '#f8fafc'
    const borderColor = isSIM ? '#f59e0b' : '#e2e8f0'
    const textColor = isSIM ? '#92400e' : '#374151'
    const entityLabel = formData.planType === 'ORGANIZATION' ? 'Organization' : formData.planType === 'VENDOR' ? 'Vendor' : 'End User'

    return (
      <div style={{ marginBottom: '20px', padding: '20px', background: bgAccent, borderRadius: '12px', border: `2px solid ${borderColor}` }}>
        <h4 style={{ fontWeight: '800', marginBottom: '16px', color: textColor, fontSize: '16px' }}>
          {isSIM ? '📶 SIM Device Selection' : '📱 Device Selection'} — {entityLabel} ({selectedEntityDevices.length} found)
        </h4>

        {/* ALL / SELECTED toggle */}
        <div style={{ display: 'flex', gap: '12px', marginBottom: '16px' }}>
          {(['ALL', 'SELECTED'] as const).map(sel => (
            <button key={sel} type="button"
              onClick={() => setFormData({ ...formData, deviceSelection: sel, selectedDevices: [] })}
              style={{ flex: 1, padding: '12px', border: `2px solid ${formData.deviceSelection === sel ? accentColor : '#e2e8f0'}`, background: formData.deviceSelection === sel ? accentColor : 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '700', color: formData.deviceSelection === sel ? 'white' : '#64748b' }}>
              {sel === 'ALL' ? `All Devices (${selectedEntityDevices.length})` : 'Select Specific'}
            </button>
          ))}
        </div>

        {/* Device picker when SELECTED */}
        {formData.deviceSelection === 'SELECTED' && (
          <>
            <div style={{ position: 'relative', marginBottom: '12px' }}>
              <input type="text" placeholder="Search devices..." value={deviceSearchTerm} onChange={(e) => setDeviceSearchTerm(e.target.value)} style={{ width: '100%', padding: '12px 16px 12px 44px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', outline: 'none', background: 'white' }} />
              <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', color: '#94a3b8' }} />
            </div>
            <div style={{ maxHeight: '300px', overflowY: 'auto', border: '2px solid #e2e8f0', borderRadius: '10px', background: 'white' }}>
              {filteredDevices.map((device, idx) => (
                <label key={device.id} style={{ display: 'flex', alignItems: 'start', padding: '14px', background: formData.selectedDevices.includes(device.id.toString()) ? (isSIM ? '#fffbeb' : '#eef2ff') : 'white', borderBottom: idx < filteredDevices.length - 1 ? '1px solid #f1f5f9' : 'none', cursor: 'pointer' }}>
                  <input type="checkbox" checked={formData.selectedDevices.includes(device.id.toString())}
                    onChange={(e) => {
                      if (e.target.checked) setFormData({ ...formData, selectedDevices: [...formData.selectedDevices, device.id.toString()] })
                      else setFormData({ ...formData, selectedDevices: formData.selectedDevices.filter(d => d !== device.id.toString()) })
                    }}
                    style={{ width: '20px', height: '20px', marginRight: '12px', marginTop: '4px', cursor: 'pointer', accentColor }} />
                  <div style={{ flex: 1 }}>
                    <p style={{ fontWeight: '700', color: '#1f2937', fontSize: '14px', marginBottom: '4px' }}>{device.deviceName}</p>
                    <p style={{ fontSize: '11px', color: '#6b7280', marginBottom: '4px' }}>{device.deviceAlias || 'No alias'}</p>
                    <div style={{ display: 'flex', gap: '12px', fontSize: '11px' }}>
                      <span style={{ color: '#64748b' }}><strong>IMEI:</strong> {device.imeiNumber || 'N/A'}</span>
                      <span style={{ color: isSIM ? '#f59e0b' : '#64748b', fontWeight: isSIM ? '700' : '400' }}><strong>SIM:</strong> {device.simNumber || 'N/A'}</span>
                    </div>
                  </div>
                </label>
              ))}
            </div>
            {formData.selectedDevices.length === 0 && (
              <div style={{ marginTop: '12px', padding: '12px', background: '#fee2e2', borderRadius: '8px', border: '2px solid #ef4444' }}>
                <p style={{ fontSize: '13px', color: '#991b1b', fontWeight: '600', textAlign: 'center' }}>⚠️ Please select at least one device</p>
              </div>
            )}
          </>
        )}

        {/* Device Preview Summary */}
        <div style={{ marginTop: '16px', padding: '12px', background: 'white', borderRadius: '8px', border: `2px solid ${isSIM ? '#fbbf24' : '#e2e8f0'}` }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
            <span style={{ fontWeight: '700', color: textColor, fontSize: '13px' }}>
              {formData.deviceSelection === 'ALL' ? '✅ All Devices:' : '✅ Selected:'}
            </span>
            <span style={{ fontWeight: '800', fontSize: '16px', color: accentColor, padding: '4px 12px', background: isSIM ? '#fef3c7' : '#eef2ff', borderRadius: '6px' }}>
              {formData.deviceSelection === 'ALL' ? selectedEntityDevices.length : formData.selectedDevices.length}
            </span>
          </div>
          {(() => {
            const preview = formData.deviceSelection === 'ALL' ? selectedEntityDevices.slice(0, 4) : selectedEntityDevices.filter(d => formData.selectedDevices.includes(d.id.toString())).slice(0, 4)
            const total = formData.deviceSelection === 'ALL' ? selectedEntityDevices.length : formData.selectedDevices.length
            if (!preview.length) return null
            return (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                {preview.map((d: any) => (
                  <div key={d.id} style={{ display: 'flex', justifyContent: 'space-between', padding: '5px 8px', background: '#f8fafc', borderRadius: '6px', fontSize: '12px' }}>
                    <span style={{ fontWeight: '600', color: '#374151' }}>{d.deviceName}</span>
                    <span style={{ color: accentColor, fontWeight: '600' }}>
                      {isSIM ? `SIM: ${d.simNumber || 'N/A'}` : `IMEI: ${d.imeiNumber || 'N/A'}`}
                    </span>
                  </div>
                ))}
                {total > 4 && <p style={{ fontSize: '11px', color: '#94a3b8', textAlign: 'center', marginTop: '2px' }}>+{total - 4} more</p>}
              </div>
            )
          })()}
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)', padding: '24px' }}>
      {toast.show && (
        <div style={{ position: 'fixed', top: '24px', right: '24px', background: toast.type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #dc2626)', color: 'white', padding: '16px 28px', borderRadius: '12px', boxShadow: '0 20px 50px rgba(0,0,0,0.3)', zIndex: 10000, fontWeight: '600', animation: 'slideIn 0.4s ease' }}>
          {toast.message}
        </div>
      )}

      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#1a1a2e', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Package style={{ width: '36px', height: '36px', color: '#667eea' }} /> Subscription Plans
          </h1>
          <p style={{ color: '#64748b', fontSize: '15px' }}>Create custom Dashboard & SIM plans with device-level tracking</p>
        </div>

        <div style={{ marginBottom: '24px', display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0' }}>
          <button onClick={() => router.push('/home/Subscription')} style={{ padding: '14px 24px', background: 'transparent', color: '#64748b', border: 'none', borderBottom: '3px solid transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: '700' }}>
            <CreditCard style={{ width: '18px', height: '18px' }} /> Subscriptions
          </button>
          <button style={{ padding: '14px 24px', background: 'white', color: '#6366f1', border: 'none', borderBottom: '3px solid #6366f1', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: '700' }}>
            <Package style={{ width: '18px', height: '18px' }} /> Subscription Plans
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(155px, 1fr))', gap: '14px', marginBottom: '28px' }}>
          <StatCard icon={<Package />} label="Total Plans" value={stats.total} gradient="linear-gradient(135deg, #667eea, #764ba2)" />
          <StatCard icon={<CheckCircle />} label="Active" value={stats.active} gradient="linear-gradient(135deg, #10b981, #059669)" />
          <StatCard icon={<Cpu />} label="Dashboard" value={stats.dashboard} gradient="linear-gradient(135deg, #3b82f6, #1d4ed8)" />
          <StatCard icon={<Wifi />} label="SIM" value={stats.sim} gradient="linear-gradient(135deg, #f59e0b, #d97706)" />
          <StatCard icon={<Building2 />} label="Organization" value={stats.organization} gradient="linear-gradient(135deg, #8b5cf6, #6d28d9)" />
          <StatCard icon={<Users />} label="Vendor" value={stats.vendor} gradient="linear-gradient(135deg, #f093fb, #f5576c)" />
          <StatCard icon={<User />} label="End User" value={stats.device} gradient="linear-gradient(135deg, #fa709a, #fee140)" />
        </div>

        <div style={{ background: 'white', borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '2px solid #f1f5f9', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '12px', flex: 1, flexWrap: 'wrap' }}>
              <div style={{ position: 'relative', minWidth: '220px', flex: 1, maxWidth: '300px' }}>
                <input type="text" placeholder="Search plans..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} style={{ width: '100%', padding: '12px 16px 12px 44px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', outline: 'none' }} />
                <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', color: '#94a3b8' }} />
              </div>
              <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} style={{ padding: '12px 16px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', outline: 'none' }}>
                <option value="ALL">All Categories</option>
                <option value="DASHBOARD">📊 Dashboard</option>
                <option value="SIM">📶 SIM</option>
              </select>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={{ padding: '12px 16px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', outline: 'none' }}>
                <option value="ALL">All Types</option>
                <option value="ORGANIZATION">Organization</option>
                <option value="VENDOR">Vendor</option>
                <option value="DEVICE">End User</option>
              </select>
            </div>
            <button onClick={() => { resetForm(); setShowForm(true) }} style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 15px rgba(102,126,234,0.4)' }}>
              <Plus style={{ width: '18px', height: '18px' }} /> Create Plan
            </button>
          </div>

          <div style={{ padding: '24px', minHeight: '400px' }}>
            {loading ? (
              <div style={{ textAlign: 'center', padding: '60px 0' }}>
                <div style={{ width: '50px', height: '50px', border: '4px solid #f1f5f9', borderTop: '4px solid #667eea', borderRadius: '50%', margin: '0 auto 20px', animation: 'spin 1s linear infinite' }} />
                <p style={{ color: '#64748b' }}>Loading plans...</p>
              </div>
            ) : filteredPlans.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '60px 0' }}>
                <Package style={{ width: '64px', height: '64px', color: '#cbd5e1', margin: '0 auto 16px' }} />
                <p style={{ color: '#64748b', fontSize: '16px' }}>No plans found</p>
                <button onClick={() => { resetForm(); setShowForm(true) }} style={{ marginTop: '16px', padding: '10px 20px', background: '#667eea', color: 'white', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Create First Plan</button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '20px' }}>
                {filteredPlans.map(plan => {
                  const catBadge = getCategoryBadge(plan.planCategory)
                  const gradient = getPlanGradient(plan.planCategory)
                  const deviceList: DeviceDetail[] = plan.deviceDetails || []
                  return (
                    <div key={plan.id} style={{ background: 'white', borderRadius: '16px', border: '2px solid #f1f5f9', overflow: 'hidden', transition: 'all 0.3s' }}
                      onMouseOver={(e) => { e.currentTarget.style.borderColor = plan.planCategory === 'SIM' ? '#f59e0b' : '#667eea'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)' }}
                      onMouseOut={(e) => { e.currentTarget.style.borderColor = '#f1f5f9'; e.currentTarget.style.boxShadow = 'none' }}>
                      <div style={{ background: gradient, padding: '20px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '8px' }}>
                          <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'white', flex: 1 }}>{plan.name}</h3>
                          <span style={{ padding: '4px 10px', background: 'rgba(255,255,255,0.25)', color: 'white', borderRadius: '20px', fontSize: '11px', fontWeight: '700', whiteSpace: 'nowrap' }}>{catBadge.icon} {catBadge.label}</span>
                        </div>
                        <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginBottom: '12px' }}>{plan.entityName || 'N/A'}</p>
                        <div><span style={{ fontSize: '32px', fontWeight: '900', color: 'white' }}>₹{(plan.totalPrice || 0).toLocaleString('en-IN')}</span><span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', marginLeft: '4px' }}>/{plan.duration}d</span></div>
                      </div>
                      <div style={{ padding: '20px' }}>
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                          <span style={{ padding: '4px 10px', background: plan.planType === 'DEVICE' ? '#fce7f3' : plan.planType === 'VENDOR' ? '#fce7f3' : '#e0e7ff', color: plan.planType === 'DEVICE' ? '#be185d' : plan.planType === 'VENDOR' ? '#9d174d' : '#4338ca', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                            {plan.planType === 'DEVICE' ? 'END USER' : plan.planType}
                          </span>
                          {(plan.totalDevices || 0) > 0 && (
                            <span style={{ padding: '4px 10px', background: '#f0fdf4', color: '#166534', borderRadius: '6px', fontSize: '11px', fontWeight: '600', display: 'flex', alignItems: 'center', gap: '4px' }}>
                              <Smartphone style={{ width: '12px', height: '12px' }} /> {plan.totalDevices} Device{(plan.totalDevices || 0) > 1 ? 's' : ''}
                            </span>
                          )}
                        </div>
                        {deviceList.length > 0 && (
                          <div style={{ marginBottom: '14px', padding: '12px', background: plan.planCategory === 'SIM' ? '#fffbeb' : '#f8fafc', borderRadius: '10px', border: `1px solid ${plan.planCategory === 'SIM' ? '#fde68a' : '#e2e8f0'}` }}>
                            <p style={{ fontSize: '11px', fontWeight: '700', color: '#64748b', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>{plan.planCategory === 'SIM' ? '📶 SIM Devices' : '📊 Devices in Plan'}</p>
                            {deviceList.slice(0, 3).map((device, idx) => (
                              <div key={device.id || idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 8px', background: 'white', borderRadius: '6px', marginBottom: idx < Math.min(deviceList.length, 3) - 1 ? '4px' : 0, border: '1px solid #f1f5f9' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                  <div style={{ width: '28px', height: '28px', borderRadius: '6px', background: plan.planCategory === 'SIM' ? '#fef3c7' : '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    {plan.planCategory === 'SIM' ? <Wifi style={{ width: '14px', height: '14px', color: '#f59e0b' }} /> : <Cpu style={{ width: '14px', height: '14px', color: '#667eea' }} />}
                                  </div>
                                  <div>
                                    <p style={{ fontSize: '12px', fontWeight: '700', color: '#1f2937', lineHeight: 1.2 }}>{device.deviceName}</p>
                                    <p style={{ fontSize: '10px', color: '#94a3b8' }}>{plan.planCategory === 'SIM' ? `SIM: ${device.simNumber || 'N/A'}` : `IMEI: ${device.imeiNumber || 'N/A'}`}</p>
                                  </div>
                                </div>
                              </div>
                            ))}
                            {deviceList.length > 3 && <p style={{ fontSize: '11px', color: '#94a3b8', textAlign: 'center', marginTop: '6px', fontWeight: '600' }}>+{deviceList.length - 3} more</p>}
                          </div>
                        )}
                        <div style={{ display: 'flex', gap: '8px', marginTop: '12px' }}>
                          <button onClick={() => handleViewPlan(plan)} style={{ flex: 1, padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '13px' }}><Eye style={{ width: '16px', height: '16px' }} /> View Details</button>
                          <button onClick={() => setShowDeleteConfirm(plan.id)} style={{ flex: 1, padding: '10px', background: '#fee2e2', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px', fontSize: '13px' }}><Trash2 style={{ width: '16px', height: '16px' }} /> Delete</button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ==================== FORM MODAL ==================== */}
      {showForm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px', overflow: 'auto' }}>
          <div style={{ background: 'white', borderRadius: '20px', width: '100%', maxWidth: '900px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '24px 28px', borderBottom: '2px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 10 }}>
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#1a1a2e' }}>✨ Create Subscription Plan</h2>
                <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>Configure pricing with device-level tracking</p>
              </div>
              <button onClick={() => { setShowForm(false); resetForm() }} style={{ padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '10px', cursor: 'pointer' }}>
                <X style={{ width: '20px', height: '20px', color: '#64748b' }} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '28px' }}>
              {/* Category */}
              <div style={{ display: 'flex', gap: '12px', marginBottom: '24px' }}>
                {(['DASHBOARD', 'SIM'] as const).map(cat => (
                  <button key={cat} type="button" onClick={() => setPlanCategory(cat)}
                    style={{ flex: 1, padding: '14px', borderRadius: '10px', border: `2px solid ${planCategory === cat ? (cat === 'SIM' ? '#f59e0b' : '#667eea') : '#e2e8f0'}`, background: planCategory === cat ? `${cat === 'SIM' ? '#f59e0b' : '#667eea'}10` : '#fff', fontWeight: '700', cursor: 'pointer', color: planCategory === cat ? (cat === 'SIM' ? '#f59e0b' : '#667eea') : '#64748b' }}>
                    {cat === 'DASHBOARD' ? '📊 Dashboard Plan' : '📶 SIM Plan'}
                  </button>
                ))}
              </div>

              {/* Plan Type */}
              <div style={{ marginBottom: '24px' }}>
                <label style={labelStyle}>📦 Plan Type <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                  {PLAN_TYPES.map(type => (
                    <button key={type.value} type="button"
                      onClick={() => { setFormData({ ...formData, planType: type.value, entityId: '', selectedDevices: [], deviceSelection: 'ALL' }); setSelectedEntityDevices([]) }}
                      style={{ padding: '16px', border: `2px solid ${formData.planType === type.value ? type.color : '#e2e8f0'}`, borderRadius: '12px', background: formData.planType === type.value ? `${type.color}10` : 'white', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <type.icon style={{ width: '28px', height: '28px', color: formData.planType === type.value ? type.color : '#94a3b8' }} />
                      <span style={{ fontSize: '14px', fontWeight: '700', color: formData.planType === type.value ? type.color : '#64748b' }}>{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Name + Description */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>📝 Plan Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} placeholder="e.g., Premium Organization Plan" required style={inputStyle} />
              </div>
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>📋 Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} placeholder="Brief description..." rows={2} style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} />
              </div>

              {/* Entity Selection - ORGANIZATION */}
              {formData.planType === 'ORGANIZATION' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>🏢 Select Organization <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={formData.entityId} onChange={(e) => handleEntitySelect(e.target.value)} required style={inputStyle}>
                    <option value="">-- Select Organization --</option>
                    {organizations.map(org => <option key={org.id} value={org.id}>{org.name}</option>)}
                  </select>
                </div>
              )}

              {/* Entity Selection - VENDOR */}
              {formData.planType === 'VENDOR' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>👥 Select Vendor <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={formData.entityId} onChange={(e) => handleEntitySelect(e.target.value)} required style={inputStyle}>
                    <option value="">-- Select Vendor --</option>
                    {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                  </select>
                </div>
              )}

              {/* Entity Selection - END USER */}
              {formData.planType === 'DEVICE' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>👤 Select End User <span style={{ color: '#ef4444' }}>*</span></label>
                  {endUsers.length > 0 ? (
                    <select value={formData.entityId} onChange={(e) => handleEntitySelect(e.target.value)} required style={inputStyle}>
                      <option value="">-- Select End User --</option>
                      {endUsers.map(u => <option key={u.id} value={u.id}>{u.name} ({u.email}){u.organization?.name ? ` - ${u.organization.name}` : ''}</option>)}
                    </select>
                  ) : (
                    <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '10px', border: '2px solid #fbbf24' }}>
                      <p style={{ fontSize: '13px', color: '#92400e', textAlign: 'center' }}>⚠️ No End Users found</p>
                    </div>
                  )}
                  {formData.entityId && (() => {
                    const u = endUsers.find(u => u.id.toString() === formData.entityId)
                    if (!u) return null
                    return (
                      <div style={{ marginTop: '12px', padding: '12px 16px', background: '#f0fdf4', borderRadius: '8px', border: '2px solid #86efac', display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: '40px', height: '40px', borderRadius: '50%', background: 'linear-gradient(135deg, #10b981, #059669)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontWeight: '700', fontSize: '16px' }}>{u.name.charAt(0).toUpperCase()}</div>
                        <div>
                          <p style={{ fontSize: '14px', fontWeight: '700', color: '#166534' }}>{u.name}</p>
                          <p style={{ fontSize: '12px', color: '#15803d' }}>{u.email}</p>
                        </div>
                      </div>
                    )
                  })()}
                </div>
              )}

              {/* 🔥 UNIFIED DEVICE SELECTION — Works for ALL plan types (ORG, VENDOR, END_USER) */}
              {formData.entityId && selectedEntityDevices.length > 0 && renderDeviceSelection()}

              {/* No devices warning */}
              {formData.entityId && selectedEntityDevices.length === 0 && (
                <div style={{ marginBottom: '20px', padding: '16px', background: '#fee2e2', borderRadius: '10px', border: '2px solid #ef4444' }}>
                  <p style={{ fontSize: '14px', color: '#991b1b', fontWeight: '600', textAlign: 'center' }}>
                    ⚠️ No devices found for this {formData.planType === 'ORGANIZATION' ? 'organization' : formData.planType === 'VENDOR' ? 'vendor' : 'end user'}. Please assign devices first.
                  </p>
                </div>
              )}

              {/* Duration */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>⏱️ Duration <span style={{ color: '#ef4444' }}>*</span></label>
                <select value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} required style={inputStyle}>
                  {DURATION_OPTIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                </select>
              </div>

              {/* Pricing - Dashboard */}
              {planCategory === 'DASHBOARD' && (
                <div style={{ marginBottom: '20px', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', marginBottom: '16px' }}>💰 Dashboard Pricing</h4>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                    <div>
                      <label style={labelStyle}>Price Per Device (₹) <span style={{ color: '#ef4444' }}>*</span></label>
                      <input type="number" value={formData.pricePerDevice} onChange={(e) => setFormData({ ...formData, pricePerDevice: e.target.value })} placeholder="0.00" min="0" step="0.01" style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>Dashboard Price (₹)</label>
                      <input type="number" value={formData.dashboardPrice} onChange={(e) => setFormData({ ...formData, dashboardPrice: e.target.value })} placeholder="1250" min="0" step="0.01" style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>SIM Price (₹)</label>
                      <input type="number" value={formData.simPrice} onChange={(e) => setFormData({ ...formData, simPrice: e.target.value })} placeholder="700" min="0" step="0.01" style={inputStyle} />
                    </div>
                  </div>
                </div>
              )}

              {/* Pricing - SIM */}
              {planCategory === 'SIM' && (
                <div style={{ marginBottom: '20px', padding: '16px', background: '#fef3c7', borderRadius: '10px', border: '2px solid #fbbf24' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: '700', marginBottom: '12px', color: '#92400e' }}>📶 SIM Pricing</h4>
                  <label style={labelStyle}>SIM Price Per Device (₹) <span style={{ color: '#ef4444' }}>*</span></label>
                  <input type="number" value={formData.simPrice} onChange={(e) => setFormData({ ...formData, simPrice: e.target.value })} placeholder="700" min="0" step="0.01" style={inputStyle} />
                  {(() => {
                    const cnt = formData.deviceSelection === 'ALL' ? selectedEntityDevices.length : formData.selectedDevices.length
                    if (cnt > 0) return <p style={{ fontSize: '12px', color: '#92400e', marginTop: '8px', fontWeight: '600' }}>Total: ₹{(parseFloat(formData.simPrice || '0') * cnt).toFixed(2)} ({cnt} device{cnt > 1 ? 's' : ''})</p>
                    return null
                  })()}
                </div>
              )}

              {/* Offers */}
              <div style={{ marginBottom: '20px', padding: '16px', background: '#fef3c7', borderRadius: '10px', border: '2px solid #fbbf24' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#92400e' }}>🏷️ Offers ({formData.offers.length})</h4>
                  <button type="button" onClick={() => setShowOfferModal(true)} style={{ padding: '8px 16px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>+ Add Offer</button>
                </div>
                {formData.offers.length > 0 ? formData.offers.map(offer => (
                  <div key={offer.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'white', borderRadius: '8px', border: '1px solid #fbbf24', marginBottom: '8px' }}>
                    <div>
                      <p style={{ fontSize: '14px', fontWeight: '700', color: '#374151' }}>{offer.name}</p>
                      <p style={{ fontSize: '12px', color: '#64748b' }}>{offer.discountType === 'PERCENTAGE' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}</p>
                    </div>
                    <button type="button" onClick={() => handleRemoveOffer(offer.id)} style={{ padding: '6px', background: '#fee2e2', border: 'none', borderRadius: '6px', cursor: 'pointer' }}><X style={{ width: '14px', height: '14px', color: '#dc2626' }} /></button>
                  </div>
                )) : <p style={{ fontSize: '13px', color: '#92400e', textAlign: 'center', padding: '16px' }}>No offers added yet</p>}
              </div>

              {/* Total */}
              <div style={{ marginBottom: '24px', padding: '20px', background: planCategory === 'SIM' ? '#fffbeb' : '#eef2ff', borderRadius: '12px', border: `2px solid ${planCategory === 'SIM' ? '#f59e0b' : '#667eea'}` }}>
                <p style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '8px' }}>💰 Total Price</p>
                <p style={{ fontSize: '36px', fontWeight: '900', color: planCategory === 'SIM' ? '#f59e0b' : '#667eea' }}>₹{calculateTotalPrice().toLocaleString('en-IN')}</p>
              </div>

              {/* Submit */}
              <button type="submit" style={{ width: '100%', padding: '16px', background: planCategory === 'SIM' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #667eea, #764ba2)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', boxShadow: `0 10px 30px ${planCategory === 'SIM' ? 'rgba(245,158,11,0.4)' : 'rgba(102,126,234,0.4)'}` }}>
                {planCategory === 'SIM' ? '📶 CREATE SIM PLAN' : '📊 CREATE DASHBOARD PLAN'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ==================== OFFER MODAL ==================== */}
      {showOfferModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '20px', padding: '28px', maxWidth: '450px', width: '100%', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#1a1a2e' }}>🏷️ Add Offer</h3>
              <button onClick={() => setShowOfferModal(false)} style={{ padding: '8px', background: '#f1f5f9', border: 'none', borderRadius: '8px', cursor: 'pointer' }}><X style={{ width: '18px', height: '18px', color: '#64748b' }} /></button>
            </div>
            <div style={{ marginBottom: '16px' }}><label style={labelStyle}>Offer Name <span style={{ color: '#ef4444' }}>*</span></label><input type="text" value={currentOffer.name} onChange={(e) => setCurrentOffer({ ...currentOffer, name: e.target.value })} placeholder="e.g., New Year Special" style={inputStyle} /></div>
            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>Discount Type</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                {(['PERCENTAGE', 'FIXED'] as const).map(dt => (
                  <button key={dt} type="button" onClick={() => setCurrentOffer({ ...currentOffer, discountType: dt })}
                    style={{ padding: '12px', border: `2px solid ${currentOffer.discountType === dt ? '#667eea' : '#e2e8f0'}`, background: currentOffer.discountType === dt ? '#667eea10' : 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: currentOffer.discountType === dt ? '#667eea' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                    {dt === 'PERCENTAGE' ? <><Percent style={{ width: '16px', height: '16px' }} /> Percentage</> : <><Tag style={{ width: '16px', height: '16px' }} /> Fixed</>}
                  </button>
                ))}
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}><label style={labelStyle}>Discount Value <span style={{ color: '#ef4444' }}>*</span></label><input type="number" value={currentOffer.discountValue} onChange={(e) => setCurrentOffer({ ...currentOffer, discountValue: e.target.value })} placeholder={currentOffer.discountType === 'PERCENTAGE' ? 'e.g., 10' : 'e.g., 1000'} min="0" step="0.01" style={inputStyle} /></div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setShowOfferModal(false)} style={{ flex: 1, padding: '12px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>Cancel</button>
              <button onClick={handleAddOffer} style={{ flex: 1, padding: '12px', background: '#667eea', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>Add Offer</button>
            </div>
          </div>
        </div>
      )}

      {/* ==================== VIEW MODAL ==================== */}
      {showViewModal && selectedPlan && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px', overflow: 'auto' }}>
          <div style={{ background: 'white', borderRadius: '20px', maxWidth: '750px', width: '100%', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ background: getPlanGradient(selectedPlan.planCategory), padding: '30px', position: 'relative' }}>
              <button onClick={() => { setShowViewModal(false); setViewDevices([]) }} style={{ position: 'absolute', top: '16px', right: '16px', padding: '8px', background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '8px', cursor: 'pointer', color: 'white' }}><X style={{ width: '18px', height: '18px' }} /></button>
              <span style={{ padding: '4px 12px', background: 'rgba(255,255,255,0.25)', borderRadius: '20px', fontSize: '12px', fontWeight: '700', color: 'white' }}>{selectedPlan.planCategory === 'SIM' ? '📶 SIM Plan' : '📊 Dashboard Plan'}</span>
              <h2 style={{ fontSize: '28px', fontWeight: '900', color: 'white', marginTop: '12px', marginBottom: '8px' }}>{selectedPlan.name}</h2>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)' }}>{selectedPlan.description || 'No description'}</p>
              <div style={{ marginTop: '20px' }}><span style={{ fontSize: '42px', fontWeight: '900', color: 'white' }}>₹{(selectedPlan.totalPrice || 0).toLocaleString('en-IN')}</span><span style={{ fontSize: '16px', color: 'rgba(255,255,255,0.8)', marginLeft: '4px' }}>/{selectedPlan.duration} days</span></div>
            </div>
            <div style={{ padding: '28px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px', marginBottom: '24px' }}>
                <InfoItem label={selectedPlan.planType === 'DEVICE' ? 'End User' : selectedPlan.planType === 'VENDOR' ? 'Vendor' : 'Organization'} value={selectedPlan.entityName || 'N/A'} />
                <InfoItem label="Plan Type" value={selectedPlan.planType === 'DEVICE' ? 'END USER' : selectedPlan.planType} />
                <InfoItem label="Category" value={selectedPlan.planCategory === 'SIM' ? '📶 SIM Plan' : '📊 Dashboard Plan'} />
                <InfoItem label="Duration" value={`${selectedPlan.duration} days`} />
                {selectedPlan.planCategory === 'DASHBOARD' && <InfoItem label="Price/Device" value={`₹${selectedPlan.pricePerDevice || 0}`} />}
                {selectedPlan.dashboardPrice ? <InfoItem label="Dashboard Price" value={`₹${selectedPlan.dashboardPrice}`} /> : null}
                {selectedPlan.simPrice ? <InfoItem label="SIM Price" value={`₹${selectedPlan.simPrice}${selectedPlan.planCategory === 'SIM' ? ' /device' : ''}`} /> : null}
                <InfoItem label="Total Devices" value={(viewDevices.length || selectedPlan.totalDevices || 0).toString()} />
              </div>

              {viewDevicesLoading ? (
                <div style={{ textAlign: 'center', padding: '30px 0' }}>
                  <div style={{ width: '36px', height: '36px', border: '3px solid #f1f5f9', borderTop: `3px solid ${selectedPlan.planCategory === 'SIM' ? '#f59e0b' : '#667eea'}`, borderRadius: '50%', margin: '0 auto 12px', animation: 'spin 1s linear infinite' }} />
                  <p style={{ fontSize: '13px', color: '#64748b' }}>Loading devices...</p>
                </div>
              ) : viewDevices.length > 0 ? (
                <div style={{ marginBottom: '24px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: '800', color: '#1a1a2e', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {selectedPlan.planCategory === 'SIM' ? <Wifi style={{ width: '20px', height: '20px', color: '#f59e0b' }} /> : <Cpu style={{ width: '20px', height: '20px', color: '#667eea' }} />}
                    {selectedPlan.planCategory === 'SIM' ? 'SIM Devices' : 'Devices in Plan'} <span style={{ fontSize: '12px', fontWeight: '500', color: '#64748b' }}>({viewDevices.length})</span>
                  </h4>
                  <div style={{ border: `2px solid ${selectedPlan.planCategory === 'SIM' ? '#fde68a' : '#e2e8f0'}`, borderRadius: '12px', overflow: 'hidden' }}>
                    <div style={{ display: 'grid', gridTemplateColumns: selectedPlan.planCategory === 'SIM' ? '1.2fr 1fr 1.2fr' : '1.2fr 1.2fr 1fr', padding: '12px 16px', background: selectedPlan.planCategory === 'SIM' ? '#fef3c7' : '#f1f5f9', fontWeight: '700', fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      <span>Device Name</span>
                      {selectedPlan.planCategory === 'SIM' ? <><span>IMEI Number</span><span style={{ color: '#92400e' }}>📶 SIM Number</span></> : <><span style={{ color: '#4338ca' }}>📊 IMEI Number</span><span>SIM Number</span></>}
                    </div>
                    {viewDevices.map((device, idx) => (
                      <div key={device.id || idx} style={{ display: 'grid', gridTemplateColumns: selectedPlan.planCategory === 'SIM' ? '1.2fr 1fr 1.2fr' : '1.2fr 1.2fr 1fr', padding: '14px 16px', borderTop: '1px solid #f1f5f9', background: idx % 2 === 0 ? 'white' : '#fafafa', alignItems: 'center' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div style={{ width: '36px', height: '36px', borderRadius: '8px', flexShrink: 0, background: selectedPlan.planCategory === 'SIM' ? 'linear-gradient(135deg, #fef3c7, #fde68a)' : 'linear-gradient(135deg, #e0e7ff, #c7d2fe)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            {selectedPlan.planCategory === 'SIM' ? <Wifi style={{ width: '16px', height: '16px', color: '#f59e0b' }} /> : <Cpu style={{ width: '16px', height: '16px', color: '#667eea' }} />}
                          </div>
                          <div>
                            <p style={{ fontSize: '14px', fontWeight: '700', color: '#1f2937' }}>{device.deviceName}</p>
                            {device.deviceAlias && <p style={{ fontSize: '11px', color: '#94a3b8' }}>{device.deviceAlias}</p>}
                          </div>
                        </div>
                        {selectedPlan.planCategory === 'SIM' ? (
                          <><span style={{ fontSize: '13px', color: '#64748b', fontFamily: 'monospace' }}>{device.imeiNumber || 'N/A'}</span><span style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: '700', color: '#92400e', background: '#fef3c7', padding: '4px 10px', borderRadius: '6px', border: '1px solid #fde68a' }}>📶 {device.simNumber || 'N/A'}</span></>
                        ) : (
                          <><span style={{ fontSize: '13px', fontFamily: 'monospace', fontWeight: '700', color: '#4338ca', background: '#e0e7ff', padding: '4px 10px', borderRadius: '6px', border: '1px solid #c7d2fe' }}>📊 {device.imeiNumber || 'N/A'}</span><span style={{ fontSize: '13px', color: '#64748b', fontFamily: 'monospace' }}>{device.simNumber || 'N/A'}</span></>
                        )}
                      </div>
                    ))}
                  </div>
                  <div style={{ marginTop: '12px', padding: '12px 16px', background: selectedPlan.planCategory === 'SIM' ? '#fffbeb' : '#eef2ff', borderRadius: '8px', border: `1px solid ${selectedPlan.planCategory === 'SIM' ? '#fde68a' : '#c7d2fe'}`, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span style={{ fontSize: '13px', fontWeight: '600', color: '#64748b' }}>{selectedPlan.planCategory === 'SIM' ? `📶 SIM active on ${viewDevices.length} device${viewDevices.length !== 1 ? 's' : ''}` : `📊 Dashboard linked to ${viewDevices.length} device${viewDevices.length !== 1 ? 's' : ''}`}</span>
                    <span style={{ fontSize: '14px', fontWeight: '800', color: selectedPlan.planCategory === 'SIM' ? '#f59e0b' : '#667eea', padding: '4px 12px', background: selectedPlan.planCategory === 'SIM' ? '#fef3c7' : '#e0e7ff', borderRadius: '6px' }}>{viewDevices.length} Device{viewDevices.length !== 1 ? 's' : ''}</span>
                  </div>
                </div>
              ) : (
                <div style={{ marginBottom: '24px', padding: '20px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0', textAlign: 'center' }}>
                  <Smartphone style={{ width: '40px', height: '40px', color: '#cbd5e1', margin: '0 auto 10px' }} />
                  <p style={{ fontSize: '14px', color: '#64748b' }}>No device details available</p>
                </div>
              )}

              {selectedPlan.offers && selectedPlan.offers.length > 0 && (
                <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '10px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#92400e', marginBottom: '12px' }}>🏷️ Active Offers</h4>
                  {selectedPlan.offers.map((offer: any, i: number) => (
                    <div key={i} style={{ padding: '8px 12px', background: 'white', borderRadius: '6px', marginBottom: '8px' }}>
                      <p style={{ fontSize: '13px', fontWeight: '700', color: '#374151' }}>{offer.name}</p>
                      <p style={{ fontSize: '12px', color: '#64748b' }}>{offer.discountType === 'PERCENTAGE' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ==================== DELETE CONFIRM ==================== */}
      {showDeleteConfirm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '20px', padding: '32px', maxWidth: '400px', width: '100%', textAlign: 'center', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <AlertTriangle style={{ width: '64px', height: '64px', color: '#dc2626', margin: '0 auto 20px' }} />
            <h3 style={{ fontSize: '22px', fontWeight: '800', color: '#1a1a2e', marginBottom: '10px' }}>Delete Plan?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '28px' }}>This action cannot be undone.</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setShowDeleteConfirm(null)} style={{ flex: 1, padding: '14px', background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}>Cancel</button>
              <button onClick={() => handleDelete(showDeleteConfirm)} style={{ flex: 1, padding: '14px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}>Delete</button>
            </div>
          </div>
        </div>
      )}

      <style jsx>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>
    </div>
  )
}

function StatCard({ icon, label, value, gradient }: any) {
  return (
    <div style={{ background: 'white', borderRadius: '14px', padding: '18px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '14px' }}>
      <div style={{ width: '48px', height: '48px', background: gradient, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', flexShrink: 0 }}>{icon}</div>
      <div>
        <p style={{ fontSize: '26px', fontWeight: '800', color: '#1a1a2e', lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '500', marginTop: '4px' }}>{label}</p>
      </div>
    </div>
  )
}

function InfoItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
      <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', marginBottom: '4px' }}>{label}</p>
      <p style={{ fontSize: '14px', color: '#0f172a', fontWeight: '700' }}>{value}</p>
    </div>
  )
}

const labelStyle: React.CSSProperties = { fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '10px', display: 'block' }
const inputStyle: React.CSSProperties = { width: '100%', padding: '14px 16px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', outline: 'none', transition: 'border-color 0.2s' }