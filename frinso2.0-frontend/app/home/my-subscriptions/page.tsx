'use client'

import { useState, useEffect } from 'react'
import { 
  Package, Clock, CheckCircle, XCircle, AlertTriangle, Calendar, 
  RefreshCw, Download, CreditCard, ArrowUpRight, History, FileText, 
  Shield, Zap, Crown, Timer, Bell, Eye, Star, Check, X, Gift,
  ChevronRight, TrendingUp, IndianRupee, Sparkles, Users, Building2, Cpu,
  Tag, Percent, User, Filter
} from 'lucide-react'

interface SubscriptionPlan {
  id: number
  name: string
  description: string
  planType: 'ORGANIZATION' | 'VENDOR' | 'DEVICE'
  duration: number
  entityId: number
  entityName: string
  deviceSelection: string
  totalDevices: number
  pricePerDevice: number
  dashboardPrice: number
  simPrice: number
  totalPrice: number
  offers: Array<{
    id: string
    name: string
    discountType: 'PERCENTAGE' | 'FIXED'
    discountValue: number
  }>
  isActive: boolean
}

interface Subscription {
  id: number
  subscriptionNumber: string
  subscriptionType: string
  organizationId?: number
  vendorId?: number
  deviceId?: number
  planId: number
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
  daysRemaining: number
  isExpiringSoon: boolean
  isOverdue: boolean
  offers?: any[]
}

interface PaymentHistory {
  id: number
  date: string
  amount: number
  method: string
  status: string
  invoiceId: string
}

interface AppUser {
  id: number
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'SUB_ADMIN' | 'ORGANIZATION' | 'VENDOR' | 'END_USER' | string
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

// Duration options for pricing
const DURATION_OPTIONS = [
  { value: 30, label: '1 Month', multiplier: 1 },
  { value: 90, label: '3 Months', multiplier: 2.8 },
  { value: 180, label: '6 Months', multiplier: 5.5},
  { value: 365, label: '1 Year', multiplier: 10 },
  
  { value: 1095, label: '3 Years', multiplier: 25, discount: 25 },
  { value: 1825, label: '5 Years', multiplier: 38, discount: 37 }
]

export default function UserSubscriptionPage() {
  const [activeTab, setActiveTab] = useState<'subscription' | 'plans'>('subscription')
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([])
  const [plans, setPlans] = useState<SubscriptionPlan[]>([])
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistory[]>([])
  const [loading, setLoading] = useState(true)
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null)
  const [showCheckout, setShowCheckout] = useState(false)
  const [showRenewModal, setShowRenewModal] = useState(false)
  const [selectedSubscription, setSelectedSubscription] = useState<Subscription | null>(null)

  // ========== AUTH STATE ==========
  const [currentUser, setCurrentUser] = useState<AppUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)

  const [toast, setToast] = useState({ show: false, message: '', type: 'success' as 'success' | 'error' })
