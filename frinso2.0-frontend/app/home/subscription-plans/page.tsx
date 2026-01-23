'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  X, Plus, Search, Trash2, CheckCircle, Package, Users, Building2, Cpu,
  CreditCard, Tag, Percent, Eye, AlertTriangle, Clock, User
} from 'lucide-react'

interface SubscriptionPlan {
  id: number
  name: string
  description: string
  duration: number
  planType: 'ORGANIZATION' | 'VENDOR' | 'DEVICE'
  entityId?: number
  entityName?: string
  deviceSelection?: 'ALL' | 'SELECTED'
  totalDevices?: number
  pricePerDevice?: number
  dashboardPrice?: number
  simPrice?: number
  totalPrice?: number
  offers?: any[]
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
  { value: 'ORGANIZATION', label: 'Organization', icon: Building2, color: '#667eea' },
  { value: 'VENDOR', label: 'Vendor', icon: Users, color: '#f093fb' },
  { value: 'DEVICE', label: 'End User', icon: User, color: '#fa709a' }  // Changed label to End User
]

const DURATION_OPTIONS = [
  { label: '1 Month', value: 30 },
  { label: '3 Months', value: 90 },
  { label: '6 Months', value: 180 },
  { label: '1 Year', value: 365 },
  { label: '2 Years', value: 730 }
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

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    planType: 'ORGANIZATION' as 'ORGANIZATION' | 'VENDOR' | 'DEVICE',
    duration: '365',
    entityId: '',
    deviceSelection: 'ALL' as 'ALL' | 'SELECTED',
    selectedDevices: [] as string[],
    pricePerDevice: '',
    dashboardPrice: '1250',
    simPrice: '700',
    offers: [] as Array<{
      id: string
      name: string
      discountType: 'PERCENTAGE' | 'FIXED'
      discountValue: number
    }>,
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
  const [endUsers, setEndUsers] = useState<EndUser[]>([])  // NEW: End Users list
  const [selectedEntityDevices, setSelectedEntityDevices] = useState<any[]>([])
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' })

  useEffect(() => {
    fetchPlans()
    fetchOrganizations()
    fetchVendors()
    fetchDevices()
    fetchEndUsers()  // NEW: Fetch end users
  }, [])

  const fetchOrganizations = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/organizations')
      const data = await res.json()
      setOrganizations(data.data || [])
    } catch (error) {
      console.error('Failed:', error)
    }
  }

  const fetchVendors = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/vendors')
      const data = await res.json()
      setVendors(data.vendors || [])
    } catch (error) {
      console.error('Failed:', error)
    }
  }

  const fetchDevices = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions')
      const data = await res.json()
      setDevices(data.devices || [])
    } catch (error) {
      console.error('Failed:', error)
    }
  }

  // NEW: Fetch End Users (AppUsers with END_USER role)
  const fetchEndUsers = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/users')
      const data = await res.json()
      // Filter only END_USER role
      const endUsersList = (data.users || []).filter((u: any) => u.role === 'END_USER')
      setEndUsers(endUsersList)
    } catch (error) {
      console.error('Failed to fetch end users:', error)
      setEndUsers([])
    }
  }

  const fetchEntityDevices = async (entityId: string, entityType: 'ORGANIZATION' | 'VENDOR') => {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions')
      const data = await res.json()
      const allDevices = data.devices || []
      
      let filtered = []
      if (entityType === 'ORGANIZATION') {
        filtered = allDevices.filter((d: any) => d.organizationId === parseInt(entityId))
      } else if (entityType === 'VENDOR') {
        filtered = allDevices.filter((d: any) => d.vendorId === parseInt(entityId))
      }
      
      setSelectedEntityDevices(filtered)
    } catch (error) {
      setSelectedEntityDevices([])
    }
  }

  const fetchPlans = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/subscription-plans')
      const data = await res.json()
      if (data.success) {
        setPlans(data.plans || [])
      }
    } catch (error) {
      console.error('Failed:', error)
    } finally {
      setLoading(false)
    }
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const handleEntitySelect = (entityId: string) => {
    setFormData({ ...formData, entityId, selectedDevices: [] })
    if (formData.planType === 'ORGANIZATION' || formData.planType === 'VENDOR') {
      fetchEntityDevices(entityId, formData.planType)
    }
  }

  const calculateTotalPrice = () => {
    let total = 0
    const pricePerDevice = parseFloat(formData.pricePerDevice) || 0
    const dashPrice = parseFloat(formData.dashboardPrice) || 0
    const simPrice = parseFloat(formData.simPrice) || 0
    
    if (formData.planType === 'ORGANIZATION' || formData.planType === 'VENDOR') {
      if (formData.deviceSelection === 'ALL') {
        total = pricePerDevice * selectedEntityDevices.length
      } else {
        total = pricePerDevice * formData.selectedDevices.length
      }
      total += dashPrice + simPrice
    } else if (formData.planType === 'DEVICE') {
      // For END USER plan - single user, calculate base price
      total = pricePerDevice + dashPrice + simPrice
    }
    
    // Apply offers
    formData.offers.forEach(offer => {
      if (offer.discountType === 'PERCENTAGE') {
        total = total - (total * offer.discountValue / 100)
      } else {
        total = total - offer.discountValue
      }
    })
    
    return Math.max(0, total)
  }

  const handleAddOffer = () => {
    if (!currentOffer.name || !currentOffer.discountValue) {
      showToast('Please fill offer details', 'error')
      return
    }
    
    const newOffer = {
      id: Date.now().toString(),
      name: currentOffer.name,
      discountType: currentOffer.discountType,
      discountValue: parseFloat(currentOffer.discountValue)
    }
    
    setFormData({ ...formData, offers: [...formData.offers, newOffer] })
    setCurrentOffer({ name: '', discountType: 'PERCENTAGE', discountValue: '' })
    setShowOfferModal(false)
    showToast('✓ Offer added!', 'success')
  }

  const handleRemoveOffer = (offerId: string) => {
    setFormData({ ...formData, offers: formData.offers.filter(o => o.id !== offerId) })
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!formData.name || !formData.pricePerDevice) {
      showToast('Please fill all required fields', 'error')
      return
    }

    // For Organization/Vendor - entityId required
    if ((formData.planType === 'ORGANIZATION' || formData.planType === 'VENDOR') && !formData.entityId) {
      showToast('Please select an entity', 'error')
      return
    }

    // For DEVICE (End User) - entityId required
    if (formData.planType === 'DEVICE' && !formData.entityId) {
      showToast('Please select an End User', 'error')
      return
    }

    try {
      let entityName = ''
      let totalDeviceCount = 0
      let selectedDeviceIds: number[] = []

      if (formData.planType === 'ORGANIZATION') {
        const org = organizations.find(o => o.id.toString() === formData.entityId)
        entityName = org?.name || ''
        totalDeviceCount = formData.deviceSelection === 'ALL' 
          ? selectedEntityDevices.length 
          : formData.selectedDevices.length
        selectedDeviceIds = formData.deviceSelection === 'SELECTED' 
          ? formData.selectedDevices.map(d => parseInt(d))
          : []
      } else if (formData.planType === 'VENDOR') {
        const vendor = vendors.find(v => v.id.toString() === formData.entityId)
        entityName = vendor?.name || ''
        totalDeviceCount = formData.deviceSelection === 'ALL' 
          ? selectedEntityDevices.length 
          : formData.selectedDevices.length
        selectedDeviceIds = formData.deviceSelection === 'SELECTED' 
          ? formData.selectedDevices.map(d => parseInt(d))
          : []
      } else {
        // DEVICE plan - store End User info
        const selectedUser = endUsers.find(u => u.id.toString() === formData.entityId)
        entityName = selectedUser?.name || ''
        totalDeviceCount = 1  // Single user plan
      }

      const payload = {
        name: formData.name,
        description: formData.description,
        planType: formData.planType,
        duration: parseInt(formData.duration),
        entityId: parseInt(formData.entityId),  // This stores the userId for END_USER plans
        entityName,
        deviceSelection: formData.planType === 'DEVICE' ? 'SINGLE' : formData.deviceSelection,
        selectedDevices: selectedDeviceIds,
        totalDevices: totalDeviceCount,
        pricePerDevice: parseFloat(formData.pricePerDevice),
        dashboardPrice: parseFloat(formData.dashboardPrice),
        simPrice: parseFloat(formData.simPrice),
        totalPrice: calculateTotalPrice(),
        offers: JSON.stringify(formData.offers),
        features: JSON.stringify([]),
        isActive: formData.isActive
      }

      const res = await fetch('http://localhost:3000/api/subscription-plans', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      if (!res.ok) throw new Error('Failed')

      showToast('✓ Plan created successfully!', 'success')
      setShowForm(false)
      resetForm()
      fetchPlans()
    } catch (error) {
      showToast('Failed to create plan', 'error')
    }
  }

  const handleDelete = async (id: number) => {
    try {
      const res = await fetch(`http://localhost:3000/api/subscription-plans/${id}`, {
        method: 'DELETE'
      })
      if (!res.ok) throw new Error('Failed')
      showToast('✓ Plan deleted!', 'success')
      setShowDeleteConfirm(null)
      fetchPlans()
    } catch (error) {
      showToast('Failed to delete', 'error')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      planType: 'ORGANIZATION',
      duration: '365',
      entityId: '',
      deviceSelection: 'ALL',
      selectedDevices: [],
      pricePerDevice: '',
      dashboardPrice: '1250',
      simPrice: '700',
      offers: [],
      isActive: true
    })
    setSelectedEntityDevices([])
  }

  const filteredPlans = plans.filter(plan => {
    const matchesSearch = plan.name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'ALL' || plan.planType === filterType
    return matchesSearch && matchesType
  })

  const stats = {
    total: plans.length,
    active: plans.filter(p => p.isActive).length,
    organization: plans.filter(p => p.planType === 'ORGANIZATION').length,
    vendor: plans.filter(p => p.planType === 'VENDOR').length,
    device: plans.filter(p => p.planType === 'DEVICE').length
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)', padding: '24px' }}>
      {toast.show && (
        <div style={{
          position: 'fixed', top: '24px', right: '24px',
          background: toast.type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #ef4444, #dc2626)',
          color: 'white', padding: '16px 28px', borderRadius: '12px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.3)', zIndex: 10000,
          fontWeight: '600', animation: 'slideIn 0.4s ease'
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ maxWidth: '1600px', margin: '0 auto' }}>
        <div style={{ marginBottom: '28px' }}>
          <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#1a1a2e', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <Package style={{ width: '36px', height: '36px', color: '#667eea' }} />
            Subscription Plans
          </h1>
          <p style={{ color: '#64748b', fontSize: '15px' }}>
            Create custom pricing plans for organizations, vendors, and end users
          </p>
        </div>

        <div style={{ marginBottom: '24px', display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0' }}>
          <button onClick={() => router.push('/home/Subscription')}
            style={{ padding: '14px 24px', background: 'transparent', color: '#64748b', border: 'none', borderBottom: '3px solid transparent', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: '700' }}>
            <CreditCard style={{ width: '18px', height: '18px' }} />
            Subscriptions
          </button>
          <button style={{ padding: '14px 24px', background: 'white', color: '#6366f1', border: 'none', borderBottom: '3px solid #6366f1', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '15px', fontWeight: '700' }}>
            <Package style={{ width: '18px', height: '18px' }} />
            Subscription Plans
          </button>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '16px', marginBottom: '28px' }}>
          <StatCard icon={<Package />} label="Total Plans" value={stats.total} gradient="linear-gradient(135deg, #667eea 0%, #764ba2 100%)" />
          <StatCard icon={<CheckCircle />} label="Active" value={stats.active} gradient="linear-gradient(135deg, #10b981 0%, #059669 100%)" />
          <StatCard icon={<Building2 />} label="Organization" value={stats.organization} gradient="linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)" />
          <StatCard icon={<Users />} label="Vendor" value={stats.vendor} gradient="linear-gradient(135deg, #f093fb 0%, #f5576c 100%)" />
          <StatCard icon={<User />} label="End User" value={stats.device} gradient="linear-gradient(135deg, #fa709a 0%, #fee140 100%)" />
        </div>

        <div style={{ background: 'white', borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          <div style={{ padding: '20px 24px', borderBottom: '2px solid #f1f5f9', display: 'flex', gap: '12px', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '12px', flex: 1 }}>
              <div style={{ position: 'relative', minWidth: '240px', flex: 1, maxWidth: '320px' }}>
                <input type="text" placeholder="Search plans..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                  style={{ width: '100%', padding: '12px 16px 12px 44px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', outline: 'none' }} />
                <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', color: '#94a3b8' }} />
              </div>
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)}
                style={{ padding: '12px 16px', border: '2px solid #e2e8f0', borderRadius: '10px', fontSize: '14px', fontWeight: '500', cursor: 'pointer', outline: 'none' }}>
                <option value="ALL">All Types</option>
                <option value="ORGANIZATION">Organization</option>
                <option value="VENDOR">Vendor</option>
                <option value="DEVICE">End User</option>
              </select>
            </div>
            <button onClick={() => { resetForm(); setShowForm(true) }}
              style={{ padding: '12px 24px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 15px rgba(102, 126, 234, 0.4)' }}>
              <Plus style={{ width: '18px', height: '18px' }} />
              Create Plan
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
                <button onClick={() => { resetForm(); setShowForm(true) }}
                  style={{ marginTop: '16px', padding: '10px 20px', background: '#667eea', color: 'white', border: 'none', borderRadius: '8px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                  Create First Plan
                </button>
              </div>
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
                {filteredPlans.map(plan => (
                  <div key={plan.id} style={{ background: 'white', borderRadius: '16px', border: '2px solid #f1f5f9', overflow: 'hidden', transition: 'all 0.3s' }}
                    onMouseOver={(e) => { e.currentTarget.style.borderColor = '#667eea'; e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)' }}
                    onMouseOut={(e) => { e.currentTarget.style.borderColor = '#f1f5f9'; e.currentTarget.style.boxShadow = 'none' }}>
                    <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '20px' }}>
                      <h3 style={{ fontSize: '20px', fontWeight: '800', color: 'white', marginBottom: '8px' }}>{plan.name}</h3>
                      <p style={{ fontSize: '13px', color: 'rgba(255,255,255,0.8)', marginBottom: '12px' }}>{plan.entityName || 'N/A'}</p>
                      <div style={{ marginTop: '12px' }}>
                        <span style={{ fontSize: '32px', fontWeight: '900', color: 'white' }}>₹{(plan.totalPrice || 0).toLocaleString('en-IN')}</span>
                        <span style={{ fontSize: '14px', color: 'rgba(255,255,255,0.8)', marginLeft: '4px' }}>/{plan.duration}d</span>
                      </div>
                    </div>
                    <div style={{ padding: '20px' }}>
                      <div style={{ display: 'flex', gap: '8px', marginBottom: '12px', flexWrap: 'wrap' }}>
                        <span style={{ padding: '4px 10px', background: plan.planType === 'DEVICE' ? '#fce7f3' : '#e0e7ff', color: plan.planType === 'DEVICE' ? '#be185d' : '#4338ca', borderRadius: '6px', fontSize: '11px', fontWeight: '700' }}>
                          {plan.planType === 'DEVICE' ? 'END USER' : plan.planType}
                        </span>
                        {plan.totalDevices && plan.planType !== 'DEVICE' && (
                          <span style={{ padding: '4px 10px', background: '#f1f5f9', color: '#475569', borderRadius: '6px', fontSize: '11px', fontWeight: '600' }}>
                            {plan.totalDevices} Device{plan.totalDevices > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
                        <button onClick={() => { setSelectedPlan(plan); setShowViewModal(true) }}
                          style={{ flex: 1, padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: '#475569', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <Eye style={{ width: '16px', height: '16px' }} /> View
                        </button>
                        <button onClick={() => setShowDeleteConfirm(plan.id)}
                          style={{ flex: 1, padding: '10px', background: '#fee2e2', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '600', color: '#dc2626', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}>
                          <Trash2 style={{ width: '16px', height: '16px' }} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px', overflow: 'auto' }}>
          <div style={{ background: 'white', borderRadius: '20px', width: '100%', maxWidth: '900px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ padding: '24px 28px', borderBottom: '2px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 10 }}>
              <div>
                <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#1a1a2e' }}>✨ Create Subscription Plan</h2>
                <p style={{ fontSize: '14px', color: '#64748b', marginTop: '4px' }}>Configure custom pricing for your entities</p>
              </div>
              <button onClick={() => { setShowForm(false); resetForm() }}
                style={{ padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '10px', cursor: 'pointer' }}>
                <X style={{ width: '20px', height: '20px', color: '#64748b' }} />
              </button>
            </div>

            <form onSubmit={handleSubmit} style={{ padding: '28px' }}>
              {/* Plan Type */}
              <div style={{ marginBottom: '24px' }}>
                <label style={labelStyle}>📦 Plan Type <span style={{ color: '#ef4444' }}>*</span></label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '12px' }}>
                  {PLAN_TYPES.map(type => (
                    <button key={type.value} type="button"
                      onClick={() => {
                        setFormData({ ...formData, planType: type.value as any, entityId: '', selectedDevices: [] })
                        setSelectedEntityDevices([])
                      }}
                      style={{
                        padding: '16px', border: `2px solid ${formData.planType === type.value ? type.color : '#e2e8f0'}`,
                        borderRadius: '12px', background: formData.planType === type.value ? `${type.color}10` : 'white',
                        cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px'
                      }}>
                      <type.icon style={{ width: '28px', height: '28px', color: formData.planType === type.value ? type.color : '#94a3b8' }} />
                      <span style={{ fontSize: '14px', fontWeight: '700', color: formData.planType === type.value ? type.color : '#64748b' }}>{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Plan Name */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>📝 Plan Name <span style={{ color: '#ef4444' }}>*</span></label>
                <input type="text" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Premium Organization Plan" required style={inputStyle} />
              </div>

              {/* Description */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>📋 Description</label>
                <textarea value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Brief description..." rows={2} style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} />
              </div>

              {/* Entity Selection - Different for each plan type */}
              {formData.planType === 'ORGANIZATION' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>🏢 Select Organization <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={formData.entityId} onChange={(e) => handleEntitySelect(e.target.value)} required style={inputStyle}>
                    <option value="">-- Select Organization --</option>
                    {organizations.map(org => (
                      <option key={org.id} value={org.id}>{org.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {formData.planType === 'VENDOR' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>👥 Select Vendor <span style={{ color: '#ef4444' }}>*</span></label>
                  <select value={formData.entityId} onChange={(e) => handleEntitySelect(e.target.value)} required style={inputStyle}>
                    <option value="">-- Select Vendor --</option>
                    {vendors.map(vendor => (
                      <option key={vendor.id} value={vendor.id}>{vendor.name}</option>
                    ))}
                  </select>
                </div>
              )}

              {/* NEW: End User Selection for DEVICE plan type */}
              {formData.planType === 'DEVICE' && (
                <div style={{ marginBottom: '20px' }}>
                  <label style={labelStyle}>👤 Select End User <span style={{ color: '#ef4444' }}>*</span></label>
                  <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '12px' }}>
                    Select an end user to create a personalized subscription plan
                  </p>
                  
                  {endUsers.length > 0 ? (
                    <select 
                      value={formData.entityId} 
                      onChange={(e) => setFormData({ ...formData, entityId: e.target.value })} 
                      required 
                      style={inputStyle}
                    >
                      <option value="">-- Select End User --</option>
                      {endUsers.map(user => (
                        <option key={user.id} value={user.id}>
                          {user.name} ({user.email})
                          {user.organization?.name ? ` - ${user.organization.name}` : ''}
                          {user.vendor?.name ? ` - ${user.vendor.name}` : ''}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '10px', border: '2px solid #fbbf24' }}>
                      <p style={{ fontSize: '13px', color: '#92400e', textAlign: 'center' }}>
                        ⚠️ No End Users found. Please create an End User first from User Management.
                      </p>
                    </div>
                  )}

                  {/* Show selected user details */}
                  {formData.entityId && formData.planType === 'DEVICE' && (
                    <div style={{ marginTop: '12px', padding: '12px 16px', background: '#f0fdf4', borderRadius: '8px', border: '2px solid #86efac' }}>
                      {(() => {
                        const selectedUser = endUsers.find(u => u.id.toString() === formData.entityId)
                        if (selectedUser) {
                          return (
                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                              <div style={{
                                width: '40px', height: '40px', borderRadius: '50%',
                                background: 'linear-gradient(135deg, #10b981, #059669)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                color: 'white', fontWeight: '700', fontSize: '16px'
                              }}>
                                {selectedUser.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <p style={{ fontSize: '14px', fontWeight: '700', color: '#166534' }}>{selectedUser.name}</p>
                                <p style={{ fontSize: '12px', color: '#15803d' }}>{selectedUser.email}</p>
                                {selectedUser.contactNumber && (
                                  <p style={{ fontSize: '11px', color: '#22c55e' }}>📞 {selectedUser.contactNumber}</p>
                                )}
                              </div>
                            </div>
                          )
                        }
                        return null
                      })()}
                    </div>
                  )}
                </div>
              )}

              {/* Device Selection (for Org/Vendor only) */}
              {(formData.planType === 'ORGANIZATION' || formData.planType === 'VENDOR') && formData.entityId && (
                <div style={{ marginBottom: '20px', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
                  <label style={{ ...labelStyle, marginBottom: '12px' }}>
                    📱 Device Selection 
                    <span style={{ fontSize: '12px', fontWeight: '500', color: '#64748b', marginLeft: '8px' }}>
                      ({selectedEntityDevices.length} devices found)
                    </span>
                  </label>
                  
                  {selectedEntityDevices.length > 0 ? (
                    <>
                      <div style={{ display: 'flex', gap: '12px', marginBottom: '12px' }}>
                        <button type="button"
                          onClick={() => setFormData({ ...formData, deviceSelection: 'ALL', selectedDevices: [] })}
                          style={{
                            flex: 1, padding: '12px', border: `2px solid ${formData.deviceSelection === 'ALL' ? '#667eea' : '#e2e8f0'}`,
                            background: formData.deviceSelection === 'ALL' ? '#667eea10' : 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                            color: formData.deviceSelection === 'ALL' ? '#667eea' : '#64748b'
                          }}>
                          All Devices ({selectedEntityDevices.length})
                        </button>
                        <button type="button"
                          onClick={() => setFormData({ ...formData, deviceSelection: 'SELECTED' })}
                          style={{
                            flex: 1, padding: '12px', border: `2px solid ${formData.deviceSelection === 'SELECTED' ? '#667eea' : '#e2e8f0'}`,
                            background: formData.deviceSelection === 'SELECTED' ? '#667eea10' : 'white', borderRadius: '8px', cursor: 'pointer', fontWeight: '600',
                            color: formData.deviceSelection === 'SELECTED' ? '#667eea' : '#64748b'
                          }}>
                          Select Specific
                        </button>
                      </div>

                      {formData.deviceSelection === 'SELECTED' && (
                        <div style={{ maxHeight: '200px', overflowY: 'auto', background: 'white', borderRadius: '8px', border: '1px solid #e2e8f0', padding: '8px' }}>
                          {selectedEntityDevices.map(device => (
                            <label key={device.id} style={{ display: 'flex', alignItems: 'center', padding: '8px', cursor: 'pointer', borderRadius: '6px' }}
                              onMouseOver={(e) => e.currentTarget.style.background = '#f8fafc'}
                              onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}>
                              <input type="checkbox"
                                checked={formData.selectedDevices.includes(device.id.toString())}
                                onChange={(e) => {
                                  if (e.target.checked) {
                                    setFormData({ ...formData, selectedDevices: [...formData.selectedDevices, device.id.toString()] })
                                  } else {
                                    setFormData({ ...formData, selectedDevices: formData.selectedDevices.filter(d => d !== device.id.toString()) })
                                  }
                                }}
                                style={{ marginRight: '10px', width: '16px', height: '16px', cursor: 'pointer' }} />
                              <span style={{ fontSize: '14px', color: '#374151' }}>
                                {device.deviceName} - IMEI: {device.imeiNumber || 'N/A'}
                              </span>
                            </label>
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <p style={{ fontSize: '13px', color: '#f59e0b', padding: '12px', background: '#fef3c7', borderRadius: '6px', textAlign: 'center' }}>
                      ⚠️ No devices found for this {formData.planType === 'ORGANIZATION' ? 'organization' : 'vendor'}
                    </p>
                  )}
                </div>
              )}

              {/* Duration */}
              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>⏱️ Duration <span style={{ color: '#ef4444' }}>*</span></label>
                <select value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} required style={inputStyle}>
                  {DURATION_OPTIONS.map(d => (
                    <option key={d.value} value={d.value}>{d.label}</option>
                  ))}
                </select>
              </div>

              {/* Pricing Section */}
              <div style={{ marginBottom: '20px', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
                <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', marginBottom: '16px' }}>💰 Pricing Configuration</h4>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
                  <div>
                    <label style={labelStyle}>
                      {formData.planType === 'DEVICE' ? 'Plan Price (₹)' : 'Price Per Device (₹)'} 
                      <span style={{ color: '#ef4444' }}>*</span>
                    </label>
                    <input type="number" value={formData.pricePerDevice} onChange={(e) => setFormData({ ...formData, pricePerDevice: e.target.value })}
                      placeholder="0.00" required min="0" step="0.01" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>Dashboard Price (₹)</label>
                    <input type="number" value={formData.dashboardPrice} onChange={(e) => setFormData({ ...formData, dashboardPrice: e.target.value })}
                      placeholder="1250" min="0" step="0.01" style={inputStyle} />
                  </div>
                  <div>
                    <label style={labelStyle}>SIM Price (₹)</label>
                    <input type="number" value={formData.simPrice} onChange={(e) => setFormData({ ...formData, simPrice: e.target.value })}
                      placeholder="700" min="0" step="0.01" style={inputStyle} />
                  </div>
                </div>
              </div>

              {/* Offers Section */}
              <div style={{ marginBottom: '20px', padding: '16px', background: '#fef3c7', borderRadius: '10px', border: '2px solid #fbbf24' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#92400e' }}>🏷️ Offers ({formData.offers.length})</h4>
                  <button type="button" onClick={() => setShowOfferModal(true)}
                    style={{ padding: '8px 16px', background: '#f59e0b', color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '600', cursor: 'pointer' }}>
                    + Add Offer
                  </button>
                </div>
                
                {formData.offers.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    {formData.offers.map(offer => (
                      <div key={offer.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'white', borderRadius: '8px', border: '1px solid #fbbf24' }}>
                        <div>
                          <p style={{ fontSize: '14px', fontWeight: '700', color: '#374151' }}>{offer.name}</p>
                          <p style={{ fontSize: '12px', color: '#64748b' }}>
                            {offer.discountType === 'PERCENTAGE' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                          </p>
                        </div>
                        <button type="button" onClick={() => handleRemoveOffer(offer.id)}
                          style={{ padding: '6px', background: '#fee2e2', border: 'none', borderRadius: '6px', cursor: 'pointer' }}>
                          <X style={{ width: '14px', height: '14px', color: '#dc2626' }} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p style={{ fontSize: '13px', color: '#92400e', textAlign: 'center', padding: '16px' }}>No offers added yet</p>
                )}
              </div>

              {/* Total Price Display */}
              <div style={{ marginBottom: '24px', padding: '20px', background: 'linear-gradient(135deg, #667eea10, #764ba220)', borderRadius: '12px', border: '2px solid #667eea' }}>
                <p style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '8px' }}>💰 Total Price</p>
                <p style={{ fontSize: '36px', fontWeight: '900', color: '#667eea' }}>₹{calculateTotalPrice().toLocaleString('en-IN')}</p>
                {formData.planType === 'DEVICE' ? (
                  <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                    For selected End User + Dashboard & SIM charges
                  </p>
                ) : formData.entityId && (
                  <p style={{ fontSize: '13px', color: '#64748b', marginTop: '4px' }}>
                    {formData.deviceSelection === 'ALL' 
                      ? `For ${selectedEntityDevices.length} devices` 
                      : `For ${formData.selectedDevices.length} selected devices`}
                    {' + Dashboard & SIM charges'}
                  </p>
                )}
              </div>

              {/* Submit Button */}
              <button type="submit"
                style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', boxShadow: '0 10px 30px rgba(102, 126, 234, 0.4)' }}>
                ✓ CREATE PLAN
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Offer Modal */}
      {showOfferModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '20px', padding: '28px', maxWidth: '450px', width: '100%', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ fontSize: '20px', fontWeight: '800', color: '#1a1a2e' }}>🏷️ Add Offer</h3>
              <button onClick={() => setShowOfferModal(false)}
                style={{ padding: '8px', background: '#f1f5f9', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>
                <X style={{ width: '18px', height: '18px', color: '#64748b' }} />
              </button>
            </div>
            
            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>Offer Name <span style={{ color: '#ef4444' }}>*</span></label>
              <input type="text" value={currentOffer.name} onChange={(e) => setCurrentOffer({ ...currentOffer, name: e.target.value })}
                placeholder="e.g., New Year Special" style={inputStyle} />
            </div>

            <div style={{ marginBottom: '16px' }}>
              <label style={labelStyle}>Discount Type</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
                <button type="button"
                  onClick={() => setCurrentOffer({ ...currentOffer, discountType: 'PERCENTAGE' })}
                  style={{
                    padding: '12px', border: `2px solid ${currentOffer.discountType === 'PERCENTAGE' ? '#667eea' : '#e2e8f0'}`,
                    background: currentOffer.discountType === 'PERCENTAGE' ? '#667eea10' : 'white', borderRadius: '8px', cursor: 'pointer',
                    fontWeight: '600', color: currentOffer.discountType === 'PERCENTAGE' ? '#667eea' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                  }}>
                  <Percent style={{ width: '16px', height: '16px' }} /> Percentage
                </button>
                <button type="button"
                  onClick={() => setCurrentOffer({ ...currentOffer, discountType: 'FIXED' })}
                  style={{
                    padding: '12px', border: `2px solid ${currentOffer.discountType === 'FIXED' ? '#667eea' : '#e2e8f0'}`,
                    background: currentOffer.discountType === 'FIXED' ? '#667eea10' : 'white', borderRadius: '8px', cursor: 'pointer',
                    fontWeight: '600', color: currentOffer.discountType === 'FIXED' ? '#667eea' : '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                  }}>
                  <Tag style={{ width: '16px', height: '16px' }} /> Fixed Amount
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>Discount Value <span style={{ color: '#ef4444' }}>*</span></label>
              <input type="number" value={currentOffer.discountValue} onChange={(e) => setCurrentOffer({ ...currentOffer, discountValue: e.target.value })}
                placeholder={currentOffer.discountType === 'PERCENTAGE' ? 'e.g., 10' : 'e.g., 1000'} min="0" step="0.01" style={inputStyle} />
            </div>

            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setShowOfferModal(false)}
                style={{ flex: 1, padding: '12px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={handleAddOffer}
                style={{ flex: 1, padding: '12px', background: '#667eea', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
                Add Offer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View Modal */}
      {showViewModal && selectedPlan && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '20px', maxWidth: '600px', width: '100%', overflow: 'hidden', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <div style={{ background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)', padding: '30px', position: 'relative' }}>
              <button onClick={() => setShowViewModal(false)}
                style={{ position: 'absolute', top: '16px', right: '16px', padding: '8px', background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '8px', cursor: 'pointer', color: 'white' }}>
                <X style={{ width: '18px', height: '18px' }} />
              </button>
              <h2 style={{ fontSize: '28px', fontWeight: '900', color: 'white', marginBottom: '8px' }}>{selectedPlan.name}</h2>
              <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.85)' }}>{selectedPlan.description || 'No description'}</p>
              <div style={{ marginTop: '20px' }}>
                <span style={{ fontSize: '42px', fontWeight: '900', color: 'white' }}>₹{(selectedPlan.totalPrice || 0).toLocaleString('en-IN')}</span>
                <span style={{ fontSize: '16px', color: 'rgba(255,255,255,0.8)', marginLeft: '4px' }}>/{selectedPlan.duration} days</span>
              </div>
            </div>
            <div style={{ padding: '28px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '16px' }}>
                <InfoItem label={selectedPlan.planType === 'DEVICE' ? 'End User' : 'Entity'} value={selectedPlan.entityName || 'N/A'} />
                <InfoItem label="Plan Type" value={selectedPlan.planType === 'DEVICE' ? 'END USER' : selectedPlan.planType} />
                {selectedPlan.planType !== 'DEVICE' && (
                  <InfoItem label="Total Devices" value={selectedPlan.totalDevices?.toString() || 'N/A'} />
                )}
                <InfoItem label={selectedPlan.planType === 'DEVICE' ? 'Plan Price' : 'Price/Device'} value={`₹${selectedPlan.pricePerDevice || 0}`} />
                {selectedPlan.dashboardPrice && <InfoItem label="Dashboard Price" value={`₹${selectedPlan.dashboardPrice}`} />}
                {selectedPlan.simPrice && <InfoItem label="SIM Price" value={`₹${selectedPlan.simPrice}`} />}
              </div>
              
              {selectedPlan.offers && selectedPlan.offers.length > 0 && (
                <div style={{ marginTop: '20px', padding: '16px', background: '#fef3c7', borderRadius: '10px' }}>
                  <h4 style={{ fontSize: '14px', fontWeight: '700', color: '#92400e', marginBottom: '12px' }}>🏷️ Active Offers</h4>
                  {selectedPlan.offers.map((offer: any, i: number) => (
                    <div key={i} style={{ padding: '8px 12px', background: 'white', borderRadius: '6px', marginBottom: '8px' }}>
                      <p style={{ fontSize: '13px', fontWeight: '700', color: '#374151' }}>{offer.name}</p>
                      <p style={{ fontSize: '12px', color: '#64748b' }}>
                        {offer.discountType === 'PERCENTAGE' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {showDeleteConfirm && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10001, padding: '20px' }}>
          <div style={{ background: 'white', borderRadius: '20px', padding: '32px', maxWidth: '400px', width: '100%', textAlign: 'center', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
            <AlertTriangle style={{ width: '64px', height: '64px', color: '#dc2626', margin: '0 auto 20px' }} />
            <h3 style={{ fontSize: '22px', fontWeight: '800', color: '#1a1a2e', marginBottom: '10px' }}>Delete Plan?</h3>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '28px' }}>This action cannot be undone.</p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button onClick={() => setShowDeleteConfirm(null)}
                style={{ flex: 1, padding: '14px', background: '#f1f5f9', color: '#374151', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}>
                Cancel
              </button>
              <button onClick={() => handleDelete(showDeleteConfirm)}
                style={{ flex: 1, padding: '14px', background: '#dc2626', color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '700', cursor: 'pointer' }}>
                Delete
              </button>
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
    <div style={{ background: 'white', borderRadius: '14px', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '16px' }}>
      <div style={{ width: '52px', height: '52px', background: gradient, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
        {icon}
      </div>
      <div>
        <p style={{ fontSize: '28px', fontWeight: '800', color: '#1a1a2e', lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: '13px', color: '#64748b', fontWeight: '500', marginTop: '4px' }}>{label}</p>
      </div>
    </div>
  )
}

function InfoItem({ label, value }: any) {
  return (
    <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
      <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', marginBottom: '4px' }}>{label}</p>
      <p style={{ fontSize: '14px', color: '#0f172a', fontWeight: '700' }}>{value}</p>
    </div>
  )
}

const labelStyle: React.CSSProperties = {
  fontSize: '14px',
  fontWeight: '700',
  color: '#374151',
  marginBottom: '10px',
  display: 'block'
}

const inputStyle: React.CSSProperties = {
  width: '100%',
  padding: '14px 16px',
  border: '2px solid #e2e8f0',
  borderRadius: '10px',
  fontSize: '14px',
  outline: 'none',
  transition: 'border-color 0.2s'
}