'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { 
  X, Plus, Download, Search, CheckCircle, XCircle, Clock, AlertCircle, 
  Calendar, TrendingUp, DollarSign, FileText, Eye, Edit, Trash2,
  Bell, BellRing, Mail, RefreshCw, Filter, ChevronDown, Send,
  Building2, Users, Cpu, CreditCard, AlertTriangle, BarChart3,
  CalendarDays, IndianRupee, ArrowUpRight, ArrowDownRight, Package
} from 'lucide-react'

interface Subscription {
  id: number
  subscriptionNumber: string
  type: string
  name: string
  planName: string
  startDate: string
  endDate: string
  dueDate: string | null
  duration: number
  amount: number
  paymentStatus: string
  paymentDate: string | null
  status: string
  autoRenewal: boolean
  shippingDate: string | null
  deviceLevel: string | null
  createdBy: string
  createdAt: string
  notes: string | null
  daysRemaining?: number
  isExpiringSoon?: boolean
  isOverdue?: boolean
}

interface SubscriptionStats {
  total: number
  active: number
  expired: number
  expiringSoon: number
  totalRevenue: number
  paidCount: number
  pendingCount: number
  overdueCount: number
  organization: { total: number; paid: number; outstanding: number }
  vendor: { total: number; paid: number; outstanding: number }
  device: { total: number; paid: number; outstanding: number }
}

const PAYMENT_STATUS = ['PENDING', 'PAID', 'OVERDUE', 'CANCELLED']
const DEVICE_LEVELS = ['Basic', 'Advanced', 'Premium']

const DURATIONS = [
  { label: '1 Month', value: 30 },
  { label: '3 Months', value: 90 },
  { label: '6 Months', value: 180 },
  { label: '1 Year', value: 365 },
  { label: 'Custom', value: 0 }
]