useEffect(() => {
  const script = document.createElement('script')
  script.src = 'https://checkout.razorpay.com/v1/checkout.js'
  script.async = true
  document.body.appendChild(script)

  return () => {
    document.body.removeChild(script)
  }
}, [])

  // Fetch current user on mount
  useEffect(() => {
    fetchCurrentUser()
  }, [])

  // Fetch data once user is loaded
  useEffect(() => {
    if (currentUser) {
      fetchData()
    }
  }, [currentUser])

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

  // Get user subscription info based on role
  const getUserSubscriptionInfo = (): { subscriptionType: 'ORGANIZATION' | 'VENDOR' | 'DEVICE' | 'ALL'; entityId: number | null; entityName: string; isSuperAdmin: boolean } => {
    if (!currentUser) {
      return { subscriptionType: 'ALL', entityId: null, entityName: '', isSuperAdmin: false }
    }

    // Role-based subscription type mapping
    switch (currentUser.role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        // Super Admin sees ALL
        return {
          subscriptionType: 'ALL',
          entityId: null,
          entityName: 'All Entities (Admin View)',
          isSuperAdmin: true
        }
      
      case 'SUB_ADMIN':
        // Sub Admin sees all within their scope
        return {
          subscriptionType: 'ALL',
          entityId: null,
          entityName: 'All Entities',
          isSuperAdmin: true
        }
      
      case 'ORGANIZATION':
        // Organization role sees only ORGANIZATION subscriptions
        return {
          subscriptionType: 'ORGANIZATION',
          entityId: currentUser.organizationId || currentUser.organization?.id || null,
          entityName: currentUser.organization?.name || 'My Organization',
          isSuperAdmin: false
        }
      
      case 'VENDOR':
        // Vendor role sees only VENDOR subscriptions
        return {
          subscriptionType: 'VENDOR',
          entityId: currentUser.vendorId || currentUser.vendor?.id || null,
          entityName: currentUser.vendor?.name || 'My Vendor',
          isSuperAdmin: false
        }
      
      case 'END_USER':
        // End User sees only DEVICE subscriptions (their assigned devices)
        return {
          subscriptionType: 'DEVICE',
          entityId: currentUser.id, // User ID for filtering their devices
          entityName: currentUser.name || 'My Devices',
          isSuperAdmin: false
        }
      
      default:
        // Default - show based on organization/vendor association
        if (currentUser.organizationId) {
          return {
            subscriptionType: 'ORGANIZATION',
            entityId: currentUser.organizationId,
            entityName: currentUser.organization?.name || '',
            isSuperAdmin: false
          }
        } else if (currentUser.vendorId) {
          return {
            subscriptionType: 'VENDOR',
            entityId: currentUser.vendorId,
            entityName: currentUser.vendor?.name || '',
            isSuperAdmin: false
          }
        }
        return {
          subscriptionType: 'DEVICE',
          entityId: currentUser.id,
          entityName: currentUser.name,
          isSuperAdmin: false
        }
    }
  }

  const fetchData = async () => {
    setLoading(true)
    await Promise.all([
      fetchSubscriptions(),
      fetchPlans(),
      fetchPaymentHistory()
    ])
    setLoading(false)
  }

  const fetchSubscriptions = async () => {
    const userInfo = getUserSubscriptionInfo()
    if (!userInfo) {
      setSubscriptions([])
      return
    }

    try {
      const res = await fetch('http://localhost:3000/api/subscriptions')
      const data = await res.json()
      
      let userSubs = data.subscriptions || []
      
      // If NOT super admin, filter by user's entity
      if (!userInfo.isSuperAdmin) {
        userSubs = userSubs.filter((sub: any) => {
          const matchesType = sub.subscriptionType === userInfo.subscriptionType
          
          let matchesEntity = false
          if (userInfo.subscriptionType === 'ORGANIZATION') {
            matchesEntity = sub.organizationId === userInfo.entityId
          } else if (userInfo.subscriptionType === 'VENDOR') {
            matchesEntity = sub.vendorId === userInfo.entityId
          } else if (userInfo.subscriptionType === 'DEVICE') {
            matchesEntity = sub.deviceId === userInfo.entityId
          }
          
          return matchesType && matchesEntity
        })
      }
      
      // Map subscriptions with calculated fields
      userSubs = userSubs.map((sub: any) => {
        let endDate: Date
        if (sub.endDate) {
          if (typeof sub.endDate === 'string' && sub.endDate.includes('/')) {
            const parts = sub.endDate.split('/')
            endDate = new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]))
          } else {
            endDate = new Date(sub.endDate)
          }
        } else {
          endDate = new Date()
        }
        
        const today = new Date()
        const diffTime = endDate.getTime() - today.getTime()
        const daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
        
        let offers = []
        if (sub.offers) {
          try {
            offers = typeof sub.offers === 'string' ? JSON.parse(sub.offers) : sub.offers
          } catch (e) {
            offers = []
          }
        }
        
        return {
          ...sub,
          planName: sub.planName || sub.plan?.name || 'Custom Plan',
          daysRemaining,
          isExpiringSoon: daysRemaining > 0 && daysRemaining <= 30,
          isOverdue: daysRemaining < 0,
          offers
        }
      })
      
      setSubscriptions(userSubs)
    } catch (error) {
      console.error('Failed to fetch subscriptions:', error)
      setSubscriptions([])
    }
  }

  const fetchPlans = async () => {
    const userInfo = getUserSubscriptionInfo()
    if (!userInfo) {
      setPlans([])
      return
    }

    try {
      const res = await fetch('http://localhost:3000/api/subscription-plans')
      const data = await res.json()
      
      if (data.success && data.plans) {
        let filteredPlans = data.plans
        
        // If NOT super admin, filter by user's entity and type
        if (!userInfo.isSuperAdmin) {
          filteredPlans = filteredPlans.filter((plan: SubscriptionPlan) => {
            const matchesType = plan.planType === userInfo.subscriptionType
            const isActive = plan.isActive
            
            // For END_USER (DEVICE type), match by entityId which stores the userId
            if (userInfo.subscriptionType === 'DEVICE') {
              const matchesUser = plan.entityId === userInfo.entityId
              return matchesType && matchesUser && isActive
            }
            
            // For ORGANIZATION and VENDOR
            const matchesEntity = plan.entityId === userInfo.entityId
            return matchesType && matchesEntity && isActive
          })
        } else {
          // Super admin sees all active plans
          filteredPlans = filteredPlans.filter((plan: SubscriptionPlan) => plan.isActive)
        }
        
        // Parse offers
        filteredPlans = filteredPlans.map((plan: SubscriptionPlan) => ({
          ...plan,
          offers: typeof plan.offers === 'string' ? JSON.parse(plan.offers || '[]') : (plan.offers || [])
        }))
        
        setPlans(filteredPlans)
      } else {
        setPlans([])
      }
    } catch (error) {
      console.error('Failed to fetch plans:', error)
      setPlans([])
    }
  }

  const fetchPaymentHistory = async () => {
    setPaymentHistory([])
  }

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ show: true, message, type })
    setTimeout(() => setToast({ show: false, message: '', type: 'success' }), 4000)
  }

  const activeSubscription = subscriptions.find(s => s.status === 'ACTIVE')
  const userInfo = getUserSubscriptionInfo()

  const handleSelectPlan = (plan: SubscriptionPlan, selectedDuration: number) => {
    // Calculate price for selected duration
    const basePlan = { ...plan }
    const durationOption = DURATION_OPTIONS.find(d => d.value === selectedDuration) || DURATION_OPTIONS[0]
    
    // Calculate new price based on duration
    const baseMonthlyPrice = plan.totalPrice // This is the base price (for plan's original duration)
    const baseDurationMonths = plan.duration / 30
    const pricePerMonth = baseMonthlyPrice / baseDurationMonths
    
    const newDurationMonths = selectedDuration / 30
    let newTotalPrice = pricePerMonth * newDurationMonths
    
    // Apply duration discount if any
    if (durationOption.discount) {
      newTotalPrice = newTotalPrice * (1 - durationOption.discount / 100)
    }
    
    // Apply offers on top
    if (plan.offers && plan.offers.length > 0) {
      plan.offers.forEach(offer => {
        if (offer.discountType === 'PERCENTAGE') {
          newTotalPrice = newTotalPrice * (1 - offer.discountValue / 100)
        } else {
          newTotalPrice = newTotalPrice - offer.discountValue
        }
      })
    }
    
    const modifiedPlan = {
      ...basePlan,
      duration: selectedDuration,
      totalPrice: Math.round(newTotalPrice),
      originalPrice: Math.round(pricePerMonth * newDurationMonths),
      durationDiscount: durationOption.discount || 0
    }
    
    setSelectedPlan(modifiedPlan as any)
    setShowCheckout(true)
  }

  const handleRenew = (sub: Subscription) => {
    setSelectedSubscription(sub)
    setShowRenewModal(true)
  }

  const getDurationLabel = (days: number) => {
    const option = DURATION_OPTIONS.find(d => d.value === days)
    if (option) return option.label
    if (days === 30) return '1 Month'
    if (days === 90) return '3 Months'
    if (days === 180) return '6 Months'
    if (days === 365) return '1 Year'
    if (days === 730) return '2 Years'
    return `${days} Days`
  }

  const getRoleIcon = () => {
    if (!userInfo) return <User style={{ width: '20px', height: '20px' }} />
    switch (userInfo.subscriptionType) {
      case 'ORGANIZATION': return <Building2 style={{ width: '20px', height: '20px' }} />
      case 'VENDOR': return <Users style={{ width: '20px', height: '20px' }} />
      case 'DEVICE': return <Cpu style={{ width: '20px', height: '20px' }} />
      case 'ALL': return <Crown style={{ width: '20px', height: '20px' }} />
      default: return <User style={{ width: '20px', height: '20px' }} />
    }
  }

  // Loading state
  if (authLoading) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{
            width: '50px', height: '50px',
            border: '4px solid #f1f5f9', borderTop: '4px solid #6366f1',
            borderRadius: '50%', margin: '0 auto 20px',
            animation: 'spin 1s linear infinite'
          }} />
          <p style={{ color: '#6b7280', fontWeight: '500' }}>Loading...</p>
        </div>
        <style jsx>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
      </div>
    )
  }

  // Not logged in
  if (!currentUser) {
    return (
      <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center', padding: '40px', background: 'white', borderRadius: '20px', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}>
          <AlertTriangle style={{ width: '64px', height: '64px', color: '#f59e0b', margin: '0 auto 20px' }} />
          <h2 style={{ fontSize: '24px', fontWeight: '800', color: '#1f2937', marginBottom: '12px' }}>Not Logged In</h2>
          <p style={{ color: '#6b7280', marginBottom: '24px' }}>Please login to view your subscriptions</p>
        </div>
      </div>
    )
  }

  // Get role-based badge color
  const getRoleBadgeStyle = () => {
    switch (currentUser.role) {
      case 'SUPER_ADMIN':
      case 'ADMIN':
        return { background: '#fef3c7', color: '#92400e', border: '2px solid #f59e0b' }
      case 'SUB_ADMIN':
        return { background: '#fed7aa', color: '#9a3412', border: '2px solid #f97316' }
      case 'ORGANIZATION':
        return { background: '#dbeafe', color: '#1e40af', border: '2px solid #3b82f6' }
      case 'VENDOR':
        return { background: '#f3e8ff', color: '#6b21a8', border: '2px solid #a855f7' }
      case 'END_USER':
        return { background: '#dcfce7', color: '#166534', border: '2px solid #22c55e' }
      default:
        return { background: '#f3f4f6', color: '#374151', border: '2px solid #9ca3af' }
    }
  }

  const roleBadgeStyle = getRoleBadgeStyle()

  return (
    <div style={{ minHeight: '100vh', background: 'linear-gradient(135deg, #f5f7fa 0%, #e4e8ec 100%)', padding: '24px' }}>
      {toast.show && (
        <div style={{
          position: 'fixed', top: '24px', right: '24px',
          background: toast.type === 'success' 
            ? 'linear-gradient(135deg, #10b981, #059669)'
            : 'linear-gradient(135deg, #ef4444, #dc2626)',
          color: 'white', padding: '16px 28px', borderRadius: '12px',
          boxShadow: '0 20px 50px rgba(0,0,0,0.3)', zIndex: 10000,
          fontWeight: '600', animation: 'slideIn 0.4s ease'
        }}>
          {toast.message}
        </div>
      )}

      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{ marginBottom: '24px' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h1 style={{ fontSize: '32px', fontWeight: '800', color: '#1f2937', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                <CreditCard style={{ width: '36px', height: '36px', color: '#6366f1' }} />
                Subscription Center
              </h1>
              <p style={{ color: '#6b7280', fontSize: '15px' }}>
                Manage your subscription and explore available plans
              </p>
            </div>
            
            {/* User Info Badge */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '12px',
              padding: '12px 20px',
              background: roleBadgeStyle.background,
              borderRadius: '12px',
              border: roleBadgeStyle.border,
              boxShadow: '0 2px 10px rgba(0,0,0,0.05)'
            }}>
              <div style={{
                width: '40px', height: '40px',
                background: 'linear-gradient(135deg, #6366f1, #8b5cf6)',
                borderRadius: '10px',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: 'white'
              }}>
                {userInfo?.isSuperAdmin ? <Crown style={{ width: '20px', height: '20px' }} /> : getRoleIcon()}
              </div>
              <div>
                <p style={{ fontSize: '15px', color: roleBadgeStyle.color, fontWeight: '700' }}>{currentUser.name}</p>
                <p style={{ fontSize: '12px', color: roleBadgeStyle.color, opacity: 0.8 }}>{currentUser.email}</p>
                <div style={{ display: 'flex', gap: '8px', marginTop: '4px' }}>
                  <span style={{
                    padding: '2px 8px',
                    background: 'white',
                    color: roleBadgeStyle.color,
                    borderRadius: '4px',
                    fontSize: '10px',
                    fontWeight: '700'
                  }}>
                    {currentUser.role}
                  </span>
                  {userInfo?.entityName && !userInfo.isSuperAdmin && (
                    <span style={{
                      padding: '2px 8px',
                      background: 'white',
                      color: '#059669',
                      borderRadius: '4px',
                      fontSize: '10px',
                      fontWeight: '700'
                    }}>
                      {userInfo.entityName}
                    </span>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
        {/* Expiry Warning */}
        {activeSubscription?.isExpiringSoon && (
          <div style={{
            background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)',
            border: '2px solid #f59e0b',
            borderRadius: '16px',
            padding: '20px 24px',
            marginBottom: '24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '16px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
              <div style={{
                width: '48px', height: '48px',
                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                borderRadius: '12px',
                display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <AlertTriangle style={{ width: '24px', height: '24px', color: 'white' }} />
              </div>
              <div>
                <p style={{ fontSize: '16px', fontWeight: '700', color: '#92400e', marginBottom: '4px' }}>
                  ⚠️ Your subscription expires in {activeSubscription.daysRemaining} days!
                </p>
                <p style={{ fontSize: '14px', color: '#a16207' }}>
                  Renew now to avoid service interruption
                </p>
              </div>
            </div>
            <button
              onClick={() => handleRenew(activeSubscription)}
              style={{
                padding: '12px 24px',
                background: 'linear-gradient(135deg, #f59e0b, #d97706)',
                color: 'white', border: 'none', borderRadius: '10px',
                fontSize: '14px', fontWeight: '700', cursor: 'pointer'
              }}
            >
              Renew Now →
            </button>
          </div>
        )}

        {/* Main Tabs */}
        <div style={{
          background: 'white',
          borderRadius: '20px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.08)',
          overflow: 'hidden'
        }}>
          <div style={{
            display: 'flex',
            borderBottom: '2px solid #f1f5f9',
            background: 'linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)'
          }}>
            <button
              onClick={() => setActiveTab('subscription')}
              style={{
                flex: 1,
                padding: '20px 24px',
                background: activeTab === 'subscription' ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'subscription' ? '3px solid #6366f1' : '3px solid transparent',
                fontSize: '16px',
                fontWeight: '700',
                color: activeTab === 'subscription' ? '#6366f1' : '#6b7280',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <Package style={{ width: '20px', height: '20px' }} />
              My Subscription
            </button>
            <button
              onClick={() => setActiveTab('plans')}
              style={{
                flex: 1,
                padding: '20px 24px',
                background: activeTab === 'plans' ? 'white' : 'transparent',
                border: 'none',
                borderBottom: activeTab === 'plans' ? '3px solid #6366f1' : '3px solid transparent',
                fontSize: '16px',
                fontWeight: '700',
                color: activeTab === 'plans' ? '#6366f1' : '#6b7280',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '10px'
              }}
            >
              <Crown style={{ width: '20px', height: '20px' }} />
              Browse Plans
              {plans.length > 0 && (
                <span style={{
                  padding: '2px 8px',
                  background: '#e0e7ff',
                  color: '#4338ca',
                  borderRadius: '10px',
                  fontSize: '12px',
                  fontWeight: '800'
                }}>
                  {plans.length}
                </span>
              )}
            </button>
          </div>

          <div style={{ padding: '24px' }}>
            {loading ? (
              <div style={{ padding: '80px 20px', textAlign: 'center' }}>
                <div style={{
                  width: '50px', height: '50px',
                  border: '4px solid #f1f5f9', borderTop: '4px solid #6366f1',
                  borderRadius: '50%', margin: '0 auto 20px',
                  animation: 'spin 1s linear infinite'
                }} />
                <p style={{ color: '#6b7280', fontWeight: '500' }}>Loading...</p>
              </div>
            ) : activeTab === 'subscription' ? (
              <MySubscriptionTab
                subscription={activeSubscription}
                onRenew={handleRenew}
                onUpgrade={() => setActiveTab('plans')}
                getDurationLabel={getDurationLabel}
              />
            ) : (
              <PlansTab
                plans={plans}
                currentSubscription={activeSubscription}
                onSelectPlan={handleSelectPlan}
                getDurationLabel={getDurationLabel}
                userInfo={userInfo}
              />
            )}
          </div>
        </div>
      </div>

      {/* Checkout Modal */}
      {showCheckout && selectedPlan && currentUser && userInfo && (
        <CheckoutModal
          plan={selectedPlan}
          user={currentUser}
          userInfo={userInfo}
          getDurationLabel={getDurationLabel}
          onClose={() => { setShowCheckout(false); setSelectedPlan(null) }}
          onSuccess={() => {
            showToast('🎉 Subscription activated successfully!', 'success')
            setShowCheckout(false)
            setSelectedPlan(null)
            fetchData()
          }}
        />
      )}

      {/* Renew Modal */}
      {showRenewModal && selectedSubscription && (
        <RenewModal
          subscription={selectedSubscription}
          getDurationLabel={getDurationLabel}
          onClose={() => { setShowRenewModal(false); setSelectedSubscription(null) }}
          onSuccess={() => {
            showToast('🎉 Subscription renewed successfully!', 'success')
            setShowRenewModal(false)
            setSelectedSubscription(null)
            fetchData()
          }}
        />
      )}

      <style jsx>{`
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes slideIn { from { transform: translateX(100%); opacity: 0; } to { transform: translateX(0); opacity: 1; } }
      `}</style>
    </div>
  )
}

// ============ MY SUBSCRIPTION TAB ============
function MySubscriptionTab({
  subscription,
  onRenew,
  onUpgrade,
  getDurationLabel
}: {
  subscription: Subscription | undefined
  onRenew: (sub: Subscription) => void
  onUpgrade: () => void
  getDurationLabel: (days: number) => string
}) {
  const formatDate = (dateStr: string) => {
    if (!dateStr) return 'N/A'
    try {
      const date = new Date(dateStr)
      return date.toLocaleDateString('en-IN', { day: '2-digit', month: '2-digit', year: 'numeric' })
    } catch {
      return dateStr
    }
  }

  if (!subscription) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{
          width: '100px', height: '100px',
          background: 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px'
        }}>
          <Package style={{ width: '50px', height: '50px', color: '#6366f1' }} />
        </div>
        <h3 style={{ fontSize: '24px', fontWeight: '800', color: '#1f2937', marginBottom: '12px' }}>
          No Active Subscription
        </h3>
        <p style={{ color: '#6b7280', fontSize: '15px', marginBottom: '28px', maxWidth: '400px', margin: '0 auto 28px' }}>
          Choose a plan that fits your needs and unlock all premium features
        </p>
        <button
          onClick={onUpgrade}
          style={{
            padding: '16px 40px',
            background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
            color: 'white', border: 'none', borderRadius: '12px',
            fontSize: '16px', fontWeight: '700', cursor: 'pointer',
            boxShadow: '0 10px 30px rgba(99, 102, 241, 0.4)'
          }}
        >
          Browse Plans →
        </button>
      </div>
    )
  }

  return (
    <div>
      {/* Active Subscription Card */}
      <div style={{
        background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        borderRadius: '20px',
        padding: '32px',
        marginBottom: '24px',
        position: 'relative',
        overflow: 'hidden'
      }}>
        <div style={{
          position: 'absolute', top: '-50px', right: '-50px',
          width: '200px', height: '200px',
          background: 'rgba(255,255,255,0.1)',
          borderRadius: '50%'
        }} />

        <div style={{ position: 'relative', zIndex: 1 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '32px', justifyContent: 'space-between' }}>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '16px' }}>
                <div style={{
                  width: '60px', height: '60px',
                  background: 'rgba(255,255,255,0.2)',
                  borderRadius: '16px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center'
                }}>
                  <Crown style={{ width: '32px', height: '32px', color: 'white' }} />
                </div>
                <div>
                  <p style={{ color: 'rgba(255,255,255,0.8)', fontSize: '13px', fontWeight: '600', marginBottom: '4px' }}>
                    CURRENT PLAN
                  </p>
                  <h2 style={{ color: 'white', fontSize: '32px', fontWeight: '900' }}>
                    {subscription.planName}
                  </h2>
                </div>
              </div>

              <p style={{ color: 'rgba(255,255,255,0.7)', fontSize: '14px', marginBottom: '12px' }}>
                {subscription.subscriptionNumber}
              </p>
              
              <p style={{ color: 'rgba(255,255,255,0.9)', fontSize: '14px', fontWeight: '600' }}>
                Duration: {getDurationLabel(subscription.duration || 30)}
              </p>
            </div>

            <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
              <StatBox label="Valid Until" value={formatDate(subscription.endDate)} icon={<Calendar />} light />
              <StatBox 
                label="Days Left" 
                value={subscription.daysRemaining.toString()} 
                icon={<Timer />} 
                light
                alert={subscription.daysRemaining <= 7}
              />
              <StatBox 
                label="Amount" 
                value={`₹${subscription.amount?.toLocaleString('en-IN') || 0}`} 
                icon={<IndianRupee />} 
                light 
              />
            </div>
          </div>

          <div style={{ marginTop: '28px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
            <button
              onClick={() => onRenew(subscription)}
              style={{
                padding: '14px 28px',
                background: 'white',
                color: '#6366f1',
                border: 'none',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 8px 25px rgba(0,0,0,0.2)'
              }}
            >
              <RefreshCw style={{ width: '18px', height: '18px' }} />
              Renew Subscription
            </button>

            <button
              onClick={onUpgrade}
              style={{
                padding: '14px 28px',
                background: 'rgba(255,255,255,0.2)',
                color: 'white',
                border: '2px solid rgba(255,255,255,0.3)',
                borderRadius: '12px',
                fontSize: '15px',
                fontWeight: '700',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <ArrowUpRight style={{ width: '18px', height: '18px' }} />
              Upgrade Plan
            </button>
          </div>
        </div>
      </div>

      {/* Subscription Details */}
      <div style={{
        background: '#f8fafc',
        borderRadius: '16px',
        border: '2px solid #e5e7eb',
        padding: '24px'
      }}>
        <h4 style={{ fontSize: '16px', fontWeight: '700', color: '#374151', marginBottom: '16px' }}>
          📋 Subscription Details
        </h4>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
          <DetailCard label="Plan Name" value={subscription.planName} />
          <DetailCard label="Status" value={subscription.status} badge />
          <DetailCard label="Start Date" value={formatDate(subscription.startDate)} />
          <DetailCard label="End Date" value={formatDate(subscription.endDate)} />
          <DetailCard label="Duration" value={getDurationLabel(subscription.duration || 30)} />
          <DetailCard label="Payment Status" value={subscription.paymentStatus} badge />
        </div>
      </div>
    </div>
  )
}

// ============ PLANS TAB ============
function PlansTab({
  plans,
  currentSubscription,
  onSelectPlan,
  getDurationLabel,
  userInfo
}: {
  plans: SubscriptionPlan[]
  currentSubscription: Subscription | undefined
  onSelectPlan: (plan: SubscriptionPlan, duration: number) => void
  getDurationLabel: (days: number) => string
  userInfo: { subscriptionType: 'ORGANIZATION' | 'VENDOR' | 'DEVICE' | 'ALL' | null; entityId: number | null; entityName: string; isSuperAdmin: boolean } | null
}) {
  const [selectedDurations, setSelectedDurations] = useState<{ [key: number]: number }>({})

  const getRoleIcon = () => {
    if (!userInfo?.subscriptionType) return <Package style={{ width: '24px', height: '24px' }} />
    switch (userInfo.subscriptionType) {
      case 'ORGANIZATION': return <Building2 style={{ width: '24px', height: '24px' }} />
      case 'VENDOR': return <Users style={{ width: '24px', height: '24px' }} />
      case 'DEVICE': return <Cpu style={{ width: '24px', height: '24px' }} />
      case 'ALL': return <Crown style={{ width: '24px', height: '24px' }} />
      default: return <Package style={{ width: '24px', height: '24px' }} />
    }
  }

  const calculatePriceForDuration = (plan: SubscriptionPlan, duration: number) => {
    const durationOption = DURATION_OPTIONS.find(d => d.value === duration) || DURATION_OPTIONS[0]
    const baseDurationMonths = plan.duration / 30
    const pricePerMonth = plan.totalPrice / baseDurationMonths
    const newDurationMonths = duration / 30
    
    let newPrice = pricePerMonth * newDurationMonths
    
    // Apply duration discount
    if (durationOption.discount) {
      newPrice = newPrice * (1 - durationOption.discount / 100)
    }
    
    return Math.round(newPrice)
  }

  const getSelectedDuration = (planId: number, defaultDuration: number) => {
    return selectedDurations[planId] || defaultDuration
  }

  if (plans.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '60px 20px' }}>
        <div style={{
          width: '100px', height: '100px',
          background: 'linear-gradient(135deg, #f1f5f9 0%, #e2e8f0 100%)',
          borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          margin: '0 auto 24px'
        }}>
          <Package style={{ width: '50px', height: '50px', color: '#94a3b8' }} />
        </div>
        <h3 style={{ fontSize: '24px', fontWeight: '800', color: '#1f2937', marginBottom: '12px' }}>
          No Plans Available
        </h3>
        <p style={{ color: '#6b7280', fontSize: '15px', maxWidth: '400px', margin: '0 auto' }}>
          {userInfo?.entityName 
            ? `There are no subscription plans available for "${userInfo.entityName}" at the moment.`
            : 'There are no subscription plans available at the moment.'
          }
          <br />Please contact administrator for more information.
        </p>
      </div>
    )
  }

  return (
    <div>
      {/* Info Banner */}
      <div style={{
        background: userInfo?.isSuperAdmin 
          ? 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)'
          : 'linear-gradient(135deg, #e0e7ff 0%, #c7d2fe 100%)',
        borderRadius: '12px',
        padding: '16px 24px',
        marginBottom: '24px',
        display: 'flex',
        alignItems: 'center',
        gap: '16px',
        border: userInfo?.isSuperAdmin ? '2px solid #f59e0b' : '2px solid #6366f1'
      }}>
        <div style={{
          width: '48px', height: '48px',
          background: 'white',
          borderRadius: '12px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: userInfo?.isSuperAdmin ? '#f59e0b' : '#6366f1'
        }}>
          {getRoleIcon()}
        </div>
        <div>
          <p style={{ color: userInfo?.isSuperAdmin ? '#92400e' : '#4338ca', fontSize: '15px', fontWeight: '700' }}>
            {userInfo?.isSuperAdmin ? '👑 Admin View - All Plans' : `Plans for ${userInfo?.entityName || userInfo?.subscriptionType}`}
          </p>
          <p style={{ color: userInfo?.isSuperAdmin ? '#a16207' : '#6366f1', fontSize: '13px' }}>
            {plans.length} plan{plans.length > 1 ? 's' : ''} available {userInfo?.isSuperAdmin ? '(Viewing all organizations & vendors)' : '• Select duration for best pricing'}
          </p>
        </div>
      </div>

      {/* Plans Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))',
        gap: '24px'
      }}>
        {plans.map((plan) => {
          const selectedDuration = getSelectedDuration(plan.id, plan.duration)
          const calculatedPrice = calculatePriceForDuration(plan, selectedDuration)
          const originalPrice = calculatePriceForDuration(plan, selectedDuration) / (1 - ((DURATION_OPTIONS.find(d => d.value === selectedDuration)?.discount || 0) / 100))
          const durationOption = DURATION_OPTIONS.find(d => d.value === selectedDuration)
          const hasDiscount = durationOption && durationOption.discount && durationOption.discount > 0

          return (
            <div
              key={plan.id}
              style={{
                background: 'white',
                borderRadius: '20px',
                border: plan.offers?.length > 0 ? '3px solid #10b981' : '2px solid #e5e7eb',
                overflow: 'hidden',
                boxShadow: '0 4px 20px rgba(0,0,0,0.05)'
              }}
            >
              {/* Offer Badge */}
              {plan.offers && plan.offers.length > 0 && (
                <div style={{
                  background: 'linear-gradient(135deg, #10b981, #059669)',
                  color: 'white', padding: '10px 16px',
                  fontSize: '12px', fontWeight: '700',
                  display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px'
                }}>
                  <Gift style={{ width: '16px', height: '16px' }} />
                  {plan.offers.length} OFFER{plan.offers.length > 1 ? 'S' : ''} AVAILABLE!
                </div>
              )}

              <div style={{ padding: '28px' }}>
                {/* Plan Type Badge - Only for Admin */}
                {userInfo?.isSuperAdmin && (
                  <div style={{ marginBottom: '12px', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                    <span style={{
                      padding: '4px 10px',
                      background: plan.planType === 'ORGANIZATION' ? '#dbeafe' : plan.planType === 'VENDOR' ? '#fce7f3' : '#d1fae5',
                      color: plan.planType === 'ORGANIZATION' ? '#1e40af' : plan.planType === 'VENDOR' ? '#9d174d' : '#065f46',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '700'
                    }}>
                      {plan.planType === 'ORGANIZATION' && <Building2 style={{ width: '12px', height: '12px', display: 'inline', marginRight: '4px' }} />}
                      {plan.planType === 'VENDOR' && <Users style={{ width: '12px', height: '12px', display: 'inline', marginRight: '4px' }} />}
                      {plan.planType === 'DEVICE' && <Cpu style={{ width: '12px', height: '12px', display: 'inline', marginRight: '4px' }} />}
                      {plan.planType}
                    </span>
                    <span style={{
                      padding: '4px 10px',
                      background: '#f3f4f6',
                      color: '#374151',
                      borderRadius: '6px',
                      fontSize: '11px',
                      fontWeight: '600'
                    }}>
                      {plan.entityName}
                    </span>
                  </div>
                )}

                {/* Plan Header */}
                <div style={{ marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '24px', fontWeight: '800', color: '#111827', marginBottom: '8px' }}>
                    {plan.name}
                  </h3>
                  <p style={{ color: '#6b7280', fontSize: '14px' }}>
                    {plan.description || `For ${plan.entityName}`}
                  </p>
                </div>

                {/* Duration Selector */}
                <div style={{ marginBottom: '20px' }}>
                  <label style={{ fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '10px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <Filter style={{ width: '14px', height: '14px' }} />
                    Select Duration
                  </label>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '8px' }}>
                    {DURATION_OPTIONS.slice(0, 4).map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setSelectedDurations({ ...selectedDurations, [plan.id]: option.value })}
                        style={{
                          padding: '10px 8px',
                          background: selectedDuration === option.value ? '#6366f1' : '#f3f4f6',
                          color: selectedDuration === option.value ? 'white' : '#374151',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          position: 'relative'
                        }}
                      >
                        {option.label}
                        {option.discount && (
                          <span style={{
                            position: 'absolute',
                            top: '-6px',
                            right: '-4px',
                            background: '#10b981',
                            color: 'white',
                            padding: '2px 4px',
                            borderRadius: '4px',
                            fontSize: '8px',
                            fontWeight: '800'
                          }}>
                            -{option.discount}%
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px', marginTop: '8px' }}>
                    {DURATION_OPTIONS.slice(4).map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setSelectedDurations({ ...selectedDurations, [plan.id]: option.value })}
                        style={{
                          padding: '10px 8px',
                          background: selectedDuration === option.value ? '#6366f1' : '#f3f4f6',
                          color: selectedDuration === option.value ? 'white' : '#374151',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '11px',
                          fontWeight: '600',
                          cursor: 'pointer',
                          position: 'relative'
                        }}
                      >
                        {option.label}
                        {option.discount && (
                          <span style={{
                            position: 'absolute',
                            top: '-6px',
                            right: '-4px',
                            background: '#10b981',
                            color: 'white',
                            padding: '2px 4px',
                            borderRadius: '4px',
                            fontSize: '8px',
                            fontWeight: '800'
                          }}>
                            -{option.discount}%
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Price Display */}
                <div style={{
                  background: 'linear-gradient(135deg, #667eea10, #764ba220)',
                  borderRadius: '16px',
                  padding: '20px',
                  marginBottom: '20px',
                  border: '2px solid #667eea40'
                }}>
                  {hasDiscount && (
                    <p style={{ color: '#9ca3af', fontSize: '16px', textDecoration: 'line-through', marginBottom: '4px' }}>
                      ₹{Math.round(originalPrice).toLocaleString('en-IN')}
                    </p>
                  )}
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: '4px' }}>
                    <span style={{ color: '#6b7280', fontSize: '20px' }}>₹</span>
                    <span style={{ fontSize: '42px', fontWeight: '900', color: '#111827' }}>
                      {calculatedPrice.toLocaleString('en-IN')}
                    </span>
                  </div>
                  <p style={{ color: '#6366f1', fontSize: '14px', fontWeight: '600' }}>
                    for {getDurationLabel(selectedDuration)}
                    {hasDiscount && (
                      <span style={{ color: '#10b981', marginLeft: '8px' }}>
                        (Save {durationOption?.discount}%)
                      </span>
                    )}
                  </p>
                </div>

                {/* Plan Details */}
                <div style={{
                  background: '#f8fafc',
                  borderRadius: '12px',
                  padding: '16px',
                  marginBottom: '20px',
                  border: '2px solid #e5e7eb'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                    <div>
                      <p style={{ fontSize: '11px', color: '#6b7280', fontWeight: '600' }}>DEVICES</p>
                      <p style={{ fontSize: '15px', color: '#111827', fontWeight: '700' }}>{plan.totalDevices}</p>
                    </div>
                    <div>
                      <p style={{ fontSize: '11px', color: '#6b7280', fontWeight: '600' }}>PER DEVICE</p>
                      <p style={{ fontSize: '15px', color: '#111827', fontWeight: '700' }}>₹{plan.pricePerDevice}</p>
                    </div>
                  </div>
                </div>

                {/* Offers */}
                {plan.offers && plan.offers.length > 0 && (
                  <div style={{
                    background: '#ecfdf5',
                    borderRadius: '12px',
                    padding: '14px',
                    marginBottom: '20px',
                    border: '2px solid #a7f3d0'
                  }}>
                    <p style={{ fontSize: '12px', fontWeight: '700', color: '#059669', marginBottom: '8px' }}>
                      🏷️ ADDITIONAL OFFERS
                    </p>
                    {plan.offers.map((offer, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 0' }}>
                        <Tag style={{ width: '12px', height: '12px', color: '#10b981' }} />
                        <span style={{ color: '#065f46', fontSize: '13px', fontWeight: '600' }}>
                          {offer.name}: {offer.discountType === 'PERCENTAGE' ? `${offer.discountValue}% OFF` : `₹${offer.discountValue} OFF`}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* CTA Button */}
                <button
                  onClick={() => onSelectPlan(plan, selectedDuration)}
                  style={{
                    width: '100%',
                    padding: '16px',
                    background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '12px',
                    fontSize: '16px',
                    fontWeight: '700',
                    cursor: 'pointer',
                    boxShadow: '0 8px 25px rgba(99, 102, 241, 0.3)'
                  }}
                >
                  Purchase for ₹{calculatedPrice.toLocaleString('en-IN')} →
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

// ============ COMPONENTS ============
function StatBox({ label, value, icon, light, alert }: {
  label: string; value: string; icon: React.ReactNode; light?: boolean; alert?: boolean
}) {
  return (
    <div style={{
      background: light ? 'rgba(255,255,255,0.15)' : '#f8fafc',
      borderRadius: '14px',
      padding: '18px 22px',
      minWidth: '130px',
      textAlign: 'center',
      border: alert ? '2px solid #ef4444' : light ? '1px solid rgba(255,255,255,0.2)' : '2px solid #e5e7eb'
    }}>
      <div style={{
        width: '36px', height: '36px',
        background: light ? 'rgba(255,255,255,0.2)' : '#e0e7ff',
        borderRadius: '10px',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        margin: '0 auto 10px',
        color: light ? 'white' : '#6366f1'
      }}>
        {icon}
      </div>
      <p style={{ color: light ? 'rgba(255,255,255,0.7)' : '#6b7280', fontSize: '12px', fontWeight: '600', marginBottom: '4px' }}>
        {label}
      </p>
      <p style={{ color: light ? 'white' : '#111827', fontSize: '18px', fontWeight: '800' }}>
        {value}
      </p>
    </div>
  )
}

function DetailCard({ label, value, badge }: { label: string; value: string; badge?: boolean }) {
  const getBadgeColor = (val: string) => {
    if (val === 'ACTIVE' || val === 'PAID') return { bg: '#ecfdf5', color: '#059669' }
    if (val === 'PENDING') return { bg: '#fef3c7', color: '#d97706' }
    if (val === 'EXPIRED' || val === 'OVERDUE') return { bg: '#fef2f2', color: '#dc2626' }
    return { bg: '#f3f4f6', color: '#6b7280' }
  }
  
  const badgeStyle = badge ? getBadgeColor(value) : null

  return (
    <div style={{
      padding: '16px',
      background: 'white',
      borderRadius: '12px',
      border: '2px solid #e5e7eb'
    }}>
      <p style={{ fontSize: '12px', color: '#6b7280', fontWeight: '600', marginBottom: '6px' }}>{label}</p>
      {badge ? (
        <span style={{
          display: 'inline-block',
          padding: '4px 12px',
          background: badgeStyle?.bg,
          color: badgeStyle?.color,
          borderRadius: '6px',
          fontSize: '14px',
          fontWeight: '700'
        }}>
          {value}
        </span>
      ) : (
        <p style={{ fontSize: '15px', color: '#111827', fontWeight: '700' }}>{value}</p>
      )}
    </div>
  )
}

// ============ CHECKOUT MODAL ============
function CheckoutModal({ plan, user, userInfo, getDurationLabel, onClose, onSuccess }: {
  plan: any
  user: AppUser
  userInfo: { subscriptionType: 'ORGANIZATION' | 'VENDOR' | 'DEVICE' | 'ALL' | null; entityId: number | null; entityName: string; isSuperAdmin: boolean }
  getDurationLabel: (days: number) => string
  onClose: () => void
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [paymentMethod, setPaymentMethod] = useState<'upi' | 'card' | 'netbanking'>('upi')

  const startRazorpayPayment = async () => {
  try {
    setLoading(true)

    // 1️⃣ Create order from backend
    const res = await fetch('http://localhost:3000/api/payments/create-order', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        planId: plan.id,
        duration: plan.duration
      })
    })

    const order = await res.json()

    if (!order.orderId) {
      alert('Failed to create payment order')
      return
    }

    // 2️⃣ Open Razorpay checkout
    const options = {
      key: order.key,
      amount: order.amount * 100,
      currency: 'INR',
      name: 'Frinso Technologies Pvt. Ltd.',
      description: plan.name,
      order_id: order.orderId,

      handler: async function (response: any) {
        await verifyPayment(response)
      },

      prefill: {
        name: user.name,
        email: user.email
      },

      theme: { color: '#6366f1' }
    }

    const rzp = new (window as any).Razorpay(options)
    rzp.open()

  } catch (err) {
    alert('Payment failed to start')
  } finally {
    setLoading(false)
  }
}
const verifyPayment = async (response: any) => {
  const res = await fetch('http://localhost:3000/api/payments/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(response)
  })

  if (res.ok) {
    onSuccess()   // toast + refresh
  } else {
    alert('Payment verification failed')
  }
}

    

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 10000, padding: '20px'
    }}>
      <div style={{
        background: 'white', borderRadius: '24px', width: '100%', maxWidth: '500px',
        maxHeight: '90vh', overflow: 'auto', boxShadow: '0 25px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{
          padding: '24px', borderBottom: '2px solid #f1f5f9',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <div>
            <h2 style={{ fontSize: '22px', fontWeight: '800', color: '#111827' }}>
              💳 Complete Purchase
            </h2>
            <p style={{ color: '#6366f1', fontSize: '14px', fontWeight: '600' }}>{plan.name}</p>
          </div>
          <button onClick={onClose} style={{
            padding: '10px', background: '#f3f4f6', border: 'none', borderRadius: '10px', cursor: 'pointer'
          }}>
            <X style={{ width: '20px', height: '20px', color: '#6b7280' }} />
          </button>
        </div>

        <div style={{ padding: '24px' }}>
          {/* Plan Summary */}
          <div style={{
            background: 'linear-gradient(135deg, #667eea10, #764ba220)',
            borderRadius: '16px', padding: '20px', marginBottom: '24px',
            border: '2px solid #667eea'
          }}>
            <h4 style={{ color: '#374151', fontSize: '14px', fontWeight: '700', marginBottom: '16px' }}>
              📦 PLAN SUMMARY
            </h4>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <p style={{ fontSize: '12px', color: '#6b7280' }}>Entity</p>
                <p style={{ fontSize: '14px', color: '#111827', fontWeight: '700' }}>{plan.entityName}</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#6b7280' }}>Duration</p>
                <p style={{ fontSize: '14px', color: '#111827', fontWeight: '700' }}>{getDurationLabel(plan.duration)}</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#6b7280' }}>Devices</p>
                <p style={{ fontSize: '14px', color: '#111827', fontWeight: '700' }}>{plan.totalDevices}</p>
              </div>
              <div>
                <p style={{ fontSize: '12px', color: '#6b7280' }}>Per Device</p>
                <p style={{ fontSize: '14px', color: '#111827', fontWeight: '700' }}>₹{plan.pricePerDevice}</p>
              </div>
            </div>
            
            {plan.durationDiscount > 0 && (
              <div style={{
                marginTop: '16px', padding: '10px', background: '#ecfdf5', borderRadius: '8px',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}>
                <span style={{ color: '#059669', fontSize: '13px', fontWeight: '600' }}>Duration Discount</span>
                <span style={{ color: '#10b981', fontSize: '14px', fontWeight: '700' }}>-{plan.durationDiscount}%</span>
              </div>
            )}
          </div>

          {/* Payment Method */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ fontSize: '14px', fontWeight: '700', color: '#374151', marginBottom: '12px', display: 'block' }}>
              💰 Payment Method
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              {[
                { id: 'upi', label: 'UPI', icon: '📱' },
                { id: 'card', label: 'Card', icon: '💳' },
                { id: 'netbanking', label: 'Net Banking', icon: '🏦' }
              ].map((method) => (
                <button
                  key={method.id}
                  onClick={() => setPaymentMethod(method.id as any)}
                  style={{
                    flex: 1, padding: '14px',
                    background: paymentMethod === method.id ? '#e0e7ff' : '#f9fafb',
                    border: paymentMethod === method.id ? '2px solid #6366f1' : '2px solid #e5e7eb',
                    borderRadius: '10px', cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px'
                  }}
                >
                  <span style={{ fontSize: '24px' }}>{method.icon}</span>
                  <span style={{ color: '#374151', fontSize: '12px', fontWeight: '600' }}>{method.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Total */}
          <div style={{
            background: '#f8fafc', borderRadius: '16px', padding: '20px', marginBottom: '24px',
            border: '2px solid #e5e7eb'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '18px', fontWeight: '700', color: '#111827' }}>Total Amount</span>
              <span style={{ fontSize: '32px', fontWeight: '900', color: '#111827' }}>
                ₹{plan.totalPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Pay Button */}
          <button
            onClick={startRazorpayPayment}
            disabled={loading}
            style={{
              width: '100%', padding: '18px',
              background: loading ? '#e5e7eb' : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: loading ? '#9ca3af' : 'white',
              border: 'none', borderRadius: '14px',
              fontSize: '17px', fontWeight: '800',
              cursor: loading ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '10px'
            }}
          >
           {loading ? 'Processing...' : `Pay ₹${plan.totalPrice}`}
          </button>

          <div style={{ marginTop: '16px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
            <Shield style={{ width: '16px', height: '16px', color: '#10b981' }} />
            <span style={{ color: '#6b7280', fontSize: '12px' }}>Secured by 256-bit SSL encryption</span>
          </div>
        </div>
      </div>
    </div>
  )
}

// ============ RENEW MODAL ============
function RenewModal({ subscription, getDurationLabel, onClose, onSuccess }: {
  subscription: Subscription
  getDurationLabel: (days: number) => string
  onClose: () => void
  onSuccess: () => void
}) {
  const [loading, setLoading] = useState(false)
  const [selectedDuration, setSelectedDuration] = useState(subscription.duration || 30)

  const calculateRenewalPrice = () => {
    const basePricePerMonth = subscription.amount / ((subscription.duration || 30) / 30)
    const newDurationMonths = selectedDuration / 30
    const durationOption = DURATION_OPTIONS.find(d => d.value === selectedDuration)
    
    let newPrice = basePricePerMonth * newDurationMonths
    if (durationOption?.discount) {
      newPrice = newPrice * (1 - durationOption.discount / 100)
    }
    
    return Math.round(newPrice)
  }

  const handleRenew = async () => {
    setLoading(true)
    try {
      await new Promise(resolve => setTimeout(resolve, 1500))
      onSuccess()
    } catch (error) {
      alert('Failed to renew')
    } finally {
      setLoading(false)
    }
  }

  const renewalPrice = calculateRenewalPrice()
  const durationOption = DURATION_OPTIONS.find(d => d.value === selectedDuration)

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 10000, padding: '20px'
    }}>
      <div style={{
        background: 'white', borderRadius: '24px', width: '100%', maxWidth: '480px',
        boxShadow: '0 25px 60px rgba(0,0,0,0.3)'
      }}>
        <div style={{
          padding: '24px', borderBottom: '2px solid #f1f5f9',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between'
        }}>
          <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#111827' }}>
            🔄 Renew Subscription
          </h2>
          <button onClick={onClose} style={{
            padding: '8px', background: '#f3f4f6', border: 'none', borderRadius: '8px', cursor: 'pointer'
          }}>
            <X style={{ width: '18px', height: '18px', color: '#6b7280' }} />
          </button>
        </div>

        <div style={{ padding: '24px' }}>
          <p style={{ color: '#6b7280', fontSize: '14px', marginBottom: '20px' }}>
            Renew your <strong style={{ color: '#111827' }}>{subscription.planName}</strong> subscription
          </p>

          {/* Duration Selection */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ fontSize: '13px', fontWeight: '700', color: '#374151', marginBottom: '10px', display: 'block' }}>
              Select Renewal Duration
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '8px' }}>
              {DURATION_OPTIONS.slice(0, 6).map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSelectedDuration(option.value)}
                  style={{
                    padding: '12px',
                    background: selectedDuration === option.value ? '#6366f1' : '#f3f4f6',
                    color: selectedDuration === option.value ? 'white' : '#374151',
                    border: 'none',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: '600',
                    cursor: 'pointer',
                    position: 'relative',
                    textAlign: 'left'
                  }}
                >
                  {option.label}
                  {option.discount && (
                    <span style={{
                      position: 'absolute',
                      top: '4px',
                      right: '4px',
                      background: selectedDuration === option.value ? 'white' : '#10b981',
                      color: selectedDuration === option.value ? '#6366f1' : 'white',
                      padding: '2px 6px',
                      borderRadius: '4px',
                      fontSize: '9px',
                      fontWeight: '800'
                    }}>
                      -{option.discount}%
                    </span>
                  )}
                </button>
              ))}
            </div>
          </div>

          {/* Total */}
          <div style={{
            background: '#f8fafc', borderRadius: '12px', padding: '20px', marginBottom: '24px',
            border: '2px solid #e5e7eb'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ color: '#6b7280', fontSize: '14px' }}>Duration</span>
              <span style={{ color: '#111827', fontSize: '14px', fontWeight: '600' }}>{getDurationLabel(selectedDuration)}</span>
            </div>
            {durationOption?.discount && (
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ color: '#10b981', fontSize: '14px' }}>Discount</span>
                <span style={{ color: '#10b981', fontSize: '14px', fontWeight: '600' }}>-{durationOption.discount}%</span>
              </div>
            )}
            <div style={{ borderTop: '2px solid #e5e7eb', paddingTop: '12px', marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#111827', fontSize: '16px', fontWeight: '700' }}>Total</span>
              <span style={{ color: '#111827', fontSize: '28px', fontWeight: '900' }}>
                ₹{renewalPrice.toLocaleString('en-IN')}
              </span>
            </div>
          </div>

          {/* Renew Button */}
          <button
            onClick={handleRenew}
            disabled={loading}
            style={{
              width: '100%', padding: '16px',
              background: loading ? '#e5e7eb' : 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
              color: loading ? '#9ca3af' : 'white',
              border: 'none', borderRadius: '12px',
              fontSize: '16px', fontWeight: '700',
              cursor: loading ? 'not-allowed' : 'pointer'
            }}
          >
            {loading ? 'Processing...' : `Pay ₹${renewalPrice.toLocaleString('en-IN')}`}
          </button>
        </div>
      </div>
    </div>
  )
}