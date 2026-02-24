'use client'

import { useEffect, useState } from 'react'
import {
  Building2,
  Users,
  Cpu,
  Wifi,
  WifiOff,
  TrendingUp,
  Activity,
  UserCog,
  Package,
  MapPin,
  X,
  CreditCard,
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle,
  ShoppingBag,
  Bell,
  Download,
  ArrowUp,
  ArrowDown,
  IndianRupee
} from 'lucide-react'
import Link from 'next/link'

interface OverviewStats {
  organizations: number
  vendors: number
  users: number
  deviceProvisions: number
  devices: number
  onlineDevices: number
  offlineDevices: number
}

interface SubscriptionStats {
  organization: { total: number; paid: number; outstanding: number }
  vendor: { total: number; paid: number; outstanding: number }
  device: { total: number; paid: number; outstanding: number }
}

interface UserSubscriptionStats {
  total: number
  active: number
  expiringSoon: number
  expired: number
  totalAmount: number
}

// 🔥 Updated MonthlyCost with breakdown
interface MonthlyCost {
  month: string
  cost: number
  amount: number
  breakdown?: {
    dashboard: number
    sim: number
    device: number
    other: number
  }
}

interface RegionFilter {
  state: string
  city: string
  area: string
}

interface AuthUser {
  id: number
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SUB_ADMIN' | 'ORGANIZATION' | 'VENDOR' | 'END_USER'
  organizationId?: number | null
  vendorId?: number | null
}

const INDIA_REGIONS = {
  'Maharashtra': {
    'Mumbai': ['Andheri', 'Bandra', 'Dadar', 'Kurla', 'Powai', 'Vikhroli'],
    'Pune': ['Hinjewadi', 'Kharadi', 'Wakad', 'Aundh', 'Baner'],
    'Nagpur': ['Sitabuldi', 'Dharampeth', 'Sadar', 'Pratap Nagar']
  },
  'Gujarat': {
    'Ahmedabad': ['Vastrapur', 'Satellite', 'Maninagar', 'Navrangpura'],
    'Surat': ['Adajan', 'Vesu', 'Athwa', 'Rander'],
    'Vadodara': ['Alkapuri', 'Gotri', 'Manjalpur']
  },
  'Karnataka': {
    'Bangalore': ['Whitefield', 'Koramangala', 'Indiranagar', 'Electronic City'],
    'Mysore': ['Gokulam', 'Vijayanagar', 'Kuvempunagar'],
    'Mangalore': ['Hampankatta', 'Kadri', 'Balmatta']
  },
  'Delhi': {
    'New Delhi': ['Connaught Place', 'Karol Bagh', 'Saket', 'Dwarka'],
    'Noida': ['Sector 62', 'Sector 18', 'Greater Noida'],
    'Gurgaon': ['Cyber City', 'DLF Phase 1', 'Sohna Road']
  }
}

function isAdminRole(role: string) {
  return ['SUPER_ADMIN', 'ADMIN', 'SUB_ADMIN'].includes(role)
}