export default function AdminSubscriptionsPage() {
  const router = useRouter()
  const [activeMainTab, setActiveMainTab] = useState<'subscriptions' | 'plans'>('subscriptions')
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [stats, setStats] = useState<SubscriptionStats>({
    total: 0, active: 0, expired: 0, expiringSoon: 0,
    totalRevenue: 0, paidCount: 0, pendingCount: 0, overdueCount: 0,
    organization: { total: 0, paid: 0, outstanding: 0 },
    vendor: { total: 0, paid: 0, outstanding: 0 },
    device: { total: 0, paid: 0, outstanding: 0 }
  })
  
  const [organizations, setOrganizations] = useState<any[]>([])
  const [vendors, setVendors] = useState<any[]>([])
  const [devices, setDevices] = useState<any[]>([])
  const [plans, setPlans] = useState<any[]>([])
  
  const [loading, setLoading] = useState(true)
  const [showForm, setShowForm] = useState(false)
  const [showTypeSelector, setShowTypeSelector] = useState(false)
  const [showViewModal, setShowViewModal] = useState(false)
  const [showReminderModal, setShowReminderModal] = useState(false)
  const [showBulkReminderModal, setShowBulkReminderModal] = useState(false)
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null)
  const [selectedType, setSelectedType] = useState('')
  
  // Filters
  const [searchTerm, setSearchTerm] = useState('')
  const [filterType, setFilterType] = useState('ALL')
  const [filterPaymentStatus, setFilterPaymentStatus] = useState('ALL')
  const [filterExpiry, setFilterExpiry] = useState('ALL')
  
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [entitySearch, setEntitySearch] = useState('')
  const [activeTab, setActiveTab] = useState<'all' | 'expiring' | 'overdue'>('all')

  const [formData, setFormData] = useState({
    subscriptionType: '',
    entityId: '',
    planId: '',
    startDate: '',
    duration: '',
    customDuration: '',
    amount: '',
    paymentStatus: 'PENDING',
    paymentDate: '',
    shippingDate: '',
    deviceLevel: '',
    autoRenewal: false,
    notes: ''
  })

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' | 'info' | 'warning' })

  useEffect(() => {
    fetchSubscriptions()
    fetchOrganizations()
    fetchVendors()
    fetchDevices()
    fetchPlans()
  }, [])

  const fetchSubscriptions = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/subscriptions')
      const data = await res.json()
      
      const enhanced = (data.subscriptions || []).map((sub: Subscription) => {
        const endDate = new Date(sub.endDate.split('/').reverse().join('-'))
        const today = new Date()
        const diffTime = endDate.getTime() - today.getTime()
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        
        return {
          ...sub,
          daysRemaining,
          isExpiringSoon: daysRemaining > 0 && daysRemaining <= 30,
          isOverdue: daysRemaining < 0
        }
      })
      
      setSubscriptions(enhanced)
      calculateStats(enhanced)
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error)
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (subs: Subscription[]) => {
    const active = subs.filter(s => s.status === 'ACTIVE').length
    const expired = subs.filter(s => s.isOverdue).length
    const expiringSoon = subs.filter(s => s.isExpiringSoon).length
    const totalRevenue = subs.reduce((acc, s) => acc + (s.paymentStatus === 'PAID' ? s.amount : 0), 0)
    const paidCount = subs.filter(s => s.paymentStatus === 'PAID').length
    const pendingCount = subs.filter(s => s.paymentStatus === 'PENDING').length
    const overdueCount = subs.filter(s => s.paymentStatus === 'OVERDUE').length
    
    const orgSubs = subs.filter(s => s.type === 'ORGANIZATION')
    const vendorSubs = subs.filter(s => s.type === 'VENDOR')
    const deviceSubs = subs.filter(s => s.type === 'DEVICE')
    
    setStats({
      total: subs.length,
      active, expired, expiringSoon, totalRevenue,
      paidCount, pendingCount, overdueCount,
      organization: {
        total: orgSubs.length,
        paid: orgSubs.filter(s => s.paymentStatus === 'PAID').length,
        outstanding: orgSubs.filter(s => s.paymentStatus !== 'PAID').length
      },
      vendor: {
        total: vendorSubs.length,
        paid: vendorSubs.filter(s => s.paymentStatus === 'PAID').length,
        outstanding: vendorSubs.filter(s => s.paymentStatus !== 'PAID').length
      },
      device: {
        total: deviceSubs.length,
        paid: deviceSubs.filter(s => s.paymentStatus === 'PAID').length,
        outstanding: deviceSubs.filter(s => s.paymentStatus !== 'PAID').length
      }
    })
  }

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

  const fetchPlans = async () => {
    try {
      const res = await fetch('http://localhost:3000/api/subscription-plans?active=true')
      const data = await res.json()
      setPlans(data.plans || [])
    } catch (error) {
      console.error('Failed:', error)
    }
  }

  const showToast = (message: string, type: 'success' | 'error' | 'info' | 'warning') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 5000)
  }

  const handleTypeSelection = (type: string) => {
    setSelectedType(type)
    setFormData({ ...formData, subscriptionType: type.toUpperCase(), entityId: '', planId: '' })
    setShowTypeSelector(false)
    setShowForm(true)
  }

  const handleViewSubscription = (subscription: Subscription) => {
    setSelectedSubscription(subscription)
    setShowViewModal(true)
  }

  const handleSendReminder = (subscription: Subscription) => {
    setSelectedSubscription(subscription)
    setShowReminderModal(true)
  }

  const sendReminderEmail = async (type: 'expiry' | 'payment') => {
    if (!selectedSubscription) return
    showToast(`📧 ${type === 'expiry' ? 'Expiry' : 'Payment'} reminder sent to ${selectedSubscription.name}!`, 'success')
    setShowReminderModal(false)
  }

  const sendBulkReminders = async () => {
    const expiringSubs = subscriptions.filter(s => s.isExpiringSoon)
    showToast(`📧 Sent reminders to ${expiringSubs.length} expiring subscriptions!`, 'success')
    setShowBulkReminderModal(false)
  }

  const calculateDueDate = () => {
    if (formData.startDate && (formData.duration || formData.customDuration)) {
      const start = new Date(formData.startDate)
      const days = formData.duration === '0' 
        ? parseInt(formData.customDuration) 
        : parseInt(formData.duration)
      const dueDate = new Date(start)
      dueDate.setDate(dueDate.getDate() + days)
      return dueDate.toISOString().split('T')[0]
    }
    return ''
  }

  const handlePlanSelect = (planId: string) => {
    const plan = plans.find(p => p.id.toString() === planId)
    if (plan) {
      setFormData({
        ...formData,
        planId,
        duration: plan.duration.toString(),
        amount: plan.price.toString()
      })
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!formData.subscriptionType || !formData.entityId || !formData.startDate || !formData.amount) {
      showToast('Please fill all required fields', 'error')
      return
    }

    const duration = formData.duration === '0' ? formData.customDuration : formData.duration
    if (!duration) {
      showToast('Please select duration', 'error')
      return
    }

    try {
      const payload: any = {
        subscriptionType: formData.subscriptionType,
        startDate: formData.startDate,
        customDuration: parseInt(duration),
        amount: parseFloat(formData.amount),
        paymentStatus: formData.paymentStatus,
        autoRenewal: formData.autoRenewal,
        notes: formData.notes,
        createdBy: 1
      }

      if (formData.planId) payload.planId = formData.planId

      if (formData.subscriptionType === 'ORGANIZATION') {
        payload.organizationId = formData.entityId
      } else if (formData.subscriptionType === 'VENDOR') {
        payload.vendorId = formData.entityId
      } else if (formData.subscriptionType === 'DEVICE') {
        payload.deviceId = formData.entityId
        payload.deviceLevel = formData.deviceLevel
        payload.shippingDate = formData.shippingDate || null
      }

      if (formData.paymentStatus === 'PAID' && formData.paymentDate) {
        payload.paymentDate = formData.paymentDate
      }

      const res = await fetch('http://localhost:3000/api/subscriptions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      })

      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed')

      showToast('🎉 Subscription created successfully!', 'success')
      setShowForm(false)
      resetForm()
      fetchSubscriptions()
    } catch (error: any) {
      showToast(`❌ ${error.message || 'Failed'}`, 'error')
    }
  }

  const resetForm = () => {
    setFormData({
      subscriptionType: '',
      entityId: '',
      planId: '',
      startDate: '',
      duration: '',
      customDuration: '',
      amount: '',
      paymentStatus: 'PENDING',
      paymentDate: '',
      shippingDate: '',
      deviceLevel: '',
      autoRenewal: false,
      notes: ''
    })
    setSelectedType('')
    setEntitySearch('')
  }

  const handleExport = () => {
    const csvContent = [
      ['Sub Number', 'Type', 'Name', 'Plan', 'Start Date', 'End Date', 'Days Left', 'Amount', 'Payment Status', 'Status'],
      ...filteredSubscriptions.map(sub => [
        sub.subscriptionNumber,
        sub.type,
        sub.name,
        sub.planName,
        sub.startDate,
        sub.endDate,
        sub.daysRemaining,
        sub.amount,
        sub.paymentStatus,
        sub.status
      ])
    ].map(row => row.join(',')).join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `subscriptions-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
    showToast('📊 Data exported successfully!', 'success')
  }

  // Apply filters
  let filteredSubscriptions = subscriptions.filter(sub => {
    const matchesSearch = sub.subscriptionNumber?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      sub.name?.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === 'ALL' || sub.type === filterType
    const matchesPayment = filterPaymentStatus === 'ALL' || sub.paymentStatus === filterPaymentStatus
    
    let matchesExpiry = true
    if (filterExpiry === 'EXPIRING_7') matchesExpiry = (sub.daysRemaining || 0) <= 7 && (sub.daysRemaining || 0) > 0
    else if (filterExpiry === 'EXPIRING_30') matchesExpiry = (sub.daysRemaining || 0) <= 30 && (sub.daysRemaining || 0) > 0
    else if (filterExpiry === 'EXPIRED') matchesExpiry = sub.isOverdue === true
    
    return matchesSearch && matchesType && matchesPayment && matchesExpiry
  })

  // Apply tab filter
  if (activeTab === 'expiring') {
    filteredSubscriptions = filteredSubscriptions.filter(s => s.isExpiringSoon)
  } else if (activeTab === 'overdue') {
    filteredSubscriptions = filteredSubscriptions.filter(s => s.paymentStatus === 'OVERDUE' || s.isOverdue)
  }

  const totalPages = Math.ceil(filteredSubscriptions.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedSubscriptions = filteredSubscriptions.slice(startIndex, startIndex + itemsPerPage)

  const getPaymentStatusColor = (status: string) => {
    switch (status) {
      case 'PAID': return 'bg-emerald-100 text-emerald-700'
      case 'PENDING': return 'bg-amber-100 text-amber-700'
      case 'OVERDUE': return 'bg-red-100 text-red-700'
      case 'CANCELLED': return 'bg-gray-100 text-gray-700'
      default: return 'bg-gray-100 text-gray-700'
    }
  }

  const getPaymentStatusIcon = (status: string) => {
    switch (status) {
      case 'PAID': return <CheckCircle className="w-4 h-4" />
      case 'PENDING': return <Clock className="w-4 h-4" />
      case 'OVERDUE': return <AlertCircle className="w-4 h-4" />
      case 'CANCELLED': return <XCircle className="w-4 h-4" />
      default: return <Clock className="w-4 h-4" />
    }
  }

  const getEntityOptions = () => {
    let options: any[] = []
    switch (formData.subscriptionType) {
      case 'ORGANIZATION':
        options = organizations.map(org => ({ id: org.id, name: org.name }))
        break
      case 'VENDOR':
        options = vendors.map(v => ({ id: v.id, name: v.name }))
        break
      case 'DEVICE':
        options = devices.map(d => ({ id: d.id, name: `${d.deviceName} (IMEI: ${d.imeiNumber || 'N/A'})` }))
        break
    }
    if (entitySearch) {
      return options.filter(opt => opt.name.toLowerCase().includes(entitySearch.toLowerCase()))
    }
    return options
  }

  const getFilteredPlans = () => {
    return plans.filter(p => p.planType === formData.subscriptionType)
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)', padding: '24px' }}>
      {/* Toast */}
      {toast.show && (
        <div style={{
          position: 'fixed', top: '24px', right: '24px',
          background: toast.type === 'success' ? 'linear-gradient(135deg, #10b981, #059669)' :
            toast.type === 'error' ? 'linear-gradient(135deg, #ef4444, #dc2626)' :
            toast.type === 'warning' ? 'linear-gradient(135deg, #f59e0b, #d97706)' :
            'linear-gradient(135deg, #3b82f6, #2563eb)',
          color: 'white', padding: '16px 28px', borderRadius: '12px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.3)', zIndex: 10000,
          fontWeight: '600', fontSize: '15px', animation: 'slideIn 0.4s ease'
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ maxWidth: '1800px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <CreditCard style={{ width: '36px', height: '36px', color: '#6366f1' }} />
              Subscription Management
            </h1>
            <p style={{ color: '#64748b', fontSize: '15px' }}>
              Monitor, manage, and send reminders for all subscriptions
            </p>
          </div>
          
          {/* Quick Actions */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {stats.expiringSoon > 0 && (
              <button
                onClick={() => setShowBulkReminderModal(true)}
                style={{
                  padding: '12px 20px',
                  background: 'linear-gradient(135deg, #f59e0b 0%, #d97706 100%)',
                  color: 'white', border: 'none', borderRadius: '10px',
                  fontSize: '14px', fontWeight: '700', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', gap: '8px',
                  boxShadow: '0 4px 15px rgba(245, 158, 11, 0.4)'
                }}
              >
                <BellRing style={{ width: '18px', height: '18px' }} />
                Send Bulk Reminders ({stats.expiringSoon})
              </button>
            )}
          </div>
        </div>

        {/* Main Tabs */}
        <div style={{ marginBottom: '24px', display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0', paddingBottom: '0' }}>
          <button
            onClick={() => setActiveMainTab('subscriptions')}
            style={{
              padding: '14px 24px',
              background: activeMainTab === 'subscriptions' ? 'white' : 'transparent',
              color: activeMainTab === 'subscriptions' ? '#6366f1' : '#64748b',
              border: 'none',
              borderBottom: activeMainTab === 'subscriptions' ? '3px solid #6366f1' : '3px solid transparent',
              borderRadius: '0',
              fontSize: '15px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <CreditCard style={{ width: '18px', height: '18px' }} />
            Subscriptions
          </button>
          <button
            onClick={() => router.push('/home/subscription-plans')}
            style={{
              padding: '14px 24px',
              background: 'transparent',
              color: '#64748b',
              border: 'none',
              borderBottom: '3px solid transparent',
              borderRadius: '0',
              fontSize: '15px',
              fontWeight: '700',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              transition: 'all 0.2s'
            }}
          >
            <Package style={{ width: '18px', height: '18px' }} />
            Subscription Plans
          </button>
        </div>

        {/* Stats Overview */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <StatCard icon={<BarChart3 />} label="Total Subscriptions" value={stats.total} gradient="linear-gradient(135deg, #6366f1, #4f46e5)" />
          <StatCard icon={<CheckCircle />} label="Active" value={stats.active} gradient="linear-gradient(135deg, #10b981, #059669)" />
          <StatCard icon={<AlertTriangle />} label="Expiring Soon" value={stats.expiringSoon} gradient="linear-gradient(135deg, #f59e0b, #d97706)" alert={stats.expiringSoon > 0} />
          <StatCard icon={<XCircle />} label="Overdue" value={stats.overdueCount} gradient="linear-gradient(135deg, #ef4444, #dc2626)" alert={stats.overdueCount > 0} />
          <StatCard icon={<IndianRupee />} label="Total Revenue" value={`₹${(stats.totalRevenue / 1000).toFixed(1)}K`} gradient="linear-gradient(135deg, #8b5cf6, #7c3aed)" />
        </div>

        {/* Type Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px', marginBottom: '24px' }}>
          <TypeStatCard title="Organization" icon={<Building2 />} stats={stats.organization} color="#6366f1" />
          <TypeStatCard title="Vendor" icon={<Users />} stats={stats.vendor} color="#ec4899" />
          <TypeStatCard title="Device" icon={<Cpu />} stats={stats.device} color="#f59e0b" />
        </div>

        {/* Main Table Section */}
        <div style={{ background: 'white', borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', overflow: 'hidden' }}>
          {/* Toolbar */}
          <div style={{ padding: '20px 24px', borderBottom: '2px solid #f1f5f9' }}>
            {/* Tabs */}
            <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
              <TabButton active={activeTab === 'all'} onClick={() => setActiveTab('all')} label="All Subscriptions" count={subscriptions.length} />
              <TabButton active={activeTab === 'expiring'} onClick={() => setActiveTab('expiring')} label="⚠️ Expiring Soon" count={stats.expiringSoon} alert />
              <TabButton active={activeTab === 'overdue'} onClick={() => setActiveTab('overdue')} label="🚨 Overdue" count={stats.overdueCount} alert />
            </div>

            {/* Filters Row */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'center' }}>
              {/* Search */}
              <div style={{ position: 'relative', flex: '1', minWidth: '200px', maxWidth: '300px' }}>
                <input
                  type="text"
                  placeholder="Search subscriptions..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setCurrentPage(1) }}
                  style={{
                    width: '100%', padding: '12px 16px 12px 44px',
                    border: '2px solid #e2e8f0', borderRadius: '10px',
                    fontSize: '14px', outline: 'none'
                  }}
                />
                <Search style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', width: '18px', height: '18px', color: '#94a3b8' }} />
              </div>

              {/* Type Filter */}
              <select value={filterType} onChange={(e) => setFilterType(e.target.value)} style={selectStyle}>
                <option value="ALL">All Types</option>
                <option value="ORGANIZATION">Organization</option>
                <option value="VENDOR">Vendor</option>
                <option value="DEVICE">Device</option>
              </select>

              {/* Payment Filter */}
              <select value={filterPaymentStatus} onChange={(e) => setFilterPaymentStatus(e.target.value)} style={selectStyle}>
                <option value="ALL">All Payments</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="OVERDUE">Overdue</option>
              </select>

              {/* Expiry Filter */}
              <select value={filterExpiry} onChange={(e) => setFilterExpiry(e.target.value)} style={selectStyle}>
                <option value="ALL">All Expiry</option>
                <option value="EXPIRING_7">Expiring in 7 days</option>
                <option value="EXPIRING_30">Expiring in 30 days</option>
                <option value="EXPIRED">Expired</option>
              </select>

              <div style={{ flex: 1 }} />

              {/* Action Buttons */}
              <button onClick={handleExport} style={actionBtnStyle('#0891b2')}>
                <Download style={{ width: '16px', height: '16px' }} /> Export
              </button>

              <button onClick={() => setShowTypeSelector(true)} style={actionBtnStyle('#6366f1')}>
                <Plus style={{ width: '16px', height: '16px' }} /> Add New
              </button>
            </div>
          </div>

          {/* Table */}
          {loading ? (
            <div style={{ padding: '80px 20px', textAlign: 'center' }}>
              <div style={{
                width: '50px', height: '50px', border: '4px solid #f1f5f9',
                borderTop: '4px solid #6366f1', borderRadius: '50%',
                margin: '0 auto 20px', animation: 'spin 1s linear infinite'
              }} />
              <p style={{ color: '#64748b', fontWeight: '500' }}>Loading subscriptions...</p>
            </div>
          ) : (
            <>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '1000px' }}>
                  <thead>
                    <tr style={{ background: 'linear-gradient(135deg, #1e293b 0%, #334155 100%)', color: 'white' }}>
                      <th style={thStyle}>S.NO</th>
                      <th style={thStyle}>SUBSCRIPTION</th>
                      <th style={thStyle}>PERIOD</th>
                      <th style={thStyle}>DAYS LEFT</th>
                      <th style={thStyle}>PAYMENT</th>
                      <th style={thStyle}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedSubscriptions.length === 0 ? (
                      <tr>
                        <td colSpan={6} style={{ padding: '60px 20px', textAlign: 'center', color: '#94a3b8', fontSize: '16px' }}>
                          {searchTerm || filterType !== 'ALL' || filterPaymentStatus !== 'ALL' || filterExpiry !== 'ALL'
                            ? '🔍 No matching subscriptions found'
                            : '📋 No subscriptions found'}
                        </td>
                      </tr>
                    ) : (
                      paginatedSubscriptions.map((sub, index) => (
                        <tr key={sub.id} style={{ borderBottom: '1px solid #f1f5f9' }}
                          onMouseOver={(e) => e.currentTarget.style.background = '#fafafa'}
                          onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={tdStyle}>{startIndex + index + 1}</td>
                          <td style={tdStyle}>
                            <div>
                              <p style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' }}>{sub.name}</p>
                              <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '4px' }}>{sub.subscriptionNumber}</p>
                              <div style={{ display: 'flex', gap: '6px' }}>
                                <span style={{
                                  padding: '2px 8px',
                                  background: sub.type === 'ORGANIZATION' ? '#e0e7ff' : sub.type === 'VENDOR' ? '#fce7f3' : '#fef3c7',
                                  color: sub.type === 'ORGANIZATION' ? '#4338ca' : sub.type === 'VENDOR' ? '#be185d' : '#92400e',
                                  borderRadius: '4px', fontSize: '10px', fontWeight: '700'
                                }}>{sub.type}</span>
                                {sub.autoRenewal && (
                                  <span style={{ padding: '2px 8px', background: '#dcfce7', color: '#166534', borderRadius: '4px', fontSize: '10px', fontWeight: '700' }}>
                                    <RefreshCw style={{ width: '10px', height: '10px', display: 'inline', marginRight: '4px' }} />AUTO
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td style={tdStyle}>
                            <div style={{ fontSize: '12px' }}>
                              <p style={{ marginBottom: '2px' }}><strong>Start:</strong> {sub.startDate}</p>
                              <p style={{ marginBottom: '2px' }}><strong>End:</strong> {sub.endDate}</p>
                              <p style={{ color: '#64748b' }}>{sub.duration} days</p>
                            </div>
                          </td>
                          <td style={tdStyle}>
                            <DaysRemainingBadge days={sub.daysRemaining || 0} />
                          </td>
                          <td style={tdStyle}>
                            <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-bold ${getPaymentStatusColor(sub.paymentStatus)}`}>
                              {getPaymentStatusIcon(sub.paymentStatus)} {sub.paymentStatus}
                            </span>
                            <p style={{ fontSize: '16px', fontWeight: '800', color: '#0f172a', marginTop: '6px' }}>
                              ₹{sub.amount.toLocaleString('en-IN')}
                            </p>
                          </td>
                          <td style={tdStyle}>
                            <div style={{ display: 'flex', gap: '6px', justifyContent: 'center' }}>
                              <button onClick={() => handleViewSubscription(sub)} style={iconBtnStyle('#6366f1')} title="View">
                                <Eye style={{ width: '16px', height: '16px' }} />
                              </button>
                              <button onClick={() => handleSendReminder(sub)} style={iconBtnStyle('#f59e0b')} title="Send Reminder">
                                <Bell style={{ width: '16px', height: '16px' }} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {filteredSubscriptions.length > 0 && (
                <div style={{
                  padding: '20px 24px', display: 'flex', flexWrap: 'wrap',
                  alignItems: 'center', justifyContent: 'space-between', gap: '16px',
                  borderTop: '2px solid #f1f5f9', background: '#f8fafc'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '14px', color: '#64748b', fontWeight: '500' }}>Items:</span>
                    <select value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1) }}
                      style={{ padding: '6px 12px', border: '2px solid #e2e8f0', borderRadius: '6px', fontSize: '14px', fontWeight: '600' }}
                    >
                      <option value={10}>10</option>
                      <option value={25}>25</option>
                      <option value={50}>50</option>
                    </select>
                  </div>

                  <p style={{ fontSize: '14px', color: '#64748b', fontWeight: '600' }}>
                    {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredSubscriptions.length)} of {filteredSubscriptions.length}
                  </p>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button onClick={() => setCurrentPage(p => Math.max(1, p - 1))} disabled={currentPage === 1}
                      style={paginationBtnStyle(currentPage === 1)}>‹</button>
                    <span style={{ padding: '8px 14px', background: 'white', border: '2px solid #6366f1', borderRadius: '6px', fontSize: '13px', fontWeight: '700', color: '#6366f1' }}>
                      {currentPage}/{totalPages || 1}
                    </span>
                    <button onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages || totalPages === 0}
                      style={paginationBtnStyle(currentPage === totalPages || totalPages === 0)}>›</button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modals */}
      {showViewModal && selectedSubscription && (
        <ViewSubscriptionModal 
          subscription={selectedSubscription}
          onClose={() => { setShowViewModal(false); setSelectedSubscription(null) }}
          onSendReminder={() => { setShowViewModal(false); setShowReminderModal(true) }}
        />
      )}

      {showReminderModal && selectedSubscription && (
        <ReminderModal
          subscription={selectedSubscription}
          onClose={() => { setShowReminderModal(false); setSelectedSubscription(null) }}
          onSend={sendReminderEmail}
        />
      )}

      {showBulkReminderModal && (
        <BulkReminderModal
          count={stats.expiringSoon}
          onClose={() => setShowBulkReminderModal(false)}
          onSend={sendBulkReminders}
        />
      )}

      {showTypeSelector && (
        <TypeSelectorModal onSelect={handleTypeSelection} onClose={() => setShowTypeSelector(false)} />
      )}

      {showForm && (
        <SubscriptionFormModal
          selectedType={selectedType}
          formData={formData}
          setFormData={setFormData}
          entitySearch={entitySearch}
          setEntitySearch={setEntitySearch}
          getEntityOptions={getEntityOptions}
          getFilteredPlans={getFilteredPlans}
          handlePlanSelect={handlePlanSelect}
          calculateDueDate={calculateDueDate}
          onSubmit={handleSubmit}
          onClose={() => { setShowForm(false); resetForm() }}
        />
      )}

      <style jsx>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
        @keyframes fadeIn { from { opacity: 0; } to { opacity: 1; } }
        @keyframes scaleIn { from { transform: scale(0.95); opacity: 0; } to { transform: scale(1); opacity: 1; } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
      `}</style>
    </div>
  )
}

// ============ COMPONENTS ============

function StatCard({ icon, label, value, gradient, alert }: { icon: React.ReactNode; label: string; value: string | number; gradient: string; alert?: boolean }) {
  return (
    <div style={{
      background: 'white', borderRadius: '14px', padding: '20px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '16px',
      animation: alert ? 'pulse 2s infinite' : 'none',
      border: alert ? '2px solid #fbbf24' : '2px solid transparent'
    }}>
      <div style={{
        width: '52px', height: '52px', background: gradient, borderRadius: '12px',
        display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white'
      }}>{icon}</div>
      <div>
        <p style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: '13px', color: '#64748b', fontWeight: '500', marginTop: '4px' }}>{label}</p>
      </div>
    </div>
  )
}

function TypeStatCard({ title, icon, stats, color }: { title: string; icon: React.ReactNode; stats: { total: number; paid: number; outstanding: number }; color: string }) {
  const paidPercentage = stats.total > 0 ? (stats.paid / stats.total) * 100 : 0
  return (
    <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
        <div style={{ width: '44px', height: '44px', background: `${color}15`, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>
          {icon}
        </div>
        <h3 style={{ fontSize: '18px', fontWeight: '700', color: '#0f172a' }}>{title}</h3>
        <span style={{ marginLeft: 'auto', fontSize: '24px', fontWeight: '800', color }}>{stats.total}</span>
      </div>
      <div style={{ display: 'flex', gap: '12px' }}>
        <div style={{ flex: 1, padding: '12px', background: '#ecfdf5', borderRadius: '8px', textAlign: 'center' }}>
          <p style={{ fontSize: '20px', fontWeight: '800', color: '#059669' }}>{stats.paid}</p>
          <p style={{ fontSize: '11px', color: '#047857', fontWeight: '600' }}>Paid</p>
        </div>
        <div style={{ flex: 1, padding: '12px', background: '#fef2f2', borderRadius: '8px', textAlign: 'center' }}>
          <p style={{ fontSize: '20px', fontWeight: '800', color: '#dc2626' }}>{stats.outstanding}</p>
          <p style={{ fontSize: '11px', color: '#b91c1c', fontWeight: '600' }}>Outstanding</p>
        </div>
      </div>
      <div style={{ marginTop: '12px', background: '#f1f5f9', borderRadius: '4px', height: '8px', overflow: 'hidden' }}>
        <div style={{ width: `${paidPercentage}%`, height: '100%', background: color, borderRadius: '4px' }} />
      </div>
    </div>
  )
}

function TabButton({ active, onClick, label, count, alert }: { active: boolean; onClick: () => void; label: string; count: number; alert?: boolean }) {
  return (
    <button
      onClick={onClick}
      style={{
        padding: '10px 16px', border: 'none', borderRadius: '8px',
        background: active ? '#6366f1' : alert && count > 0 ? '#fef3c7' : '#f1f5f9',
        color: active ? 'white' : alert && count > 0 ? '#92400e' : '#64748b',
        fontSize: '13px', fontWeight: '700', cursor: 'pointer',
        display: 'flex', alignItems: 'center', gap: '8px'
      }}
    >
      {label}
      <span style={{
        padding: '2px 8px', borderRadius: '10px',
        background: active ? 'rgba(255,255,255,0.2)' : alert && count > 0 ? '#f59e0b' : '#e2e8f0',
        color: active ? 'white' : alert && count > 0 ? 'white' : '#64748b',
        fontSize: '12px', fontWeight: '800'
      }}>{count}</span>
    </button>
  )
}

function DaysRemainingBadge({ days }: { days: number }) {
  let bg, color, icon
  if (days < 0) {
    bg = '#fef2f2'; color = '#dc2626'; icon = <XCircle style={{ width: '14px', height: '14px' }} />
  } else if (days <= 7) {
    bg = '#fef2f2'; color = '#dc2626'; icon = <AlertTriangle style={{ width: '14px', height: '14px' }} />
  } else if (days <= 30) {
    bg = '#fef3c7'; color = '#92400e'; icon = <AlertCircle style={{ width: '14px', height: '14px' }} />
  } else {
    bg = '#ecfdf5'; color = '#059669'; icon = <CheckCircle style={{ width: '14px', height: '14px' }} />
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px' }}>
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: '4px',
        padding: '6px 12px', background: bg, color, borderRadius: '8px',
        fontSize: '13px', fontWeight: '700'
      }}>
        {icon}
        {days < 0 ? `${Math.abs(days)}d ago` : `${days}d`}
      </span>
      <span style={{ fontSize: '11px', color: '#94a3b8' }}>
        {days < 0 ? 'Expired' : days <= 7 ? 'Critical!' : days <= 30 ? 'Soon' : 'Active'}
      </span>
    </div>
  )
}

function ViewSubscriptionModal({ subscription, onClose, onSendReminder }: { subscription: Subscription; onClose: () => void; onSendReminder: () => void }) {
  return (
    <div style={modalOverlayStyle}>
      <div style={{ ...modalContentStyle, maxWidth: '700px' }}>
        <div style={{ padding: '24px 28px', borderBottom: '2px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>📋 Subscription Details</h2>
            <p style={{ fontSize: '13px', color: '#6366f1', fontWeight: '600' }}>{subscription.subscriptionNumber}</p>
          </div>
          <button onClick={onClose} style={{ padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '10px', cursor: 'pointer' }}>
            <X style={{ width: '20px', height: '20px', color: '#64748b' }} />
          </button>
        </div>

        <div style={{ padding: '28px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <DetailItem label="Type" value={subscription.type} />
            <DetailItem label="Name" value={subscription.name} />
            <DetailItem label="Plan" value={subscription.planName} />
            <DetailItem label="Start Date" value={subscription.startDate} />
            <DetailItem label="End Date" value={subscription.endDate} />
            <DetailItem label="Duration" value={`${subscription.duration} days`} />
            <DetailItem label="Amount" value={`₹${subscription.amount.toLocaleString('en-IN')}`} />
            <DetailItem label="Payment Status" value={subscription.paymentStatus} />
            <DetailItem label="Days Remaining" value={subscription.daysRemaining?.toString() || 'N/A'} />
            <DetailItem label="Auto Renewal" value={subscription.autoRenewal ? 'Yes' : 'No'} />
          </div>

          <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
            <button onClick={onSendReminder} style={{ ...actionBtnStyle('#f59e0b'), flex: 1 }}>
              <Bell style={{ width: '16px', height: '16px' }} /> Send Reminder
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function ReminderModal({ subscription, onClose, onSend }: { subscription: Subscription; onClose: () => void; onSend: (type: 'expiry' | 'payment') => void }) {
  return (
    <div style={modalOverlayStyle}>
      <div style={{ ...modalContentStyle, maxWidth: '450px', textAlign: 'center' }}>
        <div style={{ padding: '32px' }}>
          <div style={{ width: '72px', height: '72px', background: 'linear-gradient(135deg, #fef3c7, #fde68a)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <Mail style={{ width: '36px', height: '36px', color: '#f59e0b' }} />
          </div>
          <h3 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', marginBottom: '10px' }}>Send Reminder</h3>
          <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '8px' }}>Send reminder to:</p>
          <p style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', marginBottom: '24px' }}>{subscription.name}</p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <button onClick={() => onSend('expiry')} style={{ ...actionBtnStyle('#f59e0b'), width: '100%', justifyContent: 'center' }}>
              <Calendar style={{ width: '16px', height: '16px' }} /> Expiry Reminder
            </button>
            <button onClick={() => onSend('payment')} style={{ ...actionBtnStyle('#6366f1'), width: '100%', justifyContent: 'center' }}>
              <CreditCard style={{ width: '16px', height: '16px' }} /> Payment Reminder
            </button>
            <button onClick={onClose} style={{ padding: '12px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '600', cursor: 'pointer' }}>
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function BulkReminderModal({ count, onClose, onSend }: { count: number; onClose: () => void; onSend: () => void }) {
  return (
    <div style={modalOverlayStyle}>
      <div style={{ ...modalContentStyle, maxWidth: '450px', textAlign: 'center' }}>
        <div style={{ padding: '32px' }}>
          <div style={{ width: '72px', height: '72px', background: 'linear-gradient(135deg, #fef3c7, #fde68a)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px' }}>
            <BellRing style={{ width: '36px', height: '36px', color: '#f59e0b' }} />
          </div>
          <h3 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a', marginBottom: '10px' }}>Send Bulk Reminders</h3>
          <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '24px' }}>
            Send expiry reminders to <strong style={{ color: '#f59e0b' }}>{count}</strong> subscriptions expiring within 30 days?
          </p>

          <div style={{ display: 'flex', gap: '12px' }}>
            <button onClick={onClose} style={{ flex: 1, padding: '14px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
              Cancel
            </button>
            <button onClick={onSend} style={{ flex: 1, padding: '14px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer' }}>
              Send All
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

function TypeSelectorModal({ onSelect, onClose }: { onSelect: (type: string) => void; onClose: () => void }) {
  const types = [
    { value: 'Organization', icon: Building2, color: '#6366f1', desc: 'Company subscriptions' },
    { value: 'Vendor', icon: Users, color: '#ec4899', desc: 'Supplier subscriptions' },
    { value: 'Device', icon: Cpu, color: '#f59e0b', desc: 'Device subscriptions' }
  ]

  return (
    <div style={modalOverlayStyle}>
      <div style={{ ...modalContentStyle, maxWidth: '500px' }}>
        <div style={{ padding: '24px 28px', borderBottom: '2px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>✨ Add Subscription</h2>
            <p style={{ fontSize: '14px', color: '#64748b' }}>Choose the subscription type</p>
          </div>
          <button onClick={onClose} style={{ padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '10px', cursor: 'pointer' }}>
            <X style={{ width: '20px', height: '20px', color: '#64748b' }} />
          </button>
        </div>
        <div style={{ padding: '24px' }}>
          {types.map((type) => (
            <button key={type.value} onClick={() => onSelect(type.value)} style={{
              width: '100%', padding: '20px', marginBottom: '12px',
              background: 'white', border: '2px solid #e2e8f0', borderRadius: '12px',
              display: 'flex', alignItems: 'center', gap: '16px', cursor: 'pointer',
              transition: 'all 0.2s'
            }}
            onMouseOver={(e) => { e.currentTarget.style.borderColor = type.color; e.currentTarget.style.background = `${type.color}08` }}
            onMouseOut={(e) => { e.currentTarget.style.borderColor = '#e2e8f0'; e.currentTarget.style.background = 'white' }}
            >
              <div style={{ width: '48px', height: '48px', background: `${type.color}15`, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <type.icon style={{ width: '24px', height: '24px', color: type.color }} />
              </div>
              <div style={{ textAlign: 'left' }}>
                <p style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>{type.value}</p>
                <p style={{ fontSize: '13px', color: '#64748b' }}>{type.desc}</p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

function SubscriptionFormModal({ selectedType, formData, setFormData, entitySearch, setEntitySearch, getEntityOptions, getFilteredPlans, handlePlanSelect, calculateDueDate, onSubmit, onClose }: any) {
  const [showEntityDropdown, setShowEntityDropdown] = useState(false)
  const filteredEntities = getEntityOptions()
  const availablePlans = getFilteredPlans()

  return (
    <div style={modalOverlayStyle}>
      <div style={{ ...modalContentStyle, maxWidth: '800px' }}>
        <div style={{ padding: '24px 28px', borderBottom: '2px solid #f1f5f9', display: 'flex', justifyContent: 'space-between', alignItems: 'center', position: 'sticky', top: 0, background: 'white', zIndex: 10 }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#0f172a' }}>📝 Add {selectedType} Subscription</h2>
            <p style={{ fontSize: '14px', color: '#6366f1', fontWeight: '600' }}>Fill in the details</p>
          </div>
          <button onClick={onClose} style={{ padding: '10px', background: '#f1f5f9', border: 'none', borderRadius: '10px', cursor: 'pointer' }}>
            <X style={{ width: '20px', height: '20px', color: '#64748b' }} />
          </button>
        </div>

        <form onSubmit={onSubmit} style={{ padding: '28px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
            {/* Entity Selection */}
            <div style={{ gridColumn: '1 / -1', position: 'relative' }}>
              <label style={labelStyle}>📌 Select {selectedType} <span style={{ color: '#ef4444' }}>*</span></label>
              <input
                type="text"
                value={entitySearch}
                onChange={(e) => { setEntitySearch(e.target.value); setShowEntityDropdown(true) }}
                onFocus={() => setShowEntityDropdown(true)}
                placeholder={`Search ${selectedType}...`}
                style={inputStyle}
              />
              {showEntityDropdown && filteredEntities.length > 0 && (
                <div style={{ position: 'absolute', top: '100%', left: 0, right: 0, background: 'white', border: '2px solid #e2e8f0', borderRadius: '10px', marginTop: '4px', maxHeight: '200px', overflowY: 'auto', zIndex: 100, boxShadow: '0 10px 30px rgba(0,0,0,0.1)' }}>
                  {filteredEntities.map((entity: any) => (
                    <div key={entity.id} onClick={() => { setFormData({ ...formData, entityId: entity.id.toString() }); setEntitySearch(entity.name); setShowEntityDropdown(false) }}
                      style={{ padding: '12px 16px', cursor: 'pointer', fontSize: '14px', borderBottom: '1px solid #f1f5f9' }}
                      onMouseOver={(e) => e.currentTarget.style.background = '#f8fafc'}
                      onMouseOut={(e) => e.currentTarget.style.background = 'white'}
                    >{entity.name}</div>
                  ))}
                </div>
              )}
            </div>

            {/* Plan Selection */}
            {availablePlans.length > 0 && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>📦 Select Plan (Optional)</label>
                <select value={formData.planId} onChange={(e) => handlePlanSelect(e.target.value)} style={inputStyle}>
                  <option value="">Custom Plan</option>
                  {availablePlans.map((plan: any) => (
                    <option key={plan.id} value={plan.id}>{plan.name} - ₹{plan.price} / {plan.duration} days</option>
                  ))}
                </select>
              </div>
            )}

            {/* Start Date */}
            <div>
              <label style={labelStyle}>📅 Start Date <span style={{ color: '#ef4444' }}>*</span></label>
              <input type="date" value={formData.startDate} onChange={(e) => setFormData({ ...formData, startDate: e.target.value })} required style={inputStyle} />
            </div>

            {/* Duration */}
            <div>
              <label style={labelStyle}>⏱️ Duration <span style={{ color: '#ef4444' }}>*</span></label>
              <select value={formData.duration} onChange={(e) => setFormData({ ...formData, duration: e.target.value })} required style={inputStyle}>
                <option value="">Select Duration...</option>
                {DURATIONS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>

            {formData.duration === '0' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>🔢 Custom Duration (Days) <span style={{ color: '#ef4444' }}>*</span></label>
                <input type="number" value={formData.customDuration} onChange={(e) => setFormData({ ...formData, customDuration: e.target.value })} placeholder="Enter days..." required min="1" style={inputStyle} />
              </div>
            )}

            {calculateDueDate() && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={{ ...labelStyle, color: '#10b981' }}>✓ End Date (Auto-calculated)</label>
                <input type="text" value={calculateDueDate()} readOnly style={{ ...inputStyle, border: '2px solid #10b981', background: '#ecfdf5', color: '#047857', fontWeight: '600' }} />
              </div>
            )}

            {/* Amount */}
            <div>
              <label style={labelStyle}>💰 Amount (₹) <span style={{ color: '#ef4444' }}>*</span></label>
              <input type="number" value={formData.amount} onChange={(e) => setFormData({ ...formData, amount: e.target.value })} placeholder="0.00" required min="0" step="0.01" style={inputStyle} />
            </div>

            {/* Payment Status */}
            <div>
              <label style={labelStyle}>💳 Payment Status <span style={{ color: '#ef4444' }}>*</span></label>
              <select value={formData.paymentStatus} onChange={(e) => setFormData({ ...formData, paymentStatus: e.target.value })} required style={inputStyle}>
                {PAYMENT_STATUS.map(status => <option key={status} value={status}>{status}</option>)}
              </select>
            </div>

            {formData.paymentStatus === 'PAID' && (
              <div style={{ gridColumn: '1 / -1' }}>
                <label style={labelStyle}>📆 Payment Date</label>
                <input type="date" value={formData.paymentDate} onChange={(e) => setFormData({ ...formData, paymentDate: e.target.value })} style={inputStyle} />
              </div>
            )}

            {formData.subscriptionType === 'DEVICE' && (
              <>
                <div>
                  <label style={labelStyle}>🚚 Shipping Date</label>
                  <input type="date" value={formData.shippingDate} onChange={(e) => setFormData({ ...formData, shippingDate: e.target.value })} style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>⭐ Device Level</label>
                  <select value={formData.deviceLevel} onChange={(e) => setFormData({ ...formData, deviceLevel: e.target.value })} style={inputStyle}>
                    <option value="">Choose level...</option>
                    {DEVICE_LEVELS.map(level => <option key={level} value={level}>{level}</option>)}
                  </select>
                </div>
              </>
            )}

            {/* Auto Renewal */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', padding: '16px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
                <input type="checkbox" checked={formData.autoRenewal} onChange={(e) => setFormData({ ...formData, autoRenewal: e.target.checked })} style={{ width: '18px', height: '18px', cursor: 'pointer' }} />
                <div>
                  <span style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', display: 'block' }}>🔄 Enable Auto-Renewal</span>
                  <span style={{ fontSize: '13px', color: '#64748b' }}>Automatically renew when expires</span>
                </div>
              </label>
            </div>

            {/* Notes */}
            <div style={{ gridColumn: '1 / -1' }}>
              <label style={labelStyle}>📝 Notes</label>
              <textarea value={formData.notes} onChange={(e) => setFormData({ ...formData, notes: e.target.value })} placeholder="Add notes..." rows={3} style={{ ...inputStyle, resize: 'vertical', fontFamily: 'inherit' }} />
            </div>

            {/* Submit */}
            <div style={{ gridColumn: '1 / -1', marginTop: '8px' }}>
              <button type="submit" style={{
                width: '100%', padding: '16px',
                background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
                color: 'white', border: 'none', borderRadius: '12px',
                fontSize: '16px', fontWeight: '800', cursor: 'pointer',
                boxShadow: '0 10px 30px rgba(99, 102, 241, 0.4)'
              }}>
                ✓ CREATE SUBSCRIPTION
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

function DetailItem({ label, value }: { label: string; value: string }) {
  return (
    <div style={{ padding: '12px', background: '#f8fafc', borderRadius: '10px', border: '2px solid #e2e8f0' }}>
      <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '600', marginBottom: '4px' }}>{label}</p>
      <p style={{ fontSize: '14px', color: '#0f172a', fontWeight: '700' }}>{value}</p>
    </div>
  )
}

// Styles
const modalOverlayStyle: React.CSSProperties = {
  position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
  background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)',
  display: 'flex', alignItems: 'center', justifyContent: 'center',
  zIndex: 10000, padding: '20px', animation: 'fadeIn 0.3s ease'
}

const modalContentStyle: React.CSSProperties = {
  background: 'white', borderRadius: '20px', width: '100%',
  maxHeight: '90vh', overflow: 'auto',
  boxShadow: '0 25px 60px rgba(0,0,0,0.3)', animation: 'scaleIn 0.3s ease'
}

const labelStyle: React.CSSProperties = {
  fontSize: '14px', fontWeight: '700', color: '#374151',
  marginBottom: '10px', display: 'block'
}

const inputStyle: React.CSSProperties = {
  width: '100%', padding: '14px 16px',
  border: '2px solid #e2e8f0', borderRadius: '10px',
  fontSize: '14px', outline: 'none'
}

const selectStyle: React.CSSProperties = {
  padding: '12px 16px', border: '2px solid #e2e8f0',
  borderRadius: '10px', fontSize: '14px', fontWeight: '500',
  cursor: 'pointer', outline: 'none', minWidth: '140px'
}

const thStyle: React.CSSProperties = {
  padding: '16px', textAlign: 'left', fontSize: '12px', fontWeight: '700', letterSpacing: '0.5px'
}

const tdStyle: React.CSSProperties = {
  padding: '16px', fontSize: '14px'
}

const actionBtnStyle = (color: string): React.CSSProperties => ({
  padding: '12px 20px',
  background: `linear-gradient(135deg, ${color} 0%, ${color}dd 100%)`,
  color: 'white', border: 'none', borderRadius: '10px',
  fontSize: '14px', fontWeight: '700', cursor: 'pointer',
  display: 'flex', alignItems: 'center', gap: '8px',
  boxShadow: `0 4px 15px ${color}40`
})

const iconBtnStyle = (color: string): React.CSSProperties => ({
  padding: '8px', background: `${color}15`, border: 'none',
  borderRadius: '8px', cursor: 'pointer', color
})

const paginationBtnStyle = (disabled: boolean): React.CSSProperties => ({
  padding: '8px 14px',
  background: disabled ? '#f1f5f9' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
  color: disabled ? '#94a3b8' : 'white',
  border: 'none', borderRadius: '6px',
  fontSize: '13px', fontWeight: '700',
  cursor: disabled ? 'not-allowed' : 'pointer'
})