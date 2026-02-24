'use client'

import React, { useState, useEffect } from 'react'
import { 
  CreditCard, Calendar, TrendingUp, AlertCircle, CheckCircle, 
  Clock, Package, IndianRupee, RefreshCw, Building2, Cpu, Users, ShoppingCart, Eye,
  ChevronRight, Info, Download, Bell, Zap, Crown, Shield, X, Wifi, Smartphone
} from 'lucide-react'
import PaymentSuccessModal from '@/app/components/PaymentSuccessModal'

interface DeviceDetail {
  id: number
  deviceName: string
  deviceAlias?: string
  imeiNumber?: string
  simNumber?: string
}

interface UserSubscription {
  id: number
  subscriptionNumber: string
  type: string
  name: string
  planName: string
  planId?: number
  startDate: string
  endDate: string
  duration: number
  amount: number
  paymentStatus: string
  status: string
  autoRenewal: boolean
  daysRemaining?: number
  isExpiringSoon?: boolean
  isOverdue?: boolean
  planCategory?: string
  entityName?: string
  dashboardPrice?: number
  simPrice?: number
  entityId?: number
  razorpayOrderId?: string
  userId?: number
  createdById?: number
  organizationId?: number
  vendorId?: number
  deviceDetails?: DeviceDetail[]
}

interface SubscriptionPlan {
  id: number
  name: string
  description: string
  planType: string
  planCategory: string
  duration: number
  price: number
  features: string[]
  isPopular?: boolean
  entityId?: number
  entityName?: string
  totalDevices?: number
  pricePerDevice?: number
  dashboardPrice?: number
  simPrice?: number
  offers?: any[]
  deviceDetails?: DeviceDetail[]
  isActive?: boolean
}

interface AuthUser {
  id: number
  name: string
  email: string
  role: string
  organizationId?: number | null
  vendorId?: number | null
}