export default function OverviewPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  
  const [stats, setStats] = useState<OverviewStats>({
    organizations: 0,
    vendors: 0,
    users: 0,
    deviceProvisions: 0,
    devices: 0,
    onlineDevices: 0,
    offlineDevices: 0,
  })

  const [subscriptionStats, setSubscriptionStats] = useState<SubscriptionStats>({
    organization: { total: 0, paid: 0, outstanding: 0 },
    vendor: { total: 0, paid: 0, outstanding: 0 },
    device: { total: 0, paid: 0, outstanding: 0 }
  })

  const [userSubscriptionStats, setUserSubscriptionStats] = useState<UserSubscriptionStats>({
    total: 0,
    active: 0,
    expiringSoon: 0,
    expired: 0,
    totalAmount: 0
  })

  // Cost tracking
  const [userMonthlyCosts, setUserMonthlyCosts] = useState<MonthlyCost[]>([])
  const [adminMonthlyCosts, setAdminMonthlyCosts] = useState<MonthlyCost[]>([])
  const [currentMonthCost, setCurrentMonthCost] = useState(0)
  const [lastMonthCost, setLastMonthCost] = useState(0)
  const [currentMonthAmount, setCurrentMonthAmount] = useState(0)
  const [lastMonthAmount, setLastMonthAmount] = useState(0)

  const [ticketStats, setTicketStats] = useState({
    total: 0,
    open: 0,
    inProgress: 0,
    resolved: 0,
    closed: 0
  })

  const [regionFilter, setRegionFilter] = useState<RegionFilter>({
    state: '',
    city: '',
    area: ''
  })

  const [showFilterDropdown, setShowFilterDropdown] = useState(false)

  // Fetch current user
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

  const fetchStats = async () => {
    if (!currentUser) return

    try {
      const params = new URLSearchParams()
      
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      
      if (regionFilter.state) params.append('state', regionFilter.state)
      if (regionFilter.city) params.append('city', regionFilter.city)
      if (regionFilter.area) params.append('area', regionFilter.area)

      const queryString = params.toString()
      const apiUrl = `http://localhost:3000/api/overview?${queryString}`

      const [overviewRes, usersRes, provisionsRes, subscriptionRes] = await Promise.all([
        fetch(apiUrl, { cache: 'no-store', credentials: 'include' }),
        fetch(`http://localhost:3000/api/users?${params.toString()}`, { cache: 'no-store', credentials: 'include' }),
        fetch(`http://localhost:3000/api/device-provisions?${params.toString()}`, { cache: 'no-store', credentials: 'include' }),
        fetch(`http://localhost:3000/api/subscriptions?stats=true&${params.toString()}`, { cache: 'no-store', credentials: 'include' })
      ])

      const overviewData = await overviewRes.json()
      const usersData = await usersRes.json()
      const provisionsData = await provisionsRes.json()
      const subscriptionData = await subscriptionRes.json()

      setStats({
        organizations: overviewData.organizations || 0,
        vendors: overviewData.vendors || 0,
        users: usersData.users?.length || 0,
        deviceProvisions: provisionsData.devices?.length || 0,
        devices: overviewData.devices || 0,
        onlineDevices: overviewData.onlineDevices || 0,
        offlineDevices: overviewData.offlineDevices || 0,
      })

      if (subscriptionData.success) {
        setSubscriptionStats({
          organization: subscriptionData.organization,
          vendor: subscriptionData.vendor,
          device: subscriptionData.device
        })
      }

      // 🔥 Use monthlyCosts from overview API (has amount & breakdown)
      if (isAdminRole(currentUser.role) && overviewData.monthlyCosts) {
        setAdminMonthlyCosts(overviewData.monthlyCosts)
        if (overviewData.monthlyCosts.length >= 2) {
          const lastIdx = overviewData.monthlyCosts.length - 1
          setCurrentMonthCost(overviewData.monthlyCosts[lastIdx].cost || 0)
          setLastMonthCost(overviewData.monthlyCosts[lastIdx - 1].cost || 0)
          setCurrentMonthAmount(overviewData.monthlyCosts[lastIdx].amount || 0)
          setLastMonthAmount(overviewData.monthlyCosts[lastIdx - 1].amount || 0)
        }
      }
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }

  // 🔥 FIXED: Fetch ONLY current user's subscriptions with proper RBAC
  const fetchUserSubscriptions = async () => {
    if (!currentUser) return

    try {
      // 🔥 Use my-subscriptions API which has proper RBAC filtering
      const params = new URLSearchParams()
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      if (currentUser.organizationId) params.append('organizationId', currentUser.organizationId.toString())
      if (currentUser.vendorId) params.append('vendorId', currentUser.vendorId.toString())

      const res = await fetch(`http://localhost:3000/api/my-subscriptions?${params.toString()}`, {
        cache: 'no-store',
        credentials: 'include'
      })
      const data = await res.json()

      if (data.success) {
        const subs = data.subscriptions || []
        
        console.log('📊 User Subscriptions (RBAC Filtered):', {
          role: currentUser.role,
          userId: currentUser.id,
          orgId: currentUser.organizationId,
          vendorId: currentUser.vendorId,
          totalSubscriptions: subs.length,
        })
        
        // 🔥 Calculate stats from ONLY current user's subscriptions
        const active = subs.filter((s: any) => {
          const endDate = s.endDate.includes('/') 
            ? new Date(s.endDate.split('/').reverse().join('-'))
            : new Date(s.endDate)
          return endDate > new Date() && (s.status === 'ACTIVE' || s.status === 'SCHEDULED') && s.paymentStatus === 'PAID'
        }).length

        const expiringSoon = subs.filter((s: any) => {
          const endDate = s.endDate.includes('/') 
            ? new Date(s.endDate.split('/').reverse().join('-'))
            : new Date(s.endDate)
          const today = new Date()
          const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
          return daysRemaining > 0 && daysRemaining <= 30 && s.paymentStatus === 'PAID'
        }).length

        const expired = subs.filter((s: any) => {
          const endDate = s.endDate.includes('/') 
            ? new Date(s.endDate.split('/').reverse().join('-'))
            : new Date(s.endDate)
          return endDate < new Date() && s.paymentStatus === 'PAID'
        }).length

        // 🔥 Calculate total amount spent (only PAID subscriptions)
        const totalAmount = subs
          .filter((s: any) => s.paymentStatus === 'PAID')
          .reduce((acc: number, s: any) => acc + (Number(s.amount) || 0), 0)

        console.log('📈 Calculated Stats (Current User Only):', {
          total: subs.length,
          active,
          expiringSoon,
          expired,
          totalAmount
        })

        setUserSubscriptionStats({
          total: subs.length,
          active,
          expiringSoon,
          expired,
          totalAmount
        })

        // 🔥 Calculate 6-month costs with BOTH count AND amount
        const now = new Date()
        const monthlyCostsData: MonthlyCost[] = []
        
        for (let i = 5; i >= 0; i--) {
          const targetDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const monthName = targetDate.toLocaleDateString('en-US', { month: 'short', year: '2-digit' })
          
          // Filter subscriptions purchased in this month
          const monthSubs = subs.filter((s: any) => {
            const startDate = s.startDate.includes('/') 
              ? new Date(s.startDate.split('/').reverse().join('-'))
              : new Date(s.startDate)
            return startDate.getMonth() === targetDate.getMonth() && 
                   startDate.getFullYear() === targetDate.getFullYear()
          })

          // Calculate total amount for this month (only PAID)
          const monthAmount = monthSubs
            .filter((s: any) => s.paymentStatus === 'PAID')
            .reduce((acc: number, s: any) => acc + (Number(s.amount) || 0), 0)

          monthlyCostsData.push({
            month: monthName,
            cost: monthSubs.length,  // Count of subscriptions
            amount: monthAmount      // 🔥 Total price/amount
          })
        }

        setUserMonthlyCosts(monthlyCostsData)
        
        if (monthlyCostsData.length >= 2) {
          setCurrentMonthCost(monthlyCostsData[monthlyCostsData.length - 1].cost)
          setLastMonthCost(monthlyCostsData[monthlyCostsData.length - 2].cost)
          setCurrentMonthAmount(monthlyCostsData[monthlyCostsData.length - 1].amount)
          setLastMonthAmount(monthlyCostsData[monthlyCostsData.length - 2].amount)
        }
      }
    } catch (error) {
      console.error('Failed to fetch user subscriptions:', error)
    }
  }

  // 🔥 FIXED: Fetch ONLY current user's tickets with proper RBAC
  const fetchTicketStats = async () => {
    if (!currentUser) return

    try {
      const params = new URLSearchParams()
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      if (currentUser.organizationId) params.append('organizationId', currentUser.organizationId.toString())
      if (currentUser.vendorId) params.append('vendorId', currentUser.vendorId.toString())
      
      // 🔥 Fetch all tickets and filter on frontend for accurate stats
      const res = await fetch(`http://localhost:3000/api/tickets?${params.toString()}`, { 
        cache: 'no-store',
        credentials: 'include'
      })
      const data = await res.json()
      
      if (data.success || data.tickets) {
        let userTickets = data.tickets || []
        
        // 🔥 RBAC: Filter tickets based on user role
        // Admin roles see all tickets, others see only their own
        if (!isAdminRole(currentUser.role)) {
          userTickets = userTickets.filter((ticket: any) => {
            // Check if ticket was created by current user
            const isCreator = ticket.createdById === currentUser.id || 
                             ticket.createdBy === currentUser.name ||
                             ticket.createdBy === currentUser.email
            
            // For Organization users - also show tickets from their org's devices
            if (currentUser.role === 'ORGANIZATION' && currentUser.organizationId) {
              return isCreator || ticket.organizationId === currentUser.organizationId
            }
            
            // For Vendor users - also show tickets from their vendor's devices
            if (currentUser.role === 'VENDOR' && currentUser.vendorId) {
              return isCreator || ticket.vendorId === currentUser.vendorId
            }
            
            // END_USER - only their own tickets
            return isCreator
          })
        }
        
        console.log('📊 Ticket Stats (RBAC Filtered):', {
          role: currentUser.role,
          userId: currentUser.id,
          totalTickets: userTickets.length,
          originalCount: (data.tickets || []).length
        })
        
        // Calculate stats from filtered tickets
        const open = userTickets.filter((t: any) => t.status === 'Open').length
        const inProgress = userTickets.filter((t: any) => t.status === 'In Progress').length
        const resolved = userTickets.filter((t: any) => t.status === 'Resolved').length
        const closed = userTickets.filter((t: any) => t.status === 'Closed').length
        
        setTicketStats({
          total: userTickets.length,
          open,
          inProgress,
          resolved,
          closed
        })
      }
    } catch (error) {
      console.error('Failed to fetch ticket stats:', error)
    }
  }

  useEffect(() => {
    if (currentUser) {
      fetchStats()
      fetchUserSubscriptions()
      fetchTicketStats()
      const i = setInterval(() => {
        fetchStats()
        fetchUserSubscriptions()
        fetchTicketStats()
      }, 10000)
      return () => clearInterval(i)
    }
  }, [currentUser, regionFilter])

  const onlinePercentage = stats.devices > 0 
    ? (stats.onlineDevices / stats.devices) * 100 
    : 0

  const handleStateChange = (state: string) => {
    setRegionFilter({ state, city: '', area: '' })
  }

  const handleCityChange = (city: string) => {
    setRegionFilter(prev => ({ ...prev, city, area: '' }))
  }

  const handleAreaChange = (area: string) => {
    setRegionFilter(prev => ({ ...prev, area }))
    setShowFilterDropdown(false)
  }

  const clearFilter = () => {
    setRegionFilter({ state: '', city: '', area: '' })
    setShowFilterDropdown(false)
  }

  const getAvailableCities = () => {
    if (!regionFilter.state) return []
    return Object.keys(INDIA_REGIONS[regionFilter.state as keyof typeof INDIA_REGIONS] || {})
  }

  const getAvailableAreas = () => {
    if (!regionFilter.state || !regionFilter.city) return []
    const cities = INDIA_REGIONS[regionFilter.state as keyof typeof INDIA_REGIONS]
    return cities?.[regionFilter.city as keyof typeof cities] || []
  }

  const totalSubscriptions = subscriptionStats.organization.total + 
                            subscriptionStats.vendor.total + 
                            subscriptionStats.device.total
  const totalPaid = subscriptionStats.organization.paid + 
                    subscriptionStats.vendor.paid + 
                    subscriptionStats.device.paid
  const totalOutstanding = subscriptionStats.organization.outstanding + 
                          subscriptionStats.vendor.outstanding + 
                          subscriptionStats.device.outstanding

  // Calculate cost change percentage
  const amountChangePercent = lastMonthAmount > 0 
    ? ((currentMonthAmount - lastMonthAmount) / lastMonthAmount) * 100 
    : 0

  if (authLoading) {
    return <div className="flex items-center justify-center min-h-screen">
      <div className="text-lg text-gray-600">Loading...</div>
    </div>
  }

  if (!currentUser) {
    return <div className="flex items-center justify-center min-h-screen">
      <div className="text-lg text-red-600">Unauthorized - Please login</div>
    </div>
  }

  return (
    <div className="space-y-6 p-4 lg:p-6">
      <style jsx>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        .animate-fadeInUp { animation: fadeInUp 0.5s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.4s ease-out; }
      `}</style>

      {/* Header with Region Filter */}
      <div className="animate-fadeInUp">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl lg:text-3xl font-extrabold text-gray-800 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              Dashboard Overview
            </h1>
            <p className="text-sm text-gray-500 mt-1">Monitor your IoT infrastructure in real-time</p>
          </div>

          {/* Region Filter Button */}
          <div className="relative w-full lg:w-auto">
            <button
              onClick={() => setShowFilterDropdown(!showFilterDropdown)}
              className="w-full lg:w-auto flex items-center justify-between gap-2 px-4 py-2.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 hover:scale-105"
            >
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                <span className="font-semibold text-sm lg:text-base truncate">
                  {regionFilter.area 
                    ? `${regionFilter.area}, ${regionFilter.city}`
                    : regionFilter.city
                    ? `${regionFilter.city}, ${regionFilter.state}`
                    : regionFilter.state || 'All India'}
                </span>
              </div>
              {(regionFilter.state || regionFilter.city || regionFilter.area) && (
                <span
                  onClick={(e) => { e.stopPropagation(); clearFilter(); }}
                  className="p-1 hover:bg-white/20 rounded-full transition-colors"
                >
                  <X className="w-3 h-3" />
                </span>
              )}
            </button>

            {showFilterDropdown && (
              <div className="absolute right-0 mt-2 w-full lg:w-96 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
                <div className="p-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <MapPin className="w-5 h-5" />
                    Region Filter
                  </h3>
                  <p className="text-xs text-blue-100 mt-1">Filter devices by location</p>
                </div>

                <div className="p-4 space-y-4 max-h-96 overflow-y-auto">
                  <div>
                    <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2 block">
                      🗺️ State
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {Object.keys(INDIA_REGIONS).map(state => (
                        <button
                          key={state}
                          onClick={() => handleStateChange(state)}
                          className={`p-2 rounded-lg text-sm font-medium transition-all ${
                            regionFilter.state === state
                              ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white shadow-md'
                              : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                          }`}
                        >
                          {state}
                        </button>
                      ))}
                    </div>
                  </div>

                  {regionFilter.state && (
                    <div>
                      <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2 block">
                        🏙️ City
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {getAvailableCities().map(city => (
                          <button
                            key={city}
                            onClick={() => handleCityChange(city)}
                            className={`p-2 rounded-lg text-sm font-medium transition-all ${
                              regionFilter.city === city
                                ? 'bg-gradient-to-r from-purple-500 to-purple-600 text-white shadow-md'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {city}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {regionFilter.city && (
                    <div>
                      <label className="text-xs font-semibold text-gray-600 uppercase tracking-wide mb-2 block">
                        📍 Area
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {getAvailableAreas().map(area => (
                          <button
                            key={area}
                            onClick={() => handleAreaChange(area)}
                            className={`p-2 rounded-lg text-sm font-medium transition-all ${
                              regionFilter.area === area
                                ? 'bg-gradient-to-r from-green-500 to-green-600 text-white shadow-md'
                                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                            }`}
                          >
                            {area}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {(regionFilter.state || regionFilter.city || regionFilter.area) && (
                    <button
                      onClick={clearFilter}
                      className="w-full p-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold hover:shadow-lg transition-all"
                    >
                      Clear All Filters
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {(regionFilter.state || regionFilter.city || regionFilter.area) && (
          <div className="flex items-center gap-2 text-sm text-gray-600 bg-blue-50 border border-blue-200 rounded-lg p-3">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span className="font-medium">Showing devices from:</span>
            <span className="font-bold text-blue-700 truncate">
              {regionFilter.area && `${regionFilter.area} → `}
              {regionFilter.city && `${regionFilter.city} → `}
              {regionFilter.state}
            </span>
          </div>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 lg:gap-4 animate-fadeInUp">
        {isAdminRole(currentUser.role) && (
          <>
            <Link href="/home/Organization_Management">
              <CompactStatCard
                title="Organizations"
                value={stats.organizations}
                icon={Building2}
                gradient="from-blue-500 to-blue-600"
              />
            </Link>

            <Link href="/home/vendors">
              <CompactStatCard
                title="Vendors"
                value={stats.vendors}
                icon={Users}
                gradient="from-purple-500 to-purple-600"
              />
            </Link>

            <Link href="/home/User_Management">
              <CompactStatCard
                title="Users"
                value={stats.users}
                icon={UserCog}
                gradient="from-cyan-500 to-cyan-600"
              />
            </Link>
          </>
        )}
        
        <Link href="/home/Device_Provision">
          <CompactStatCard
            title="Devices"
            value={stats.deviceProvisions}
            icon={Package}
            gradient="from-orange-500 to-orange-600"
          />
        </Link>

        {isAdminRole(currentUser.role) && (
          <Link href="/home/online-devices">
            <CompactStatCard
              title="Total Devices"
              value={stats.devices}
              icon={Cpu}
              gradient="from-amber-500 to-amber-600"
            />
          </Link>
        )}

        <Link href="/home/online-devices">
          <CompactStatCard
            title="Online"
            value={stats.onlineDevices}
            icon={Wifi}
            gradient="from-green-500 to-green-600"
            pulse
          />
        </Link>

        <Link href="/home/offline-devices">
          <CompactStatCard
            title="Offline"
            value={stats.offlineDevices}
            icon={WifiOff}
            gradient="from-red-500 to-red-600"
          />
        </Link>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6">
        {/* Device Status */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Device Status</h2>
              <p className="text-xs text-gray-500">Real-time monitoring</p>
            </div>
            <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
              <Activity className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
            <div className="relative w-32 h-32">
              <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                <circle cx="64" cy="64" r="56" stroke="#FEF3C7" strokeWidth="16" fill="none" />
                <circle
                  cx="64"
                  cy="64"
                  r="56"
                  stroke="url(#gradient-online)"
                  strokeWidth="16"
                  fill="none"
                  strokeDasharray={`${(onlinePercentage / 100) * 352} 352`}
                  strokeLinecap="round"
                  className="transition-all duration-1000"
                />
                <defs>
                  <linearGradient id="gradient-online" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#10B981" />
                    <stop offset="100%" stopColor="#059669" />
                  </linearGradient>
                </defs>
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <p className="text-3xl font-bold text-gray-800">{stats.devices}</p>
                <p className="text-xs text-gray-500 font-medium">Devices</p>
              </div>
            </div>

            <div className="space-y-3 w-full sm:w-auto">
              <Link href="/home/online-devices">
                <div className="flex items-center gap-3 cursor-pointer hover:scale-105 transition-transform">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-green-500 to-green-600">
                    <Wifi className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Online</p>
                    <p className="text-xl font-bold text-gray-800">{stats.onlineDevices}</p>
                  </div>
                </div>
              </Link>
              <Link href="/home/offline-devices">
                <div className="flex items-center gap-3 cursor-pointer hover:scale-105 transition-transform">
                  <div className="p-2 rounded-lg bg-gradient-to-br from-amber-500 to-amber-600">
                    <WifiOff className="w-4 h-4 text-white" />
                  </div>
                  <div>
                    <p className="text-xs text-gray-500">Offline</p>
                    <p className="text-xl font-bold text-gray-800">{stats.offlineDevices}</p>
                  </div>
                </div>
              </Link>
              <div className="px-3 py-1 bg-green-100 rounded-full inline-block">
                <p className="text-xs font-semibold text-green-700">
                  {onlinePercentage.toFixed(1)}% Online
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Admin Subscription with Cost Trend */}
        {isAdminRole(currentUser.role) && (
          <AdminSubscriptionWithCostCard 
            stats={subscriptionStats}
            total={totalSubscriptions}
            paid={totalPaid}
            outstanding={totalOutstanding}
            monthlyCosts={adminMonthlyCosts}
            currentCost={currentMonthCost}
            costChange={amountChangePercent}
          />
        )}

        {/* 🔥 FIXED: User Subscription Card with Month-wise Price */}
        {!isAdminRole(currentUser.role) && (
          <UserSubscriptionWithCostCard 
            stats={userSubscriptionStats} 
            monthlyCosts={userMonthlyCosts}
            currentAmount={currentMonthAmount}
            amountChange={amountChangePercent}
          />
        )}

        {/* Device Analytics */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-bold text-gray-800">Analytics</h2>
              <p className="text-xs text-gray-500">Device performance trends</p>
            </div>
            <div className="p-2 bg-gradient-to-br from-amber-500 to-amber-600 rounded-lg">
              <TrendingUp className="w-5 h-5 text-white" />
            </div>
          </div>

          <div className="relative h-56">
            <svg className="w-full h-full" viewBox="0 0 500 220" preserveAspectRatio="xMidYMid meet">
              {[0, 1, 2, 3, 4].map((i) => (
                <line
                  key={`grid-h-${i}`}
                  x1="50"
                  y1={30 + i * 40}
                  x2="490"
                  y2={30 + i * 40}
                  stroke="#e5e7eb"
                  strokeWidth="1"
                />
              ))}
              
              <line x1="50" y1="20" x2="50" y2="190" stroke="#374151" strokeWidth="2" />
              <line x1="50" y1="190" x2="490" y2="190" stroke="#374151" strokeWidth="2" />

              {[0, 1, 2, 3, 4].map((i) => (
                <text
                  key={`label-${i}`}
                  x="42"
                  y={195 - i * 40}
                  fontSize="11"
                  fill="#6b7280"
                  textAnchor="end"
                  fontWeight="500"
                >
                  {Math.round((stats.devices / 4) * i)}
                </text>
              ))}

              {(() => {
                const dataPoints = [
                  { label: 'Total', value: stats.devices, color: '#3b82f6' },
                  { label: 'Online', value: stats.onlineDevices, color: '#10b981' },
                  { label: 'Offline', value: stats.offlineDevices, color: '#ef4444' }
                ]
                
                const maxValue = stats.devices || 1
                const points = dataPoints.map((point, idx) => {
                  const x = 140 + idx * 120
                  const y = 190 - (point.value / maxValue) * 150
                  return { ...point, x, y }
                })

                return (
                  <>
                    <defs>
                      <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#3b82f6" />
                        <stop offset="50%" stopColor="#10b981" />
                        <stop offset="100%" stopColor="#ef4444" />
                      </linearGradient>
                    </defs>
                    
                    <polyline
                      points={points.map(p => `${p.x},${p.y}`).join(' ')}
                      fill="none"
                      stroke="url(#lineGradient)"
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    
                    {points.map((point, idx) => (
                      <g key={`point-${idx}`}>
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="7"
                          fill={point.color}
                          stroke="white"
                          strokeWidth="2"
                          opacity="0.8"
                        />
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="10"
                          fill="none"
                          stroke={point.color}
                          strokeWidth="1"
                          opacity="0.2"
                        />
                        <text
                          x={point.x}
                          y={point.y - 18}
                          fontSize="13"
                          fontWeight="bold"
                          fill={point.color}
                          textAnchor="middle"
                        >
                          {point.value}
                        </text>
                      </g>
                    ))}

                    {points.map((point, idx) => (
                      <g key={`x-label-${idx}`}>
                        <text
                          x={point.x}
                          y="210"
                          fontSize="12"
                          fill="#374151"
                          textAnchor="middle"
                          fontWeight="600"
                        >
                          {point.label}
                        </text>
                        <circle
                          cx={point.x}
                          cy="200"
                          r="3"
                          fill={point.color}
                          opacity="0.7"
                        />
                      </g>
                    ))}
                  </>
                )
              })()}
            </svg>
          </div>

          <div className="grid grid-cols-3 gap-3 mt-6 pt-4 border-t border-gray-200">
            <div className="text-center p-3 bg-blue-50 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
                <Link href="/home/Device_Provision"><p className="text-xs font-semibold text-gray-600">Total</p></Link>
              </div>
              <p className="text-lg font-bold text-blue-700">{stats.devices}</p>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
                <Link href="/home/online-devices"><p className="text-xs font-semibold text-gray-600">Online</p></Link>
              </div>
              <p className="text-lg font-bold text-green-700">{stats.onlineDevices}</p>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <div className="flex items-center justify-between gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
                <Link href="/home/offline-devices"><p className="text-xs font-semibold text-gray-600">Offline</p></Link>
              </div>
              <p className="text-lg font-bold text-red-700">{stats.offlineDevices}</p>
            </div>
          </div>
        </div>

        {/* 🔥 Always show ticket card, even when total is 0 */}
        <TicketSummaryCard ticketStats={ticketStats} isAdmin={isAdminRole(currentUser.role)} />
      </div>
    </div>
  )
}

function CompactStatCard({
  title,
  value,
  icon: Icon,
  gradient,
  pulse = false,
}: {
  title: string
  value: number
  icon: any
  gradient: string
  pulse?: boolean
}) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300 hover:-translate-y-1 p-3 lg:p-4 cursor-pointer group">
      <div className="flex items-center justify-between mb-2 lg:mb-3">
        <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide truncate">
          {title}
        </p>
        <div
          className={`p-1.5 lg:p-2 rounded-lg bg-gradient-to-br ${gradient} ${
            pulse ? 'animate-pulse' : ''
          } group-hover:scale-110 transition-transform`}
        >
          <Icon className="w-3 h-3 lg:w-4 lg:h-4 text-white" />
        </div>
      </div>
      <p className="text-xl lg:text-2xl font-bold text-gray-800">{value}</p>
    </div>
  )
}

// 🔥 UPDATED: Admin Subscription Card with Stacked Bars & Hover Breakdown
function AdminSubscriptionWithCostCard({ 
  stats, 
  total, 
  paid, 
  outstanding,
  monthlyCosts,
  currentCost,
  costChange
}: { 
  stats: SubscriptionStats
  total: number
  paid: number
  outstanding: number
  monthlyCosts: MonthlyCost[]
  currentCost: number
  costChange: number
}) {
  const paidPercentage = total > 0 ? (paid / total) * 100 : 0
  const maxAmount = Math.max(...monthlyCosts.map(m => m.amount || 0), 1)
  const [hoveredMonth, setHoveredMonth] = useState<MonthlyCost | null>(null)
  
  // Calculate total amount
  const totalAmount = monthlyCosts.reduce((acc, m) => acc + (m.amount || 0), 0)

  // Calculate total breakdown
  const totalBreakdown = monthlyCosts.reduce((acc, m) => ({
    dashboard: acc.dashboard + (m.breakdown?.dashboard || 0),
    sim: acc.sim + (m.breakdown?.sim || 0),
    device: acc.device + (m.breakdown?.device || 0),
    other: acc.other + (m.breakdown?.other || 0)
  }), { dashboard: 0, sim: 0, device: 0, other: 0 })

  return (
    <Link href="/home/Subscription">
      <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all cursor-pointer group h-full relative">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800 group-hover:text-purple-600 transition-colors">
              All Subscriptions
            </h2>
            <p className="text-xs text-gray-500">Hover bars for price breakdown</p>
          </div>
          <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg">
            <CreditCard className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Main Stats - 4 columns */}
        <div className="grid grid-cols-4 gap-2 mb-4">
          <div className="text-center p-2 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
            <p className="text-xl font-black text-blue-700">{total}</p>
            <p className="text-[10px] text-blue-600 font-semibold">Total</p>
          </div>
          <div className="text-center p-2 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
            <p className="text-xl font-black text-green-700">{paid}</p>
            <p className="text-[10px] text-green-600 font-semibold">Paid</p>
          </div>
          <div className="text-center p-2 bg-gradient-to-br from-red-50 to-red-100 rounded-lg border border-red-200">
            <p className="text-xl font-black text-red-700">{outstanding}</p>
            <p className="text-[10px] text-red-600 font-semibold">Due</p>
          </div>
          <div className="text-center p-2 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
            <p className="text-lg font-black text-purple-700">₹{(totalAmount / 1000).toFixed(0)}k</p>
            <p className="text-[10px] text-purple-600 font-semibold">Revenue</p>
          </div>
        </div>

        {/* Color Legend */}
        <div className="flex flex-wrap items-center justify-center gap-2 mb-3 p-1.5 bg-gray-50 rounded-lg">
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: 'linear-gradient(to top, #2563eb, #3b82f6)' }}></div>
            <span className="text-[10px] font-semibold text-gray-600">Dashboard</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: 'linear-gradient(to top, #16a34a, #22c55e)' }}></div>
            <span className="text-[10px] font-semibold text-gray-600">SIM</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: 'linear-gradient(to top, #ea580c, #f97316)' }}></div>
            <span className="text-[10px] font-semibold text-gray-600">Device</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-2.5 h-2.5 rounded-sm" style={{ background: 'linear-gradient(to top, #6b7280, #9ca3af)' }}></div>
            <span className="text-[10px] font-semibold text-gray-600">Other</span>
          </div>
        </div>

        {/* Stacked Bar Chart */}
        <div className="mb-4 relative">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-gray-600">Monthly Revenue (₹)</p>
            {costChange !== 0 && (
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${costChange >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                {costChange >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                {Math.abs(costChange).toFixed(0)}%
              </div>
            )}
          </div>
          
          <div className="flex items-end justify-between gap-1.5 h-28">
            {monthlyCosts.map((monthData, idx) => {
              const isCurrentMonth = idx === monthlyCosts.length - 1
              const amount = monthData.amount || 0
              const totalHeight = maxAmount > 0 ? (amount / maxAmount) * 100 : 5
              const breakdown = monthData.breakdown || { dashboard: 0, sim: 0, device: 0, other: 0 }
              const breakdownTotal = breakdown.dashboard + breakdown.sim + breakdown.device + breakdown.other
              
              // Calculate segment percentages
              const dashboardPct = breakdownTotal > 0 ? (breakdown.dashboard / breakdownTotal) * 100 : 0
              const simPct = breakdownTotal > 0 ? (breakdown.sim / breakdownTotal) * 100 : 0
              const devicePct = breakdownTotal > 0 ? (breakdown.device / breakdownTotal) * 100 : 0
              const otherPct = breakdownTotal > 0 ? (breakdown.other / breakdownTotal) * 100 : 0

              return (
                <div 
                  key={monthData.month} 
                  className="flex-1 flex flex-col items-center gap-1 relative"
                  onMouseEnter={() => setHoveredMonth(monthData)}
                  onMouseLeave={() => setHoveredMonth(null)}
                >
                  {/* Amount Label */}
                  <div className={`text-xs font-bold ${isCurrentMonth ? 'text-purple-700' : 'text-gray-600'}`}>
                    {amount > 0 
                      ? amount >= 1000 
                        ? `₹${(amount / 1000).toFixed(0)}k` 
                        : `₹${amount}`
                      : '₹0'
                    }
                  </div>
                  
                  {/* Stacked Bar */}
                  <div 
                    className={`w-full rounded-t overflow-hidden flex flex-col-reverse transition-all duration-300 ${isCurrentMonth ? 'ring-2 ring-purple-400 ring-offset-1' : ''} hover:scale-105`}
                    style={{ height: `${Math.max(totalHeight, 8)}%`, minHeight: '8px' }}
                  >
                    {/* Other - Gray (bottom) */}
                    {otherPct > 0 && (
                      <div style={{ height: `${otherPct}%`, background: 'linear-gradient(to top, #6b7280, #9ca3af)' }} />
                    )}
                    {/* Device - Orange */}
                    {devicePct > 0 && (
                      <div style={{ height: `${devicePct}%`, background: 'linear-gradient(to top, #ea580c, #f97316)' }} />
                    )}
                    {/* SIM - Green */}
                    {simPct > 0 && (
                      <div style={{ height: `${simPct}%`, background: 'linear-gradient(to top, #16a34a, #22c55e)' }} />
                    )}
                    {/* Dashboard - Blue (top) */}
                    {dashboardPct > 0 && (
                      <div style={{ height: `${dashboardPct}%`, background: 'linear-gradient(to top, #2563eb, #3b82f6)' }} />
                    )}
                    {/* Default if no breakdown */}
                    {breakdownTotal === 0 && amount > 0 && (
                      <div className={`w-full h-full ${isCurrentMonth ? 'bg-gradient-to-t from-purple-600 to-purple-400' : 'bg-gradient-to-t from-gray-400 to-gray-300'}`} />
                    )}
                  </div>
                  
                  {/* Month Label */}
                  <div className={`text-xs font-medium ${isCurrentMonth ? 'text-purple-600 font-bold' : 'text-gray-600'}`}>
                    {monthData.month}
                  </div>
                </div>
              )
            })}
          </div>
          
          {/* Hover Tooltip */}
          {hoveredMonth && (
            <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 bg-gray-900 text-white text-xs px-4 py-3 rounded-xl shadow-2xl z-50 whitespace-nowrap">
              <div className="font-bold text-sm mb-2 text-center border-b border-gray-700 pb-2">
                {hoveredMonth.month} - ₹{(hoveredMonth.amount || 0).toLocaleString('en-IN')}
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded" style={{ background: 'linear-gradient(to top, #2563eb, #3b82f6)' }}></div>
                    <span className="text-blue-300">Dashboard</span>
                  </div>
                  <span className="font-bold">₹{(hoveredMonth.breakdown?.dashboard || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded" style={{ background: 'linear-gradient(to top, #16a34a, #22c55e)' }}></div>
                    <span className="text-green-300">SIM / Data</span>
                  </div>
                  <span className="font-bold">₹{(hoveredMonth.breakdown?.sim || 0).toLocaleString('en-IN')}</span>
                </div>
                <div className="flex items-center justify-between gap-6">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded" style={{ background: 'linear-gradient(to top, #ea580c, #f97316)' }}></div>
                    <span className="text-orange-300">Device</span>
                  </div>
                  <span className="font-bold">₹{(hoveredMonth.breakdown?.device || 0).toLocaleString('en-IN')}</span>
                </div>
                {(hoveredMonth.breakdown?.other || 0) > 0 && (
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded" style={{ background: 'linear-gradient(to top, #6b7280, #9ca3af)' }}></div>
                      <span className="text-gray-300">Other</span>
                    </div>
                    <span className="font-bold">₹{(hoveredMonth.breakdown?.other || 0).toLocaleString('en-IN')}</span>
                  </div>
                )}
              </div>
              <div className="text-center text-gray-400 mt-2 pt-2 border-t border-gray-700 text-xs">
                {hoveredMonth.cost} subscription{hoveredMonth.cost !== 1 ? 's' : ''} this month
              </div>
              {/* Arrow */}
              <div className="absolute top-full left-1/2 -translate-x-1/2 border-8 border-transparent border-t-gray-900"></div>
            </div>
          )}
        </div>

        {/* Total Breakdown Summary Cards */}
        <div className="grid grid-cols-4 gap-1 mb-3 p-1.5 bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg">
          <div className="text-center p-1.5 rounded bg-blue-50 border border-blue-200">
            <div className="w-3.5 h-3.5 mx-auto mb-0.5 rounded" style={{ background: 'linear-gradient(to top, #2563eb, #3b82f6)' }}></div>
            <p className="text-[10px] font-bold text-blue-700">₹{(totalBreakdown.dashboard / 1000).toFixed(0)}k</p>
            <p className="text-[8px] text-blue-500">Dashboard</p>
          </div>
          <div className="text-center p-1.5 rounded bg-green-50 border border-green-200">
            <div className="w-3.5 h-3.5 mx-auto mb-0.5 rounded" style={{ background: 'linear-gradient(to top, #16a34a, #22c55e)' }}></div>
            <p className="text-[10px] font-bold text-green-700">₹{(totalBreakdown.sim / 1000).toFixed(0)}k</p>
            <p className="text-[8px] text-green-500">SIM</p>
          </div>
          <div className="text-center p-1.5 rounded bg-orange-50 border border-orange-200">
            <div className="w-3.5 h-3.5 mx-auto mb-0.5 rounded" style={{ background: 'linear-gradient(to top, #ea580c, #f97316)' }}></div>
            <p className="text-[10px] font-bold text-orange-700">₹{(totalBreakdown.device / 1000).toFixed(0)}k</p>
            <p className="text-[8px] text-orange-500">Device</p>
          </div>
          <div className="text-center p-1.5 rounded bg-gray-100 border border-gray-200">
            <div className="w-3.5 h-3.5 mx-auto mb-0.5 rounded" style={{ background: 'linear-gradient(to top, #6b7280, #9ca3af)' }}></div>
            <p className="text-[10px] font-bold text-gray-700">₹{(totalBreakdown.other / 1000).toFixed(0)}k</p>
            <p className="text-[8px] text-gray-500">Other</p>
          </div>
        </div>

        {/* Payment Progress Bar */}
        <div className="space-y-1.5">
          <div className="flex justify-between text-xs text-gray-600 font-medium">
            <span>Payment Rate</span>
            <span className="font-bold text-purple-600">{paidPercentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-green-500 to-green-600 rounded-full transition-all duration-1000"
              style={{ width: `${paidPercentage}%` }}
            />
          </div>
        </div>

        {/* View Details */}
        <div className="mt-3 text-center">
          <span className="text-xs font-semibold text-purple-600 group-hover:text-purple-700 inline-flex items-center gap-1">
            View All Subscriptions →
          </span>
        </div>
      </div>
    </Link>
  )
}

// 🔥 COMPLETELY REDESIGNED: User Subscription Card with Month-wise PRICE (not just count)
function UserSubscriptionWithCostCard({ 
  stats,
  monthlyCosts,
  currentAmount,
  amountChange
}: { 
  stats: UserSubscriptionStats
  monthlyCosts: MonthlyCost[]
  currentAmount: number
  amountChange: number
}) {
  // 🔥 Use amount (price) instead of count for chart
  const maxAmount = Math.max(...monthlyCosts.map(m => m.amount), 1)
  
  return (
    <Link href="/home/my_subscriptions">
      <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all cursor-pointer group h-full">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-800 group-hover:text-orange-600 transition-colors">
              My Subscriptions
            </h2>
            <p className="text-xs text-gray-500">Your subscription spending trend</p>
          </div>
          <div className="p-2 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg">
            <ShoppingBag className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* 🔥 Main Stats with Total Amount */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="text-center p-2.5 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg border border-blue-200">
            <p className="text-2xl font-black text-blue-700">{stats.total}</p>
            <p className="text-xs text-blue-600 font-semibold mt-0.5">Total</p>
          </div>
          <div className="text-center p-2.5 bg-gradient-to-br from-green-50 to-green-100 rounded-lg border border-green-200">
            <p className="text-2xl font-black text-green-700">{stats.active}</p>
            <p className="text-xs text-green-600 font-semibold mt-0.5">Active</p>
          </div>
          {/* 🔥 NEW: Total Amount Spent */}
          <div className="text-center p-2.5 bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg border border-purple-200">
            <p className="text-lg font-black text-purple-700">₹{(stats.totalAmount / 1000).toFixed(1)}k</p>
            <p className="text-xs text-purple-600 font-semibold mt-0.5">Spent</p>
          </div>
        </div>

        {/* 🔥 6-Month Bar Chart with PRICE (not count) */}
        <div className="mb-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-semibold text-gray-600">Monthly Spending (₹)</p>
            {/* Current Month Badge */}
            {currentAmount > 0 && (
              <div className={`flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                amountChange >= 0 
                  ? 'bg-green-100 text-green-700' 
                  : 'bg-red-100 text-red-700'
              }`}>
                {amountChange >= 0 ? <ArrowUp className="w-3 h-3" /> : <ArrowDown className="w-3 h-3" />}
                {Math.abs(amountChange).toFixed(0)}%
              </div>
            )}
          </div>
          <div className="flex items-end justify-between gap-1 h-28">
            {monthlyCosts.map((monthData, idx) => {
              const isCurrentMonth = idx === monthlyCosts.length - 1
              const heightPercent = maxAmount > 0 ? (monthData.amount / maxAmount) * 100 : 5

              return (
                <div key={monthData.month} className="flex-1 flex flex-col items-center gap-1">
                  {/* 🔥 Show PRICE on top of bar */}
                  <div className={`text-xs font-bold ${isCurrentMonth ? 'text-orange-700' : 'text-gray-600'}`}>
                    {monthData.amount > 0 
                      ? monthData.amount >= 1000 
                        ? `₹${(monthData.amount / 1000).toFixed(1)}k` 
                        : `₹${monthData.amount}`
                      : '₹0'
                    }
                  </div>
                  <div 
                    className={`w-full rounded-t transition-all duration-500 hover:opacity-80 cursor-pointer relative group/bar ${
                      isCurrentMonth 
                        ? 'bg-gradient-to-t from-orange-600 to-orange-400' 
                        : 'bg-gradient-to-t from-gray-400 to-gray-300'
                    }`}
                    style={{ height: `${heightPercent || 5}%`, minHeight: '8px' }}
                  >
                    {/* Tooltip on hover */}
                    <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 hidden group-hover/bar:block bg-gray-900 text-white text-xs px-2 py-1 rounded whitespace-nowrap z-10">
                      {monthData.cost} subs • ₹{monthData.amount.toLocaleString('en-IN')}
                    </div>
                  </div>
                  <div className="text-xs font-medium text-gray-600">
                    {monthData.month}
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center justify-center gap-4 text-xs mb-4 pb-4 border-b border-gray-200">
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-orange-600"></div>
            <span className="font-semibold text-gray-700">Current Month</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2.5 h-2.5 rounded bg-gray-400"></div>
            <span className="font-semibold text-gray-700">Previous Months</span>
          </div>
        </div>

        {/* Secondary Stats */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <div className={`text-center p-2 rounded-lg border ${
            stats.expiringSoon > 0 
              ? 'bg-gradient-to-br from-yellow-50 to-yellow-100 border-yellow-200' 
              : 'bg-gray-50 border-gray-200'
          }`}>
            <p className={`text-xl font-black ${stats.expiringSoon > 0 ? 'text-yellow-700' : 'text-gray-400'}`}>
              {stats.expiringSoon}
            </p>
            <p className={`text-xs font-semibold ${stats.expiringSoon > 0 ? 'text-yellow-600' : 'text-gray-500'}`}>
              Expiring Soon
            </p>
          </div>
          <div className={`text-center p-2 rounded-lg border ${
            stats.expired > 0 
              ? 'bg-gradient-to-br from-red-50 to-red-100 border-red-200' 
              : 'bg-gray-50 border-gray-200'
          }`}>
            <p className={`text-xl font-black ${stats.expired > 0 ? 'text-red-700' : 'text-gray-400'}`}>
              {stats.expired}
            </p>
            <p className={`text-xs font-semibold ${stats.expired > 0 ? 'text-red-600' : 'text-gray-500'}`}>
              Expired
            </p>
          </div>
        </div>

        {/* Alert Banner */}
        {(stats.expiringSoon > 0 || stats.expired > 0) && (
          <div className={`mb-3 p-2 rounded-lg border flex items-center gap-2 ${
            stats.expired > 0 
              ? 'bg-red-50 border-red-200' 
              : 'bg-yellow-50 border-yellow-200'
          }`}>
            <Bell className={`w-3.5 h-3.5 ${stats.expired > 0 ? 'text-red-600' : 'text-yellow-600'}`} />
            <p className={`text-xs font-semibold ${stats.expired > 0 ? 'text-red-700' : 'text-yellow-700'}`}>
              {stats.expired > 0 
                ? `${stats.expired} subscription${stats.expired > 1 ? 's' : ''} expired!` 
                : `${stats.expiringSoon} expiring within 30 days`}
            </p>
          </div>
        )}

        {/* View Details */}
        <div className="text-center">
          <span className="text-xs font-semibold text-orange-600 group-hover:text-orange-700 inline-flex items-center gap-1">
            View My Subscriptions →
          </span>
        </div>
      </div>
    </Link>
  )
}

function TicketSummaryCard({ ticketStats, isAdmin }: { ticketStats: any; isAdmin: boolean }) {
  const hasTickets = ticketStats.total > 0
  
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all">
      <div className="flex items-center justify-between mb-4">
        <div>
          {/* 🔥 Show "My Tickets" for non-admin users */}
          <h2 className="text-lg font-bold text-gray-800">
            {isAdmin ? 'All Tickets' : 'My Tickets'}
          </h2>
          <p className="text-xs text-gray-500">
            {isAdmin ? 'System-wide support status' : 'Your support requests'}
          </p>
        </div>
        <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg">
          <Activity className="w-5 h-5 text-white" />
        </div>
      </div>

      {/* 🔥 Show chart only if there are tickets, otherwise show empty state */}
      {hasTickets ? (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
          <div className="relative w-32 h-32 lg:w-40 lg:h-40">
            <svg className="absolute inset-0 w-full h-full transform -rotate-90" viewBox="0 0 160 160">
              {(() => {
                const total = ticketStats.total || 1
                const radius = 70
                const cx = 80
                const cy = 80
                
                let currentAngle = 0
                
                const createSlice = (value: number, color: string, startAngle: number) => {
                  const percentage = value / total
                  const angle = percentage * 360
                  const endAngle = startAngle + angle
                  
                  const startRad = (startAngle - 90) * Math.PI / 180
                  const endRad = (endAngle - 90) * Math.PI / 180
                  
                  const x1 = cx + radius * Math.cos(startRad)
                  const y1 = cy + radius * Math.sin(startRad)
                  const x2 = cx + radius * Math.cos(endRad)
                  const y2 = cy + radius * Math.sin(endRad)
                  
                  const largeArc = angle > 180 ? 1 : 0
                  
                  return value > 0 ? (
                    <path
                      key={startAngle}
                      d={`M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`}
                      fill={color}
                      stroke="white"
                      strokeWidth="2"
                    />
                  ) : null
                }
                
                const slices = []
                
                if (ticketStats.open > 0) {
                  slices.push(createSlice(ticketStats.open, '#3b82f6', currentAngle))
                  currentAngle += (ticketStats.open / total) * 360
                }
                
                if (ticketStats.inProgress > 0) {
                  slices.push(createSlice(ticketStats.inProgress, '#eab308', currentAngle))
                  currentAngle += (ticketStats.inProgress / total) * 360
                }
                
                if (ticketStats.resolved > 0) {
                  slices.push(createSlice(ticketStats.resolved, '#22c55e', currentAngle))
                  currentAngle += (ticketStats.resolved / total) * 360
                }
                
                if (ticketStats.closed > 0) {
                  slices.push(createSlice(ticketStats.closed, '#6b7280', currentAngle))
                }
                
                return slices
              })()}
              
              <circle cx="80" cy="80" r="45" fill="white" />
            </svg>
            
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <p className="text-2xl lg:text-3xl font-bold text-gray-800">{ticketStats.total}</p>
              <p className="text-xs text-gray-500 font-medium">Total</p>
            </div>
          </div>

          <div className="space-y-2 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm bg-blue-500"></div>
              <div className="flex-1">
                <p className="text-xs text-gray-500">Open</p>
                <p className="text-lg font-bold text-gray-800">{ticketStats.open}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm bg-yellow-500"></div>
              <div className="flex-1">
                <p className="text-xs text-gray-500">In Progress</p>
                <p className="text-lg font-bold text-gray-800">{ticketStats.inProgress}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm bg-green-500"></div>
              <div className="flex-1">
                <p className="text-xs text-gray-500">Resolved</p>
                <p className="text-lg font-bold text-gray-800">{ticketStats.resolved}</p>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 rounded-sm bg-gray-500"></div>
              <div className="flex-1">
                <p className="text-xs text-gray-500">Closed</p>
                <p className="text-lg font-bold text-gray-800">{ticketStats.closed}</p>
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* 🔥 Empty State when 0 tickets */
        <div className="flex flex-col items-center justify-center py-8">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mb-4">
            <Activity className="w-10 h-10 text-gray-400" />
          </div>
          <p className="text-3xl font-black text-gray-800 mb-1">0</p>
          <p className="text-sm text-gray-500 mb-4">No tickets raised yet</p>
          
          {/* Stats row showing all zeros */}
          <div className="grid grid-cols-4 gap-3 w-full">
            <div className="text-center p-2 bg-blue-50 rounded-lg">
              <p className="text-lg font-bold text-blue-600">0</p>
              <p className="text-xs text-blue-500">Open</p>
            </div>
            <div className="text-center p-2 bg-yellow-50 rounded-lg">
              <p className="text-lg font-bold text-yellow-600">0</p>
              <p className="text-xs text-yellow-500">Progress</p>
            </div>
            <div className="text-center p-2 bg-green-50 rounded-lg">
              <p className="text-lg font-bold text-green-600">0</p>
              <p className="text-xs text-green-500">Resolved</p>
            </div>
            <div className="text-center p-2 bg-gray-50 rounded-lg">
              <p className="text-lg font-bold text-gray-600">0</p>
              <p className="text-xs text-gray-500">Closed</p>
            </div>
          </div>
        </div>
      )}

      <Link href="/home/Ticket">
        <button className="w-full mt-4 p-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold text-sm hover:shadow-lg transition-all hover:scale-105">
          {hasTickets 
            ? (isAdmin ? 'View All Tickets →' : 'View My Tickets →')
            : 'Raise New Ticket →'
          }
        </button>
      </Link>
    </div>
  )
}