export default function MySubscriptionsPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [subscriptions, setSubscriptions] = useState<UserSubscription[]>([])
  const [availablePlans, setAvailablePlans] = useState<SubscriptionPlan[]>([])
  const [loading, setLoading] = useState(true)
  const [activeTab, setActiveTab] = useState<'overview' | 'active' | 'shop'>('overview')
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [showPurchaseModal, setShowPurchaseModal] = useState(false)
  const [showBreakdownModal, setShowBreakdownModal] = useState(false)
  const [paymentSuccess, setPaymentSuccess] = useState<any>(null)
  const [currentMonthCost, setCurrentMonthCost] = useState(0)
  const [forecastedCost, setForecastedCost] = useState(0)
  const [monthlyTrend, setMonthlyTrend] = useState<any[]>([])
  const [currentMonthDashboard, setCurrentMonthDashboard] = useState(0)
  const [currentMonthSIM, setCurrentMonthSIM] = useState(0)
  const [previousMonthCost, setPreviousMonthCost] = useState(0)
  const [previousMonthDashboard, setPreviousMonthDashboard] = useState(0)
  const [previousMonthSIM, setPreviousMonthSIM] = useState(0)
  const [renewalSubscriptionId, setRenewalSubscriptionId] = useState<number | null>(null)
  const [allDevices, setAllDevices] = useState<any[]>([])

  useEffect(() => { fetchCurrentUser() }, [])

  useEffect(() => {
    if (currentUser) {
      fetchMySubscriptions()
      fetchAvailablePlans()
      fetchAllDevices()
    }
  }, [currentUser])

  async function fetchCurrentUser() {
    try {
      const res = await fetch('http://localhost:3000/api/auth/me', { credentials: 'include' })
      const data = await res.json()
      if (data?.success && data.user) setCurrentUser(data.user)
      else { const c = localStorage.getItem('user'); if (c) setCurrentUser(JSON.parse(c)) }
    } catch { const c = localStorage.getItem('user'); if (c) setCurrentUser(JSON.parse(c)) }
  }

  async function fetchAllDevices() {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions', { credentials: 'include' })
      const data = await res.json()
      setAllDevices(data.devices || [])
    } catch (error) { console.error('Failed to fetch devices:', error) }
  }

  function getDevicesForSubscription(sub: UserSubscription): DeviceDetail[] {
    if (sub.deviceDetails && sub.deviceDetails.length > 0) return sub.deviceDetails
    if (!sub.entityId || allDevices.length === 0) return []
    
    let filtered: any[] = []
    if (sub.type === 'ORGANIZATION') filtered = allDevices.filter((d: any) => d.organizationId === sub.entityId)
    else if (sub.type === 'VENDOR') filtered = allDevices.filter((d: any) => d.vendorId === sub.entityId)
    else if (sub.type === 'DEVICE') filtered = allDevices.filter((d: any) => d.userId === sub.entityId || d.userId === sub.userId || d.userId === sub.createdById)
    
    return filtered.map((d: any) => ({
      id: d.id, deviceName: d.deviceName || '', deviceAlias: d.deviceAlias || '',
      imeiNumber: d.imeiNumber || '', simNumber: d.simNumber || ''
    }))
  }

  async function fetchMySubscriptions() {
    if (!currentUser) return
    try {
      const params = new URLSearchParams()
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      if (currentUser.organizationId) params.append('organizationId', currentUser.organizationId.toString())
      if (currentUser.vendorId) params.append('vendorId', currentUser.vendorId.toString())

      const res = await fetch(`http://localhost:3000/api/my-subscriptions?${params.toString()}`, { credentials: 'include' })
      const data = await res.json()

      if (data.success) {
        let allSubscriptions = (data.subscriptions || []).map((sub: any) => {
          let endDate: Date
          if (typeof sub.endDate === 'string' && sub.endDate.includes('/')) endDate = new Date(sub.endDate.split('/').reverse().join('-'))
          else endDate = new Date(sub.endDate)
          
          const today = new Date(); today.setHours(0, 0, 0, 0)
          const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          
          const planCategory = sub.planCategory || (sub.plan?.planCategory) || (sub.planName?.toLowerCase().includes('sim') ? 'SIM' : 'DASHBOARD')
          const entityName = sub.entityName || sub.plan?.entityName || sub.organizationName || sub.organization?.name || sub.vendorName || sub.vendor?.name || sub.userName || sub.planName || sub.plan?.name || ''

          let startDateDisplay = sub.startDate
          let endDateDisplay = sub.endDate
          if (sub.startDate && !String(sub.startDate).includes('/')) { const sd = new Date(sub.startDate); startDateDisplay = `${String(sd.getDate()).padStart(2,'0')}/${String(sd.getMonth()+1).padStart(2,'0')}/${sd.getFullYear()}` }
          if (sub.endDate && !String(sub.endDate).includes('/')) { const ed = new Date(sub.endDate); endDateDisplay = `${String(ed.getDate()).padStart(2,'0')}/${String(ed.getMonth()+1).padStart(2,'0')}/${ed.getFullYear()}` }

          let deviceDetails: DeviceDetail[] = []
          try {
            if (sub.plan?.description) {
              const parsed = typeof sub.plan.description === 'string' ? JSON.parse(sub.plan.description) : sub.plan.description
              deviceDetails = parsed.deviceDetails || []
            }
          } catch { /* ignore */ }
          
          return {
            ...sub, id: sub.id, subscriptionNumber: sub.subscriptionNumber,
            type: sub.subscriptionType || sub.type,
            planName: sub.planName || sub.plan?.name || '',
            planId: sub.planId || sub.plan?.id || null,
            startDate: startDateDisplay, endDate: endDateDisplay,
            duration: sub.customDuration || sub.duration || sub.plan?.duration || 0,
            amount: Number(sub.amount) || 0,
            paymentStatus: sub.paymentStatus, status: sub.status,
            autoRenewal: sub.autoRenewal || false, daysRemaining,
            isExpiringSoon: daysRemaining > 0 && daysRemaining <= 30,
            isOverdue: daysRemaining < 0, planCategory, entityName,
            dashboardPrice: Number(sub.dashboardPrice) || 0,
            simPrice: Number(sub.simPrice) || 0,
            entityId: sub.entityId || null,
            userId: sub.userId || sub.createdById,
            createdById: sub.createdById,
            organizationId: sub.organizationId,
            vendorId: sub.vendorId,
            deviceDetails,
          }
        })

        // 🔥 Backend handles RBAC filtering via query params (userId, userRole, organizationId, vendorId)
        // Frontend just uses whatever backend returns
        console.log('📊 User:', { id: currentUser.id, role: currentUser.role, orgId: currentUser.organizationId, vendorId: currentUser.vendorId })
        console.log('📊 API returned:', allSubscriptions.length, 'subscriptions')
        if (allSubscriptions.length > 0) {
          console.log('📊 Sample:', allSubscriptions.slice(0, 2).map((s: any) => ({
            id: s.id, type: s.type, status: s.status, paymentStatus: s.paymentStatus,
            userId: s.userId, createdById: s.createdById, entityId: s.entityId, entityName: s.entityName
          })))
        }
        setSubscriptions(allSubscriptions)
        calculateCosts(allSubscriptions)
      }
    } catch (error) { console.error('Failed to fetch subscriptions:', error) }
    finally { setLoading(false) }
  }

  async function fetchAvailablePlans() {
    if (!currentUser) return
    try {
      const res = await fetch('http://localhost:3000/api/subscription-plans?active=true', { credentials: 'include' })
      const data = await res.json()
      if (data.success) {
        let filteredPlans = (data.plans || []).map((plan: any) => ({
          id: plan.id, name: plan.name, description: plan.description || '',
          planType: plan.planType || 'ORGANIZATION', planCategory: plan.planCategory || 'DASHBOARD',
          duration: parseInt(plan.duration) || 0, price: parseFloat(plan.totalPrice || plan.price) || 0,
          features: Array.isArray(plan.features) ? plan.features : [],
          entityId: plan.entityId, entityName: plan.entityName,
          totalDevices: plan.totalDevices, pricePerDevice: plan.pricePerDevice,
          dashboardPrice: plan.dashboardPrice, simPrice: plan.simPrice,
          offers: plan.offers || [], deviceDetails: plan.deviceDetails || [],
          isActive: plan.isActive, isPopular: false
        }))

        // 🔥 RBAC: Filter plans based on user role + entity matching
        if (currentUser.role === 'END_USER') {
          filteredPlans = filteredPlans.filter((p: SubscriptionPlan) => 
            p.planType === 'DEVICE' && (p.entityId === currentUser.id || !p.entityId)
          )
        } else if (currentUser.role === 'ORGANIZATION') {
          filteredPlans = filteredPlans.filter((p: SubscriptionPlan) => 
            p.planType === 'ORGANIZATION' && (p.entityId === currentUser.organizationId || !p.entityId)
          )
        } else if (currentUser.role === 'VENDOR') {
          filteredPlans = filteredPlans.filter((p: SubscriptionPlan) => 
            p.planType === 'VENDOR' && (p.entityId === currentUser.vendorId || !p.entityId)
          )
        }

        setAvailablePlans(filteredPlans)
      }
    } catch (error) { console.error('Failed to fetch plans:', error) }
  }

  function calculateCosts(subs: UserSubscription[]) {
    const cm = new Date().getMonth(), cy = new Date().getFullYear()
    const pm = cm === 0 ? 11 : cm - 1, py = cm === 0 ? cy - 1 : cy
    const pD = (s: string) => s.includes('/') ? new Date(s.split('/').reverse().join('-')) : new Date(s)

    const cmSubs = subs.filter(s => { const d = pD(s.startDate); return d.getMonth() === cm && d.getFullYear() === cy })
    setCurrentMonthCost(cmSubs.reduce((a, s) => a + s.amount, 0))
    setCurrentMonthDashboard(cmSubs.filter(s => s.planCategory === 'DASHBOARD').reduce((a, s) => a + (s.dashboardPrice || s.amount), 0))
    setCurrentMonthSIM(cmSubs.filter(s => s.planCategory === 'SIM').reduce((a, s) => a + (s.simPrice || s.amount), 0))

    const pmSubs = subs.filter(s => { const d = pD(s.startDate); return d.getMonth() === pm && d.getFullYear() === py })
    setPreviousMonthCost(pmSubs.reduce((a, s) => a + s.amount, 0))
    setPreviousMonthDashboard(pmSubs.filter(s => s.planCategory === 'DASHBOARD').reduce((a, s) => a + (s.dashboardPrice || s.amount), 0))
    setPreviousMonthSIM(pmSubs.filter(s => s.planCategory === 'SIM').reduce((a, s) => a + (s.simPrice || s.amount), 0))

    setForecastedCost(subs.filter(s => s.paymentStatus === 'PENDING' || (s.autoRenewal && s.daysRemaining && s.daysRemaining <= 30)).reduce((a, s) => a + s.amount, 0))

    const trend = []
    for (let i = 5; i >= 0; i--) {
      const d = new Date(cy, cm - i, 1)
      const ms = subs.filter(s => { const sd = pD(s.startDate); return sd.getMonth() === d.getMonth() && sd.getFullYear() === d.getFullYear() })
      trend.push({
        month: d.toLocaleString('en-US', { month: 'short', year: '2-digit' }),
        cost: ms.reduce((a, s) => a + s.amount, 0),
        dashboard: ms.filter(s => s.planCategory === 'DASHBOARD').reduce((a, s) => a + (s.dashboardPrice || s.amount), 0),
        sim: ms.filter(s => s.planCategory === 'SIM').reduce((a, s) => a + (s.simPrice || s.amount), 0)
      })
    }
    setMonthlyTrend(trend)
  }

  const handlePayNow = async (subscription: UserSubscription) => {
    try {
      const res = await loadRazorpayScript()
      if (!res) { alert('Razorpay SDK failed to load.'); return }
      const orderRes = await fetch('http://localhost:3000/api/subscriptions/create-order', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subscriptionId: subscription.id, amount: subscription.amount })
      })
      const orderData = await orderRes.json()
      if (!orderData.success) throw new Error(orderData.error || 'Failed to create order')
      new (window as any).Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_YOUR_KEY',
        amount: subscription.amount * 100, currency: 'INR', name: 'Frinso IoT',
        description: `Payment for ${subscription.entityName || subscription.planName}`,
        order_id: orderData.orderId,
        handler: async (r: any) => { await verifyPayment(r, subscription.id) },
        prefill: { name: currentUser?.name || '', email: currentUser?.email || '' },
        theme: { color: '#6366f1' }
      }).open()
    } catch (error: any) { alert(error.message || 'Payment failed.') }
  }

  const loadRazorpayScript = () => new Promise((resolve) => {
    if ((window as any).Razorpay) { resolve(true); return }
    const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'
    s.onload = () => resolve(true); s.onerror = () => resolve(false); document.body.appendChild(s)
  })

  const verifyPayment = async (paymentResponse: any, subscriptionId: number) => {
    try {
      const vr = await fetch('http://localhost:3000/api/subscriptions/verify-payment', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          razorpay_order_id: paymentResponse.razorpay_order_id,
          razorpay_payment_id: paymentResponse.razorpay_payment_id,
          razorpay_signature: paymentResponse.razorpay_signature, subscriptionId
        })
      })
      const data = await vr.json()
      if (data.success) {
        setPaymentSuccess({ subscription: data.subscription, receipt: data.receipt, message: data.message })
        setShowPurchaseModal(false)
        setSelectedPlan(null)
        setRenewalSubscriptionId(null)
        setTimeout(() => fetchMySubscriptions(), 1500)
      } else throw new Error(data.error || 'Verification failed')
    } catch (error: any) { alert(error.message || 'Payment verification failed') }
  }

  const handleRenewSubscription = async (subscription: UserSubscription) => {
    setRenewalSubscriptionId(subscription.id)
    let mp = null
    if (subscription.planId) mp = availablePlans.find(p => p.id === subscription.planId)
    if (!mp && subscription.entityId) mp = availablePlans.find(p => p.entityId === subscription.entityId && p.planType === subscription.type && p.planCategory === subscription.planCategory)
    if (!mp && subscription.entityName) mp = availablePlans.find(p => (p.entityName === subscription.entityName || p.name === subscription.entityName) && p.planType === subscription.type && p.planCategory === subscription.planCategory)
    if (!mp) mp = availablePlans.find(p => p.planType === subscription.type && p.planCategory === subscription.planCategory)
    if (!mp) mp = availablePlans.find(p => p.planType === subscription.type)
    if (mp) { setSelectedPlan(mp); setShowPurchaseModal(true) }
    else alert(`No matching plan found to renew.\n\nType: ${subscription.type}\nCategory: ${subscription.planCategory}\nEntity: ${subscription.entityName}\n\nPlease contact admin.`)
  }

  const activeSubscriptions = subscriptions.filter(s => (s.status === 'ACTIVE' || s.status === 'SCHEDULED') && s.paymentStatus === 'PAID' && !s.isOverdue)
  const expiringSoon = subscriptions.filter(s => s.isExpiringSoon && s.paymentStatus === 'PAID')
  const overdueSubscriptions = subscriptions.filter(s => s.isOverdue && s.paymentStatus === 'PAID')
  const pendingPayments = subscriptions.filter(s => s.paymentStatus === 'PENDING')
  const totalSpent = subscriptions.filter(s => s.paymentStatus === 'PAID').reduce((a, s) => a + s.amount, 0)
  const pendingAmount = pendingPayments.reduce((a, s) => a + s.amount, 0)

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '80vh' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: '60px', height: '60px', border: '4px solid #f1f5f9', borderTop: '4px solid #6366f1', borderRadius: '50%', margin: '0 auto 20px', animation: 'spin 1s linear infinite' }} />
          <p style={{ color: '#64748b', fontWeight: '600' }}>Loading your subscriptions...</p>
        </div>
      </div>
    )
  }

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(180deg, #f8fafc 0%, #e2e8f0 100%)', padding: '24px' }}>
      <style jsx>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeIn { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.7; } }
        @keyframes blink { 0%, 50%, 100% { opacity: 1; } 25%, 75% { opacity: 0.5; } }
      `}</style>

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '32px', animation: 'fadeIn 0.5s ease' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1 style={{ fontSize: '36px', fontWeight: '900', color: '#0f172a', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <CreditCard style={{ width: '40px', height: '40px', color: '#6366f1' }} /> My Subscriptions
              </h1>
              <p style={{ color: '#64748b', fontSize: '16px' }}>Manage your subscriptions and view costs</p>
            </div>
            {currentUser && (
              <div style={{
                padding: '12px 20px',
                background: currentUser.role === 'END_USER' ? 'linear-gradient(135deg, #f59e0b, #d97706)' : currentUser.role === 'ORGANIZATION' ? 'linear-gradient(135deg, #3b82f6, #2563eb)' : currentUser.role === 'VENDOR' ? 'linear-gradient(135deg, #ec4899, #db2777)' : 'linear-gradient(135deg, #6366f1, #4f46e5)',
                color: 'white', borderRadius: '12px', fontSize: '14px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 15px rgba(0,0,0,0.2)'
              }}>
                {currentUser.role === 'END_USER' && <Cpu style={{ width: '18px', height: '18px' }} />}
                {currentUser.role === 'ORGANIZATION' && <Building2 style={{ width: '18px', height: '18px' }} />}
                {currentUser.role === 'VENDOR' && <Users style={{ width: '18px', height: '18px' }} />}
                {(currentUser.role === 'SUPER_ADMIN' || currentUser.role === 'ADMIN') && <Shield style={{ width: '18px', height: '18px' }} />}
                {currentUser.role.replace('_', ' ')}
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div style={{ marginBottom: '24px', display: 'flex', gap: '8px', borderBottom: '2px solid #e2e8f0' }}>
          <TabButton active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" icon={<TrendingUp />} />
          <TabButton active={activeTab === 'active'} onClick={() => setActiveTab('active')} label={`Active (${activeSubscriptions.length})`} icon={<CheckCircle />} />
          <TabButton active={activeTab === 'shop'} onClick={() => setActiveTab('shop')} label="Purchase Plans" icon={<ShoppingCart />} />
        </div>

        {/* ==================== OVERVIEW TAB ==================== */}
        {activeTab === 'overview' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <CostCard title="Current Month" amount={currentMonthCost} change={previousMonthCost > 0 ? Math.round(((currentMonthCost - previousMonthCost) / previousMonthCost) * 100) : 0} icon={<Calendar />} gradient="linear-gradient(135deg, #6366f1, #4f46e5)" dashboardAmount={currentMonthDashboard} simAmount={currentMonthSIM} />
              <CostCard title="Forecasted End" amount={forecastedCost} change={previousMonthCost > 0 ? Math.round(((forecastedCost - previousMonthCost) / previousMonthCost) * 100) : 0} icon={<TrendingUp />} gradient="linear-gradient(135deg, #8b5cf6, #7c3aed)" />
              <CostCard title="Total Spent" amount={totalSpent} icon={<IndianRupee />} gradient="linear-gradient(135deg, #10b981, #059669)" onClick={() => setShowBreakdownModal(true)} clickable />
              <CostCard title="Pending Payments" amount={pendingAmount} icon={<Clock />} gradient="linear-gradient(135deg, #f59e0b, #d97706)" alert={pendingAmount > 0} />
            </div>

            {/* Pending Payments */}
            {pendingPayments.length > 0 && (
              <div style={{ background: 'white', borderRadius: '20px', padding: '28px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', marginBottom: '32px', border: '2px solid #fbbf24' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Clock style={{ width: '24px', height: '24px', color: '#f59e0b' }} /> Pending Payments ({pendingPayments.length})
                </h2>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
                  {pendingPayments.map(sub => <PendingSubscriptionCard key={sub.id} subscription={sub} onPayNow={handlePayNow} devices={getDevicesForSubscription(sub)} />)}
                </div>
              </div>
            )}

            {/* Cost Chart */}
            <div style={{ background: 'white', borderRadius: '20px', padding: '28px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', marginBottom: '32px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', marginBottom: '4px' }}>Cost and Usage</h2>
                  <p style={{ fontSize: '14px', color: '#64748b' }}>Last 6 months spending trend</p>
                </div>
                <button onClick={() => {
                  const csv = [['Month','Total','Dashboard','SIM'], ...monthlyTrend.map(m => [m.month, m.cost, m.dashboard||0, m.sim||0])].map(r => r.join(',')).join('\n')
                  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `cost-${new Date().toISOString().split('T')[0]}.csv`; a.click()
                }} style={{ padding: '8px 16px', background: '#f8fafc', border: '2px solid #e2e8f0', borderRadius: '8px', fontSize: '13px', fontWeight: '600', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Download style={{ width: '14px', height: '14px' }} /> Export
                </button>
              </div>
              <div style={{ height: '250px', display: 'flex', alignItems: 'flex-end', gap: '16px', justifyContent: 'space-between' }}>
                {monthlyTrend.map((item, idx) => {
                  const max = Math.max(...monthlyTrend.map(m => m.cost), 1)
                  const hPct = (item.cost / max) * 100
                  return (
                    <div key={idx} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontSize: '14px', fontWeight: '700', color: '#0f172a' }}>₹{item.cost}</span>
                      <div style={{ width: '100%', height: `${Math.max(hPct, 5)}px`, background: idx === monthlyTrend.length - 1 ? 'linear-gradient(180deg, #6366f1, #4f46e5)' : 'linear-gradient(180deg, #94a3b8, #64748b)', borderRadius: '8px 8px 0 0', position: 'relative', overflow: 'hidden' }}>
                        {item.dashboard > 0 && <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${item.cost > 0 ? (item.dashboard/item.cost)*100 : 0}%`, background: 'linear-gradient(180deg, #6366f1, #4f46e5)' }} />}
                        {item.sim > 0 && <div style={{ position: 'absolute', bottom: `${item.cost > 0 ? (item.dashboard/item.cost)*100 : 0}%`, left: 0, right: 0, height: `${item.cost > 0 ? (item.sim/item.cost)*100 : 0}%`, background: 'linear-gradient(180deg, #fbbf24, #f59e0b)' }} />}
                      </div>
                      <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>{item.month}</span>
                    </div>
                  )
                })}
              </div>
              <div style={{ marginTop: '24px', paddingTop: '20px', borderTop: '2px solid #f1f5f9', display: 'flex', gap: '24px', flexWrap: 'wrap' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', borderRadius: '4px' }} /><span style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>Dashboard</span></div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '16px', height: '16px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', borderRadius: '4px' }} /><span style={{ fontSize: '13px', color: '#64748b', fontWeight: '600' }}>SIM</span></div>
              </div>
            </div>

            {/* Alerts */}
            {(expiringSoon.length > 0 || overdueSubscriptions.length > 0) && (
              <div style={{ background: 'white', borderRadius: '20px', padding: '28px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', marginBottom: '32px' }}>
                <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <Bell style={{ width: '24px', height: '24px', color: '#f59e0b' }} /> Alerts
                </h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {expiringSoon.map(s => <AlertCard key={s.id} type="warning" title={`${s.entityName || s.planName} expiring soon`} message={`Expires in ${s.daysRemaining} days`} action="Renew Now" onAction={() => handleRenewSubscription(s)} />)}
                  {overdueSubscriptions.map(s => <AlertCard key={s.id} type="error" title={`${s.entityName || s.planName} expired`} message={`Expired ${Math.abs(s.daysRemaining||0)} days ago`} action="Renew Now" onAction={() => handleRenewSubscription(s)} />)}
                </div>
              </div>
            )}

            {/* Quick Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
              <QuickStatCard icon={<CheckCircle />} label="Active" value={activeSubscriptions.length} color="#10b981" />
              <QuickStatCard icon={<AlertCircle />} label="Expiring Soon" value={expiringSoon.length} color="#f59e0b" />
              <QuickStatCard icon={<RefreshCw />} label="Auto-Renewal" value={subscriptions.filter(s => s.autoRenewal).length} color="#6366f1" />
            </div>

            {/* Active Preview */}
            {activeSubscriptions.length > 0 && (
              <div style={{ marginBottom: '32px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                  <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a' }}>Active Subscriptions</h2>
                  <button onClick={() => setActiveTab('active')} style={{ padding: '10px 20px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '14px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    View All <ChevronRight style={{ width: '16px', height: '16px' }} />
                  </button>
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '20px' }}>
                  {activeSubscriptions.slice(0, 3).map(sub => <SubscriptionCard key={sub.id} subscription={sub} onRenew={handleRenewSubscription} devices={getDevicesForSubscription(sub)} />)}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ==================== ACTIVE TAB ==================== */}
        {activeTab === 'active' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            {activeSubscriptions.length === 0 ? (
              <EmptyState icon={<Package />} title="No Active Subscriptions" message="You don't have any active subscriptions" action="Browse Plans" onAction={() => setActiveTab('shop')} />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))', gap: '20px' }}>
                {activeSubscriptions.map(sub => <SubscriptionCard key={sub.id} subscription={sub} onRenew={handleRenewSubscription} devices={getDevicesForSubscription(sub)} />)}
              </div>
            )}
          </div>
        )}

        {/* ==================== SHOP TAB ==================== */}
        {activeTab === 'shop' && (
          <div style={{ animation: 'fadeIn 0.5s ease' }}>
            <div style={{ textAlign: 'center', marginBottom: '40px' }}>
              <h2 style={{ fontSize: '32px', fontWeight: '900', color: '#0f172a', marginBottom: '12px' }}>Choose Your Plan</h2>
              <p style={{ fontSize: '16px', color: '#64748b', maxWidth: '600px', margin: '0 auto' }}>Select the perfect subscription plan for your needs</p>
            </div>
            {availablePlans.length === 0 ? (
              <EmptyState icon={<Package />} title="No Plans Available" message="No subscription plans available for your account" />
            ) : (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px', maxWidth: '1200px', margin: '0 auto' }}>
                {availablePlans.map(plan => <PlanCard key={plan.id} plan={plan} onSelect={() => { setSelectedPlan(plan); setRenewalSubscriptionId(null); setShowPurchaseModal(true) }} />)}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
      {showBreakdownModal && <TotalSpentBreakdownModal subscriptions={subscriptions.filter(s => s.paymentStatus === 'PAID')} onClose={() => setShowBreakdownModal(false)} />}
      {showPurchaseModal && selectedPlan && <PurchaseModal plan={selectedPlan} currentUser={currentUser} parentSubscriptionId={renewalSubscriptionId} onClose={() => { setShowPurchaseModal(false); setSelectedPlan(null); setRenewalSubscriptionId(null) }} onSuccess={() => { fetchMySubscriptions(); setActiveTab('active') }} onPaymentComplete={verifyPayment} />}
      {paymentSuccess && <PaymentSuccessModal data={paymentSuccess} onClose={() => { setPaymentSuccess(null); fetchMySubscriptions(); setActiveTab('active') }} />}
    </div>
  )
}

// ========== SUBSCRIPTION CARD WITH DEVICE DETAILS ==========
function SubscriptionCard({ subscription, onRenew, devices }: { subscription: UserSubscription; onRenew: (sub: UserSubscription) => void; devices: DeviceDetail[] }) {
  const [showDevices, setShowDevices] = React.useState(false)
  const getDaysColor = (days: number) => {
    if (days < 0) return { bg: '#fee2e2', text: '#991b1b' }
    if (days <= 7) return { bg: '#fee2e2', text: '#991b1b' }
    if (days <= 30) return { bg: '#fef3c7', text: '#92400e' }
    return { bg: '#dcfce7', text: '#166534' }
  }
  const colors = getDaysColor(subscription.daysRemaining || 0)
  const isPlanSIM = subscription.planCategory === 'SIM'
  const showBlinkingRenew = subscription.isExpiringSoon || subscription.isOverdue
  const isScheduled = subscription.status === 'SCHEDULED'

  return (
    <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: isScheduled ? '2px solid #8b5cf6' : showBlinkingRenew ? '2px solid #f59e0b' : '2px solid #f1f5f9', transition: 'all 0.3s', animation: showBlinkingRenew ? 'blink 2s infinite' : 'none' }}
      onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-4px)'}
      onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}>
      
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '16px' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
            <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>{subscription.entityName || subscription.planName || 'N/A'}</h3>
            {isPlanSIM
              ? <div style={{ padding: '4px 10px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: 'white', borderRadius: '6px', fontSize: '10px', fontWeight: '800', display: 'flex', alignItems: 'center', gap: '4px' }}>📶 SIM</div>
              : <div style={{ padding: '4px 10px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', borderRadius: '6px', fontSize: '10px', fontWeight: '800' }}>📊 DASHBOARD</div>
            }
            {isScheduled && <div style={{ padding: '4px 10px', background: 'linear-gradient(135deg, #8b5cf6, #7c3aed)', color: 'white', borderRadius: '6px', fontSize: '10px', fontWeight: '800' }}>🔜 SCHEDULED</div>}
          </div>
          <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>{subscription.subscriptionNumber}</p>
        </div>
        {subscription.autoRenewal && (
          <div style={{ padding: '6px 12px', background: '#dcfce7', color: '#166534', borderRadius: '8px', fontSize: '11px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <RefreshCw style={{ width: '12px', height: '12px' }} /> AUTO
          </div>
        )}
      </div>

      {/* Dates */}
      <div style={{ padding: '16px', background: isPlanSIM ? 'linear-gradient(135deg, #fef3c7, #fde68a)' : 'linear-gradient(135deg, #f8fafc, #f1f5f9)', borderRadius: '12px', marginBottom: '16px', border: `2px solid ${isPlanSIM ? '#fbbf24' : '#e2e8f0'}` }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '12px' }}>
          <div><p style={{ fontSize: '11px', fontWeight: '600', color: '#94a3b8', marginBottom: '4px' }}>PURCHASE DATE</p><p style={{ fontWeight: '700', color: '#0f172a', fontSize: '14px' }}>{subscription.startDate}</p></div>
          <div><p style={{ fontSize: '11px', fontWeight: '600', color: '#94a3b8', marginBottom: '4px' }}>EXPIRY DATE</p><p style={{ fontWeight: '700', color: '#0f172a', fontSize: '14px' }}>{subscription.endDate}</p></div>
        </div>
      </div>

      {/* 🔥 DEVICE DETAILS SECTION */}
      {devices.length > 0 && (
        <div style={{ marginBottom: '16px' }}>
          <button onClick={() => setShowDevices(!showDevices)} style={{
            width: '100%', padding: '12px 16px',
            background: isPlanSIM ? '#fffbeb' : '#eef2ff',
            border: `2px solid ${isPlanSIM ? '#fde68a' : '#c7d2fe'}`,
            borderRadius: showDevices ? '10px 10px 0 0' : '10px',
            cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              {isPlanSIM ? <Wifi style={{ width: '16px', height: '16px', color: '#f59e0b' }} /> : <Cpu style={{ width: '16px', height: '16px', color: '#667eea' }} />}
              <span style={{ fontSize: '13px', fontWeight: '700', color: isPlanSIM ? '#92400e' : '#4338ca' }}>
                {isPlanSIM ? `📶 ${devices.length} SIM Device${devices.length > 1 ? 's' : ''}` : `📊 ${devices.length} Device${devices.length > 1 ? 's' : ''}`}
              </span>
            </div>
            <ChevronRight style={{ width: '16px', height: '16px', color: '#94a3b8', transform: showDevices ? 'rotate(90deg)' : 'rotate(0deg)', transition: 'transform 0.2s' }} />
          </button>

          {showDevices && (
            <div style={{ border: `2px solid ${isPlanSIM ? '#fde68a' : '#c7d2fe'}`, borderTop: 'none', borderRadius: '0 0 10px 10px', overflow: 'hidden', maxHeight: '300px', overflowY: 'auto' }}>
              {devices.map((device, idx) => (
                <div key={device.id || idx} style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  padding: '12px 16px', background: idx % 2 === 0 ? 'white' : '#fafafa',
                  borderTop: idx > 0 ? '1px solid #f1f5f9' : 'none'
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <div style={{ width: '32px', height: '32px', borderRadius: '8px', background: isPlanSIM ? '#fef3c7' : '#e0e7ff', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {isPlanSIM ? <Wifi style={{ width: '14px', height: '14px', color: '#f59e0b' }} /> : <Cpu style={{ width: '14px', height: '14px', color: '#667eea' }} />}
                    </div>
                    <div>
                      <p style={{ fontSize: '13px', fontWeight: '700', color: '#1f2937' }}>{device.deviceName}</p>
                      {device.deviceAlias && <p style={{ fontSize: '10px', color: '#94a3b8' }}>{device.deviceAlias}</p>}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    {isPlanSIM ? (
                      <span style={{ fontSize: '12px', fontFamily: 'monospace', fontWeight: '700', color: '#92400e', background: '#fef3c7', padding: '3px 8px', borderRadius: '4px', border: '1px solid #fde68a' }}>
                        📶 {device.simNumber || 'N/A'}
                      </span>
                    ) : (
                      <span style={{ fontSize: '12px', fontFamily: 'monospace', fontWeight: '700', color: '#4338ca', background: '#e0e7ff', padding: '3px 8px', borderRadius: '4px', border: '1px solid #c7d2fe' }}>
                        📊 {device.imeiNumber || 'N/A'}
                      </span>
                    )}
                    <p style={{ fontSize: '10px', color: '#94a3b8', marginTop: '2px' }}>
                      {isPlanSIM ? `IMEI: ${device.imeiNumber || 'N/A'}` : `SIM: ${device.simNumber || 'N/A'}`}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Days Remaining */}
      <div style={{ padding: '16px', background: colors.bg, borderRadius: '10px', textAlign: 'center', marginBottom: '16px' }}>
        <p style={{ fontSize: '32px', fontWeight: '900', color: colors.text, marginBottom: '4px' }}>
          {subscription.daysRemaining && subscription.daysRemaining < 0 ? Math.abs(subscription.daysRemaining) : subscription.daysRemaining}
        </p>
        <p style={{ fontSize: '14px', fontWeight: '700', color: colors.text }}>
          {subscription.daysRemaining && subscription.daysRemaining < 0 ? 'Days Overdue' : 'Days Remaining'}
        </p>
      </div>

      {/* Amount */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', padding: '16px', background: '#f8fafc', borderRadius: '10px' }}>
        <div>
          <p style={{ fontSize: '12px', color: '#64748b', marginBottom: '6px', fontWeight: '600' }}>TOTAL AMOUNT</p>
          <p style={{ fontSize: '28px', fontWeight: '900', color: '#0f172a' }}>₹{subscription.amount.toLocaleString('en-IN')}</p>
        </div>
        <div style={{ padding: '6px 12px', background: subscription.paymentStatus === 'PAID' ? '#dcfce7' : '#fef3c7', color: subscription.paymentStatus === 'PAID' ? '#166534' : '#92400e', borderRadius: '8px', fontSize: '11px', fontWeight: '700' }}>{subscription.paymentStatus}</div>
      </div>

      {/* Renew */}
      <button onClick={() => onRenew(subscription)} style={{
        width: '100%', padding: '14px',
        background: showBlinkingRenew ? 'linear-gradient(135deg, #f59e0b, #d97706)' : 'linear-gradient(135deg, #10b981, #059669)',
        color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '800', cursor: 'pointer',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
        boxShadow: showBlinkingRenew ? '0 4px 15px rgba(245,158,11,0.4)' : '0 4px 15px rgba(16,185,129,0.3)',
        animation: showBlinkingRenew ? 'pulse 2s infinite' : 'none'
      }}>
        <RefreshCw style={{ width: '18px', height: '18px' }} /> Renew Subscription
      </button>
    </div>
  )
}

// ========== PENDING SUBSCRIPTION CARD ==========
function PendingSubscriptionCard({ subscription, onPayNow, devices }: { subscription: UserSubscription; onPayNow: (sub: UserSubscription) => void; devices: DeviceDetail[] }) {
  const isPlanSIM = subscription.planCategory === 'SIM'
  return (
    <div style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: '2px solid #fbbf24', animation: 'pulse 2s infinite' }}>
      <div style={{ marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px', flexWrap: 'wrap' }}>
          <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a' }}>{subscription.entityName || subscription.planName || 'N/A'}</h3>
          {isPlanSIM
            ? <div style={{ padding: '4px 10px', background: 'linear-gradient(135deg, #fbbf24, #f59e0b)', color: 'white', borderRadius: '6px', fontSize: '10px', fontWeight: '800' }}>📶 SIM</div>
            : <div style={{ padding: '4px 10px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', borderRadius: '6px', fontSize: '10px', fontWeight: '800' }}>📊 DASHBOARD</div>}
          <div style={{ padding: '4px 10px', background: '#fef3c7', color: '#92400e', borderRadius: '6px', fontSize: '10px', fontWeight: '800' }}>PENDING</div>
        </div>
        <p style={{ fontSize: '12px', color: '#64748b', fontWeight: '600' }}>{subscription.subscriptionNumber}</p>
      </div>

      {/* Device Preview */}
      {devices.length > 0 && (
        <div style={{ marginBottom: '16px', padding: '10px', background: isPlanSIM ? '#fffbeb' : '#eef2ff', borderRadius: '8px', border: `1px solid ${isPlanSIM ? '#fde68a' : '#c7d2fe'}` }}>
          {devices.slice(0, 2).map((d, i) => (
            <div key={d.id || i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', borderTop: i > 0 ? '1px solid rgba(0,0,0,0.05)' : 'none' }}>
              <span style={{ fontSize: '12px', fontWeight: '600', color: '#374151' }}>{d.deviceName}</span>
              <span style={{ fontSize: '11px', fontFamily: 'monospace', color: isPlanSIM ? '#92400e' : '#4338ca', fontWeight: '700' }}>
                {isPlanSIM ? `SIM: ${d.simNumber || 'N/A'}` : `IMEI: ${d.imeiNumber || 'N/A'}`}
              </span>
            </div>
          ))}
          {devices.length > 2 && <p style={{ fontSize: '10px', color: '#94a3b8', textAlign: 'center', marginTop: '4px' }}>+{devices.length - 2} more</p>}
        </div>
      )}

      <div style={{ padding: '16px', background: '#fef3c7', borderRadius: '12px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
          <span style={{ fontSize: '14px', color: '#64748b' }}>Amount:</span>
          <span style={{ fontSize: '20px', fontWeight: '900', color: '#f59e0b' }}>₹{subscription.amount.toLocaleString('en-IN')}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748b' }}>
          <span>Duration:</span><span style={{ fontWeight: '700' }}>{subscription.duration} days</span>
        </div>
      </div>

      <button onClick={() => onPayNow(subscription)} style={{
        width: '100%', padding: '14px', background: 'linear-gradient(135deg, #f59e0b, #d97706)', color: 'white', border: 'none', borderRadius: '10px', fontSize: '15px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 15px rgba(245,158,11,0.4)'
      }}>
        <Zap style={{ width: '18px', height: '18px' }} /> Complete Your Payment
      </button>
    </div>
  )
}

// ========== PLAN CARD WITH DEVICE DETAILS ==========
function PlanCard({ plan, onSelect }: { plan: SubscriptionPlan; onSelect: () => void }) {
  const [showDevices, setShowDevices] = React.useState(false)
  const planColors: any = {
    ORGANIZATION: { bg: '#eff6ff', text: '#1e40af', gradient: 'linear-gradient(135deg, #3b82f6, #2563eb)' },
    VENDOR: { bg: '#fce7f3', text: '#be185d', gradient: 'linear-gradient(135deg, #ec4899, #db2777)' },
    DEVICE: { bg: '#fef3c7', text: '#92400e', gradient: 'linear-gradient(135deg, #f59e0b, #d97706)' }
  }
  const planIcons: any = { ORGANIZATION: <Building2 style={{ width: '24px', height: '24px' }} />, VENDOR: <Users style={{ width: '24px', height: '24px' }} />, DEVICE: <Cpu style={{ width: '24px', height: '24px' }} /> }
  const color = planColors[plan.planType] || planColors.DEVICE
  const isPlanSIM = plan.planCategory === 'SIM'
  const deviceList = plan.deviceDetails || []

  return (
    <div style={{ background: 'white', borderRadius: '20px', padding: '32px', boxShadow: '0 10px 40px rgba(0,0,0,0.08)', border: '2px solid #f1f5f9', position: 'relative', transition: 'all 0.3s' }}
      onMouseOver={(e) => { e.currentTarget.style.transform = 'translateY(-8px)'; e.currentTarget.style.boxShadow = '0 20px 60px rgba(0,0,0,0.15)' }}
      onMouseOut={(e) => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 10px 40px rgba(0,0,0,0.08)' }}>
      
      <div style={{ position: 'absolute', top: '-12px', left: '24px', padding: '6px 16px', background: isPlanSIM ? 'linear-gradient(135deg, #fbbf24, #f59e0b)' : 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', borderRadius: '20px', fontSize: '11px', fontWeight: '800', boxShadow: '0 4px 15px rgba(0,0,0,0.2)' }}>
        {isPlanSIM ? '📶 SIM PLAN' : '📊 DASHBOARD PLAN'}
      </div>

      <div style={{ marginTop: '20px' }}>
        <div style={{ width: '64px', height: '64px', background: color.bg, borderRadius: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: color.text, marginBottom: '20px' }}>{planIcons[plan.planType]}</div>
        <h3 style={{ fontSize: '24px', fontWeight: '900', color: '#0f172a', marginBottom: '8px' }}>{plan.entityName || plan.name}</h3>
        <p style={{ fontSize: '14px', color: '#64748b', lineHeight: 1.6, marginBottom: '16px' }}>{plan.description}</p>

        {/* Device list in plan card */}
        {deviceList.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <button onClick={(e) => { e.stopPropagation(); setShowDevices(!showDevices) }} style={{
              width: '100%', padding: '10px 14px', background: isPlanSIM ? '#fffbeb' : '#eef2ff',
              border: `1px solid ${isPlanSIM ? '#fde68a' : '#c7d2fe'}`,
              borderRadius: showDevices ? '8px 8px 0 0' : '8px',
              cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <span style={{ fontSize: '12px', fontWeight: '700', color: isPlanSIM ? '#92400e' : '#4338ca', display: 'flex', alignItems: 'center', gap: '6px' }}>
                {isPlanSIM ? <Wifi style={{ width: '14px', height: '14px' }} /> : <Cpu style={{ width: '14px', height: '14px' }} />}
                {deviceList.length} Device{deviceList.length > 1 ? 's' : ''}
              </span>
              <ChevronRight style={{ width: '14px', height: '14px', color: '#94a3b8', transform: showDevices ? 'rotate(90deg)' : 'none', transition: '0.2s' }} />
            </button>
            {showDevices && (
              <div style={{ border: `1px solid ${isPlanSIM ? '#fde68a' : '#c7d2fe'}`, borderTop: 'none', borderRadius: '0 0 8px 8px', maxHeight: '200px', overflowY: 'auto' }}>
                {deviceList.map((d, i) => (
                  <div key={d.id || i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 14px', background: i % 2 === 0 ? 'white' : '#fafafa', borderTop: i > 0 ? '1px solid #f1f5f9' : 'none', fontSize: '12px' }}>
                    <span style={{ fontWeight: '600', color: '#374151' }}>{d.deviceName}</span>
                    <span style={{ fontFamily: 'monospace', fontWeight: '700', color: isPlanSIM ? '#92400e' : '#4338ca' }}>
                      {isPlanSIM ? `SIM: ${d.simNumber || 'N/A'}` : `IMEI: ${d.imeiNumber || 'N/A'}`}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px' }}>
            <span style={{ fontSize: '40px', fontWeight: '900', color: '#0f172a' }}>₹{plan.price.toLocaleString('en-IN')}</span>
            <span style={{ fontSize: '16px', color: '#64748b', fontWeight: '600' }}>/ {plan.duration} days</span>
          </div>
        </div>

        <button onClick={onSelect} style={{
          width: '100%', padding: '16px', background: color.gradient, color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '800', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: `0 8px 25px ${color.text}40`
        }}>
          Purchase Plan <ChevronRight style={{ width: '20px', height: '20px' }} />
        </button>
      </div>
    </div>
  )
}

// ========== PURCHASE MODAL ==========
function PurchaseModal({ plan, currentUser, parentSubscriptionId, onClose, onSuccess, onPaymentComplete }: { plan: SubscriptionPlan; currentUser: AuthUser | null; parentSubscriptionId?: number | null; onClose: () => void; onSuccess: () => void; onPaymentComplete?: (response: any, subscriptionId: number) => Promise<void> }) {
  const [currentStep, setCurrentStep] = React.useState(1)
  const [loading, setLoading] = React.useState(false)
  const [purchaseSuccess, setPurchaseSuccess] = React.useState(false)
  const [formData, setFormData] = React.useState({ startDate: new Date().toISOString().split('T')[0], autoRenewal: true, billingName: '', billingEmail: '', billingPhone: '', agree: false })

  React.useEffect(() => {
    if (currentUser) setFormData(prev => ({ ...prev, billingName: currentUser.name || '', billingEmail: currentUser.email || '' }))
    else { const u = localStorage.getItem('user'); if (u) { const p = JSON.parse(u); setFormData(prev => ({ ...prev, billingName: p.name || '', billingEmail: p.email || '' })) } }
  }, [currentUser])

  const endDate = formData.startDate ? (() => { const d = new Date(formData.startDate); d.setDate(d.getDate() + plan.duration); return d.toISOString().split('T')[0] })() : ''
  const isPlanSIM = plan.planCategory === 'SIM'
  const deviceList = plan.deviceDetails || []

  const handleNext = () => {
    if (currentStep === 1) { if (!formData.startDate) { alert('Select start date'); return }; setCurrentStep(2) }
    else if (currentStep === 2) { if (!formData.billingName || !formData.billingEmail || !formData.billingPhone) { alert('Fill all billing details'); return }; setCurrentStep(3) }
    else if (currentStep === 3) { if (!formData.agree) { alert('Please agree to terms'); return }; handlePayment() }
  }

  const handlePayment = async () => {
    setLoading(true)
    try {
      const loaded = await new Promise(res => { if ((window as any).Razorpay) { res(true); return }; const s = document.createElement('script'); s.src = 'https://checkout.razorpay.com/v1/checkout.js'; s.onload = () => res(true); s.onerror = () => res(false); document.body.appendChild(s) })
      if (!loaded) { alert('Razorpay SDK failed'); setLoading(false); return }
      const orderRes = await fetch('http://localhost:3000/api/subscriptions/create-order', {
        method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ planId: plan.id, amount: plan.price, startDate: formData.startDate, autoRenewal: formData.autoRenewal, parentSubscriptionId })
      })
      const orderData = await orderRes.json()
      if (!orderData.success) throw new Error(orderData.error || 'Failed to create order')
      new (window as any).Razorpay({
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || 'rzp_test_YOUR_KEY',
        amount: plan.price * 100, currency: 'INR', name: 'Frinso IoT',
        description: `${plan.entityName || plan.name} Subscription`, order_id: orderData.orderId,
        handler: async (r: any) => {
          if (onPaymentComplete) await onPaymentComplete(r, orderData.subscriptionId)
          else {
            const vr = await fetch('http://localhost:3000/api/subscriptions/verify-payment', { method: 'POST', credentials: 'include', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ razorpay_order_id: r.razorpay_order_id, razorpay_payment_id: r.razorpay_payment_id, razorpay_signature: r.razorpay_signature, subscriptionId: orderData.subscriptionId }) })
            const vd = await vr.json()
            if (vd.success) { setPurchaseSuccess(true); setCurrentStep(4); onSuccess() } else throw new Error('Verification failed')
          }
        },
        prefill: { name: formData.billingName, email: formData.billingEmail, contact: formData.billingPhone },
        theme: { color: '#6366f1' }, modal: { ondismiss: () => setLoading(false) }
      }).open()
    } catch (e: any) { alert(e.message || 'Payment failed'); setLoading(false) }
  }

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px' }}>
      <div style={{ background: 'white', borderRadius: '24px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ padding: '28px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', borderRadius: '24px 24px 0 0', position: 'relative' }}>
          <h2 style={{ fontSize: '26px', fontWeight: '900', color: 'white', marginBottom: '8px' }}>{purchaseSuccess ? '✅ Purchase Complete!' : '🛒 Complete Your Purchase'}</h2>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.9)' }}>{purchaseSuccess ? 'Subscription active' : `Step ${currentStep} of 3`}</p>
          <button onClick={onClose} style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'white', fontSize: '20px' }}>×</button>
        </div>
        {!purchaseSuccess && (
          <div style={{ padding: '24px 28px', borderBottom: '2px solid #f1f5f9', background: '#f8fafc' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
              {[1,2,3].map(step => (
                <div key={step} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <div style={{ width: '36px', height: '36px', borderRadius: '50%', background: currentStep >= step ? 'linear-gradient(135deg, #6366f1, #4f46e5)' : '#e2e8f0', color: currentStep >= step ? 'white' : '#94a3b8', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: '800' }}>{currentStep > step ? '✓' : step}</div>
                  {step < 3 && <div style={{ flex: 1, height: '3px', background: currentStep > step ? '#6366f1' : '#e2e8f0', borderRadius: '2px' }} />}
                </div>
              ))}
            </div>
          </div>
        )}
        <div style={{ padding: '28px' }}>
          {currentStep === 1 && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>📋 Subscription Details</h3>
              <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '12px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}><span style={{ color: '#64748b' }}>Plan:</span><span style={{ fontWeight: '800' }}>{plan.entityName || plan.name}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}><span style={{ color: '#64748b' }}>Category:</span><span style={{ fontWeight: '800' }}>{isPlanSIM ? '📶 SIM' : '📊 Dashboard'}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}><span style={{ color: '#64748b' }}>Duration:</span><span style={{ fontWeight: '800' }}>{plan.duration} days</span></div>
                {deviceList.length > 0 && (
                  <div style={{ marginTop: '12px', paddingTop: '12px', borderTop: '2px solid #e2e8f0' }}>
                    <p style={{ fontSize: '12px', fontWeight: '700', color: '#64748b', marginBottom: '8px' }}>{isPlanSIM ? '📶 SIM Devices:' : '📊 Devices:'}</p>
                    {deviceList.map((d, i) => (
                      <div key={d.id || i} style={{ display: 'flex', justifyContent: 'space-between', padding: '6px 0', borderTop: i > 0 ? '1px solid #f1f5f9' : 'none', fontSize: '13px' }}>
                        <span style={{ fontWeight: '600', color: '#374151' }}>{d.deviceName}</span>
                        <span style={{ fontFamily: 'monospace', fontWeight: '700', color: isPlanSIM ? '#92400e' : '#4338ca' }}>{isPlanSIM ? (d.simNumber || 'N/A') : (d.imeiNumber || 'N/A')}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', marginTop: '12px', borderTop: '2px solid #e2e8f0' }}>
                  <span style={{ fontSize: '16px', fontWeight: '700' }}>Amount:</span>
                  <span style={{ fontSize: '24px', fontWeight: '900', color: '#6366f1' }}>₹{plan.price.toLocaleString('en-IN')}</span>
                </div>
              </div>
              <div style={{ marginBottom: '24px' }}><label style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', display: 'block' }}>📅 Start Date *</label><input type="date" value={formData.startDate} min={new Date().toISOString().split('T')[0]} onChange={(e) => setFormData({...formData, startDate: e.target.value})} style={{ width: '100%', padding: '14px', border: '2px solid #e2e8f0', borderRadius: '10px', outline: 'none' }} /></div>
              {endDate && <div><label style={{ fontSize: '14px', fontWeight: '700', color: '#10b981', marginBottom: '12px', display: 'block' }}>✓ End Date</label><input type="text" value={endDate} readOnly style={{ width: '100%', padding: '14px', border: '2px solid #10b981', borderRadius: '10px', background: '#ecfdf5', color: '#047857' }} /></div>}
            </div>
          )}
          {currentStep === 2 && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>💳 Billing Information</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div><label style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', display: 'block' }}>Full Name *</label><input type="text" value={formData.billingName} onChange={(e) => setFormData({...formData, billingName: e.target.value})} placeholder="Your name" style={{ width: '100%', padding: '14px', border: '2px solid #e2e8f0', borderRadius: '10px', outline: 'none' }} /></div>
                <div><label style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', display: 'block' }}>Email *</label><input type="email" value={formData.billingEmail} onChange={(e) => setFormData({...formData, billingEmail: e.target.value})} placeholder="email@example.com" style={{ width: '100%', padding: '14px', border: '2px solid #e2e8f0', borderRadius: '10px', outline: 'none' }} /></div>
                <div><label style={{ fontSize: '14px', fontWeight: '700', marginBottom: '12px', display: 'block' }}>Phone *</label><input type="tel" value={formData.billingPhone} onChange={(e) => setFormData({...formData, billingPhone: e.target.value})} placeholder="+91 1234567890" style={{ width: '100%', padding: '14px', border: '2px solid #e2e8f0', borderRadius: '10px', outline: 'none' }} /></div>
              </div>
            </div>
          )}
          {currentStep === 3 && (
            <div>
              <h3 style={{ fontSize: '20px', fontWeight: '800', marginBottom: '20px' }}>💰 Review & Payment</h3>
              <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '12px', marginBottom: '24px' }}>
                <h4 style={{ fontSize: '16px', fontWeight: '800', marginBottom: '16px' }}>📦 Order Summary</h4>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Plan:</span><span style={{ fontWeight: '700' }}>{plan.entityName || plan.name}</span></div>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Duration:</span><span style={{ fontWeight: '700' }}>{plan.duration} days</span></div>
                {deviceList.length > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}><span style={{ color: '#64748b' }}>Devices:</span><span style={{ fontWeight: '700' }}>{deviceList.length}</span></div>}
                <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '16px', marginTop: '16px', borderTop: '2px solid #e2e8f0' }}><span style={{ fontSize: '18px', fontWeight: '800' }}>Total:</span><span style={{ fontSize: '28px', fontWeight: '900', color: '#6366f1' }}>₹{plan.price.toLocaleString('en-IN')}</span></div>
              </div>
              <label style={{ display: 'flex', alignItems: 'start', gap: '12px', padding: '16px', background: '#f8fafc', borderRadius: '10px', cursor: 'pointer' }}><input type="checkbox" checked={formData.agree} onChange={(e) => setFormData({...formData, agree: e.target.checked})} style={{ width: '18px', height: '18px', marginTop: '2px' }} /><span style={{ fontSize: '13px', color: '#64748b' }}>I agree to Terms and Conditions.</span></label>
            </div>
          )}
          {currentStep === 4 && purchaseSuccess && (
            <div style={{ textAlign: 'center', padding: '20px' }}>
              <div style={{ width: '80px', height: '80px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', fontSize: '40px', color: 'white' }}>✓</div>
              <h3 style={{ fontSize: '24px', fontWeight: '900', marginBottom: '12px' }}>Payment Successful!</h3>
              <p style={{ fontSize: '16px', color: '#64748b', marginBottom: '24px' }}>Your subscription is now active</p>
              <button onClick={() => { setPurchaseSuccess(false); onClose() }} style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '800', cursor: 'pointer' }}>View My Subscriptions</button>
            </div>
          )}
          {currentStep < 4 && (
            <div style={{ display: 'flex', gap: '12px', marginTop: '32px' }}>
              {currentStep > 1 && <button onClick={() => setCurrentStep(currentStep-1)} disabled={loading} style={{ flex: 1, padding: '14px', background: '#f1f5f9', color: '#64748b', border: 'none', borderRadius: '10px', fontWeight: '700', cursor: loading ? 'not-allowed' : 'pointer' }}>← Back</button>}
              <button onClick={handleNext} disabled={loading || (currentStep === 3 && !formData.agree)} style={{ flex: 2, padding: '14px', background: loading ? '#9ca3af' : currentStep === 3 ? 'linear-gradient(135deg, #10b981, #059669)' : 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '10px', fontWeight: '800', cursor: (loading || (currentStep === 3 && !formData.agree)) ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                {loading ? 'Processing...' : currentStep === 3 ? `Pay ₹${plan.price.toLocaleString('en-IN')}` : 'Continue →'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

// ========== TOTAL SPENT BREAKDOWN MODAL ==========
function TotalSpentBreakdownModal({ subscriptions, onClose }: { subscriptions: UserSubscription[]; onClose: () => void }) {
  const pD = (s: string) => s.includes('/') ? new Date(s.split('/').reverse().join('-')) : new Date(s)
  const breakdown = subscriptions.reduce((acc, sub) => {
    const k = pD(sub.startDate).toLocaleString('en-US', { month: 'short', year: 'numeric' })
    if (!acc[k]) acc[k] = { dashboard: 0, sim: 0, total: 0 }
    if (sub.planCategory === 'DASHBOARD') acc[k].dashboard += sub.dashboardPrice || sub.amount
    else if (sub.planCategory === 'SIM') acc[k].sim += sub.simPrice || sub.amount
    acc[k].total += sub.amount
    return acc
  }, {} as Record<string, { dashboard: number; sim: number; total: number }>)
  const total = subscriptions.reduce((s, sub) => s + sub.amount, 0)

  return (
    <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 10000, padding: '20px' }}>
      <div style={{ background: 'white', borderRadius: '24px', width: '100%', maxWidth: '600px', maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 60px rgba(0,0,0,0.3)' }}>
        <div style={{ padding: '28px', background: 'linear-gradient(135deg, #10b981, #059669)', borderRadius: '24px 24px 0 0', position: 'relative' }}>
          <h2 style={{ fontSize: '26px', fontWeight: '900', color: 'white', marginBottom: '8px' }}>💰 Total Spent Breakdown</h2>
          <p style={{ fontSize: '14px', color: 'rgba(255,255,255,0.9)' }}>Monthly spending analysis</p>
          <button onClick={onClose} style={{ position: 'absolute', top: '20px', right: '20px', background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: '50%', width: '36px', height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'white', fontSize: '20px' }}>×</button>
        </div>
        <div style={{ padding: '28px' }}>
          <div style={{ padding: '20px', background: '#f8fafc', borderRadius: '12px', marginBottom: '24px', textAlign: 'center' }}>
            <p style={{ fontSize: '14px', color: '#64748b', marginBottom: '8px' }}>TOTAL AMOUNT SPENT</p>
            <p style={{ fontSize: '48px', fontWeight: '900', color: '#10b981' }}>₹{total.toLocaleString('en-IN')}</p>
          </div>
          <h3 style={{ fontSize: '18px', fontWeight: '800', color: '#0f172a', marginBottom: '16px' }}>Monthly Breakdown</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {Object.entries(breakdown).reverse().map(([month, data]) => (
              <div key={month} style={{ padding: '16px', background: 'white', borderRadius: '12px', border: '2px solid #e2e8f0' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                  <span style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a' }}>{month}</span>
                  <span style={{ fontSize: '20px', fontWeight: '900', color: '#10b981' }}>₹{data.total.toLocaleString('en-IN')}</span>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {data.dashboard > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '12px', height: '12px', background: '#6366f1', borderRadius: '3px' }} /><span style={{ color: '#64748b' }}>Dashboard</span></div>
                      <span style={{ fontWeight: '700', color: '#0f172a' }}>₹{data.dashboard.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                  {data.sim > 0 && (
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '14px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '12px', height: '12px', background: '#fbbf24', borderRadius: '3px' }} /><span style={{ color: '#64748b' }}>SIM</span></div>
                      <span style={{ fontWeight: '700', color: '#0f172a' }}>₹{data.sim.toLocaleString('en-IN')}</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// ========== HELPER COMPONENTS ==========
function AlertCard({ type, title, message, action, onAction }: any) {
  const config: any = {
    warning: { bg: '#fef3c7', border: '#f59e0b', icon: <AlertCircle style={{ color: '#f59e0b' }} /> },
    error: { bg: '#fee2e2', border: '#ef4444', icon: <AlertCircle style={{ color: '#ef4444' }} /> }
  }
  const { bg, border, icon } = config[type] || config.warning
  return (
    <div style={{ background: bg, border: `2px solid ${border}`, borderRadius: '12px', padding: '16px 20px', display: 'flex', alignItems: 'center', gap: '16px' }}>
      <div style={{ flexShrink: 0 }}>{icon}</div>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: '15px', fontWeight: '700', color: '#0f172a', marginBottom: '4px' }}>{title}</p>
        <p style={{ fontSize: '13px', color: '#64748b' }}>{message}</p>
      </div>
      {onAction && <button onClick={onAction} style={{ padding: '8px 16px', background: border, color: 'white', border: 'none', borderRadius: '8px', fontSize: '13px', fontWeight: '700', cursor: 'pointer', whiteSpace: 'nowrap' }}>{action}</button>}
    </div>
  )
}

function CostCard({ title, amount, change, icon, gradient, alert, dashboardAmount, simAmount, onClick, clickable }: any) {
  const [showTooltip, setShowTooltip] = React.useState(false)
  return (
    <div onClick={clickable ? onClick : undefined}
      style={{ background: 'white', borderRadius: '16px', padding: '24px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', border: alert ? '2px solid #fbbf24' : '2px solid transparent', animation: alert ? 'pulse 2s infinite' : 'none', position: 'relative', cursor: clickable ? 'pointer' : 'default', transition: 'all 0.3s' }}
      onMouseEnter={() => setShowTooltip(true)} onMouseLeave={() => setShowTooltip(false)}
      onMouseOver={(e) => { if (clickable) e.currentTarget.style.transform = 'translateY(-4px)' }}
      onMouseOut={(e) => { if (clickable) e.currentTarget.style.transform = 'translateY(0)' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
        <span style={{ fontSize: '14px', color: '#64748b', fontWeight: '600' }}>{title}</span>
        <div style={{ width: '40px', height: '40px', background: gradient, borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>{icon}</div>
      </div>
      <div style={{ marginBottom: '8px' }}><span style={{ fontSize: '32px', fontWeight: '900', color: '#0f172a' }}>₹{amount.toFixed(2)}</span></div>
      {change !== undefined && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <div style={{ padding: '4px 8px', background: change >= 0 ? '#dcfce7' : '#fee2e2', color: change >= 0 ? '#166534' : '#991b1b', borderRadius: '6px', fontSize: '12px', fontWeight: '700', display: 'flex', alignItems: 'center', gap: '4px' }}>
            <span>{change >= 0 ? '▲' : '▼'}</span><span>{Math.abs(change)}%</span>
          </div>
          <span style={{ fontSize: '12px', color: '#94a3b8' }}>vs last month</span>
        </div>
      )}
      {showTooltip && (dashboardAmount > 0 || simAmount > 0) && (
        <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', marginTop: '8px', background: 'white', padding: '16px', borderRadius: '12px', boxShadow: '0 8px 30px rgba(0,0,0,0.15)', border: '2px solid #e2e8f0', minWidth: '200px', zIndex: 100 }}>
          <div style={{ fontSize: '12px', fontWeight: '700', color: '#0f172a', marginBottom: '12px' }}>Cost Breakdown</div>
          {dashboardAmount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '12px', height: '12px', background: '#6366f1', borderRadius: '3px' }} /><span style={{ fontSize: '13px', color: '#64748b' }}>Dashboard</span></div><span style={{ fontSize: '14px', fontWeight: '800' }}>₹{dashboardAmount.toLocaleString('en-IN')}</span></div>}
          {simAmount > 0 && <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}><div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}><div style={{ width: '12px', height: '12px', background: '#fbbf24', borderRadius: '3px' }} /><span style={{ fontSize: '13px', color: '#64748b' }}>SIM</span></div><span style={{ fontSize: '14px', fontWeight: '800' }}>₹{simAmount.toLocaleString('en-IN')}</span></div>}
          <div style={{ paddingTop: '8px', marginTop: '8px', borderTop: '2px solid #f1f5f9', display: 'flex', justifyContent: 'space-between' }}><span style={{ fontSize: '13px', fontWeight: '700', color: '#64748b' }}>Total</span><span style={{ fontSize: '16px', fontWeight: '900', color: '#6366f1' }}>₹{amount.toLocaleString('en-IN')}</span></div>
        </div>
      )}
    </div>
  )
}

function TabButton({ active, onClick, label, icon }: any) {
  return (
    <button onClick={onClick} style={{ padding: '14px 24px', background: active ? 'white' : 'transparent', color: active ? '#6366f1' : '#64748b', border: 'none', borderBottom: active ? '3px solid #6366f1' : '3px solid transparent', fontSize: '15px', fontWeight: '700', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', transition: 'all 0.2s' }}>
      {icon} {label}
    </button>
  )
}

function QuickStatCard({ icon, label, value, color }: any) {
  return (
    <div style={{ background: 'white', borderRadius: '14px', padding: '20px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)', display: 'flex', alignItems: 'center', gap: '16px' }}>
      <div style={{ width: '48px', height: '48px', background: `${color}15`, borderRadius: '12px', display: 'flex', alignItems: 'center', justifyContent: 'center', color }}>{icon}</div>
      <div>
        <p style={{ fontSize: '28px', fontWeight: '800', color: '#0f172a', lineHeight: 1 }}>{value}</p>
        <p style={{ fontSize: '13px', color: '#64748b', fontWeight: '600', marginTop: '4px' }}>{label}</p>
      </div>
    </div>
  )
}

function EmptyState({ icon, title, message, action, onAction }: any) {
  return (
    <div style={{ background: 'white', borderRadius: '20px', padding: '60px 40px', textAlign: 'center', boxShadow: '0 10px 40px rgba(0,0,0,0.08)' }}>
      <div style={{ width: '80px', height: '80px', background: 'linear-gradient(135deg, #f1f5f9, #e2e8f0)', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', color: '#94a3b8' }}>{icon}</div>
      <h3 style={{ fontSize: '24px', fontWeight: '800', color: '#0f172a', marginBottom: '12px' }}>{title}</h3>
      <p style={{ fontSize: '16px', color: '#64748b', marginBottom: '32px' }}>{message}</p>
      {action && onAction && <button onClick={onAction} style={{ padding: '14px 32px', background: 'linear-gradient(135deg, #6366f1, #4f46e5)', color: 'white', border: 'none', borderRadius: '12px', fontSize: '16px', fontWeight: '700', cursor: 'pointer', boxShadow: '0 8px 25px rgba(99,102,241,0.4)' }}>{action}</button>}
    </div>
  )
}