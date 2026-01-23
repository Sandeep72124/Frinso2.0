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
  DollarSign,
  Calendar,
  CheckCircle,
  Clock,
  AlertCircle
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
      
      // Add RBAC parameters
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      
      // Add region filters
      if (regionFilter.state) params.append('state', regionFilter.state)
      if (regionFilter.city) params.append('city', regionFilter.city)
      if (regionFilter.area) params.append('area', regionFilter.area)

      const queryString = params.toString()
      const apiUrl = `http://localhost:3000/api/overview?${queryString}`

      const [overviewRes, usersRes, provisionsRes, subscriptionRes] = await Promise.all([
        fetch(apiUrl, { cache: 'no-store' }),
        fetch(`http://localhost:3000/api/users?${params.toString()}`, { cache: 'no-store' }),
        fetch(`http://localhost:3000/api/device-provisions?${params.toString()}`, { cache: 'no-store' }),
        fetch(`http://localhost:3000/api/subscriptions?stats=true&${params.toString()}`, { cache: 'no-store' })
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
    } catch (error) {
      console.error('Failed to fetch stats:', error)
    }
  }

  const fetchTicketStats = async () => {
    if (!currentUser) return

    try {
      const params = new URLSearchParams()
      params.append('userId', currentUser.id.toString())
      params.append('userRole', currentUser.role)
      params.append('stats', 'true')
      
      const res = await fetch(`http://localhost:3000/api/tickets?${params.toString()}`, { cache: 'no-store' })
      const data = await res.json()
      
      if (data.success) {
        setTicketStats({
          total: data.total || 0,
          open: data.open || 0,
          inProgress: data.inProgress || 0,
          resolved: data.resolved || 0,
          closed: data.closed || 0
        })
      }
    } catch (error) {
      console.error('Failed to fetch ticket stats:', error)
    }
  }

  useEffect(() => {
    if (currentUser) {
      fetchStats()
      fetchTicketStats()
      const i = setInterval(() => {
        fetchStats()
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

  // Calculate totals for subscription
  const totalSubscriptions = subscriptionStats.organization.total + 
                            subscriptionStats.vendor.total + 
                            subscriptionStats.device.total
  const totalPaid = subscriptionStats.organization.paid + 
                    subscriptionStats.vendor.paid + 
                    subscriptionStats.device.paid
  const totalOutstanding = subscriptionStats.organization.outstanding + 
                          subscriptionStats.vendor.outstanding + 
                          subscriptionStats.device.outstanding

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
      {/* Inline Animations */}
      <style jsx>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @keyframes scaleIn {
          from { opacity: 0; transform: scale(0.95); }
          to { opacity: 1; transform: scale(1); }
        }
        @keyframes shimmer {
          0% { background-position: -1000px 0; }
          100% { background-position: 1000px 0; }
        }
        .animate-fadeInUp { animation: fadeInUp 0.5s ease-out; }
        .animate-scaleIn { animation: scaleIn 0.4s ease-out; }
        .shimmer {
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
          background-size: 1000px 100%;
          animation: shimmer 2s infinite;
        }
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

          {/* Region Filter Button - Responsive */}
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

            {/* Filter Dropdown - Responsive */}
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
                  {/* State Selection */}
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

                  {/* City Selection */}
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

                  {/* Area Selection */}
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

                  {/* Clear Filter */}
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

        {/* Active Filter Display */}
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

      {/* Stats Cards - Conditionally Rendered Based on Role */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7 gap-3 lg:gap-4 animate-fadeInUp">
        {/* Show Organizations, Vendors, Users, Provisions only for ADMIN roles */}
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
          

        {/* Always show device-related cards (Total, Online, Offline) */}
        {isAdminRole(currentUser.role) && (
        <Link href="/home/online-devices">
          <CompactStatCard
            title="Total Devices"
            value={stats.devices}
            icon={Cpu}
            gradient="from-amber-500 to-amber-600"
          />
        </Link>)}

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

      {/* Charts Grid - Responsive */}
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
            {/* Chart */}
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

            {/* Stats */}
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

        {/* Enhanced Subscription Overview - Vertical Bar Graph */}
        <SubscriptionOverviewCard 
          stats={subscriptionStats}
          total={totalSubscriptions}
          paid={totalPaid}
          outstanding={totalOutstanding}
        />

        {/* Device Analytics - Line Graph */}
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

          {/* Line Graph */}
          <div className="relative h-56">
            <svg className="w-full h-full" viewBox="0 0 500 220" preserveAspectRatio="xMidYMid meet">
              {/* Grid Lines */}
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
              
              {/* Y-axis */}
              <line x1="50" y1="20" x2="50" y2="190" stroke="#374151" strokeWidth="2" />
              
              {/* X-axis */}
              <line x1="50" y1="190" x2="490" y2="190" stroke="#374151" strokeWidth="2" />

              {/* Y-axis Labels */}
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

              {/* Data Points and Lines */}
              {(() => {
                const dataPoints = [
                  { label: 'Total', value: stats.devices, color: '#3b82f6', bgColor: '#eff6ff' },
                  { label: 'Online', value: stats.onlineDevices, color: '#10b981', bgColor: '#f0fdf4' },
                  { label: 'Offline', value: stats.offlineDevices, color: '#ef4444', bgColor: '#fef2f2' }
                ]
                
                const maxValue = stats.devices || 1
                const points = dataPoints.map((point, idx) => {
                  const x = 140 + idx * 120
                  const y = 190 - (point.value / maxValue) * 150
                  return { ...point, x, y }
                })

                return (
                  <>
                    {/* Connecting Lines with gradient */}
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
                    
                    {/* Data Points */}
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
                          className="transition-all hover:opacity-100"
                        />
                        {/* Hover circle */}
                        <circle
                          cx={point.x}
                          cy={point.y}
                          r="10"
                          fill="none"
                          stroke={point.color}
                          strokeWidth="1"
                          opacity="0.2"
                        />
                        {/* Value label */}
                        <text
                          x={point.x}
                          y={point.y - 18}
                          fontSize="13"
                          fontWeight="bold"
                          fill={point.color}
                          textAnchor="middle"
                          className="pointer-events-none"
                        >
                          {point.value}
                        </text>
                      </g>
                    ))}

                    {/* X-axis Labels with icons */}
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

          {/* Analytics Summary */}
          <div className="grid grid-cols-3 gap-3 mt-6 pt-4 border-t border-gray-200">
            <div className="text-center p-3 bg-blue-50 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div>
               <Link href="/home/Device_Provision"> <p className="text-xs font-semibold text-gray-600">Total</p></Link>
              </div>
              <p className="text-lg font-bold text-blue-700">{stats.devices}</p>
            </div>
            <div className="text-center p-3 bg-green-50 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-green-500"></div>
             <Link  href="/home/online-devices"> <p className="text-xs font-semibold text-gray-600">Online</p></Link>
              </div>
              <p className="text-lg font-bold text-green-700">{stats.onlineDevices}</p>
            </div>
            <div className="text-center p-3 bg-red-50 rounded-lg hover:shadow-md transition-all cursor-pointer">
              <div className="flex items-center justify-center gap-1.5 mb-2">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div>
              <Link href="/home/offline-devices" ><p className="text-xs font-semibold text-gray-600">Offline</p></Link>
              </div>
              <p className="text-lg font-bold text-red-700">{stats.offlineDevices}</p>
            </div>
          </div>
        </div>

        {/* Ticket Summary */}
        <TicketSummaryCard ticketStats={ticketStats} />
      </div>
      
    </div>
  )
}

/* Compact Stat Card */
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

/* Enhanced Subscription Overview Card with Vertical Bar Graph */
function SubscriptionOverviewCard({ 
  stats, 
  total, 
  paid, 
  outstanding 
}: { 
  stats: SubscriptionStats
  total: number
  paid: number
  outstanding: number
}) {
  const paidPercentage = total > 0 ? (paid / total) * 100 : 0

  return (
    <Link href="/home/Subscription">
      <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all cursor-pointer group h-full">
        <div className="flex items-center justify-between mb-5">
          <div>
            <h2 className="text-lg font-bold text-gray-800 group-hover:text-purple-600 transition-colors">
              Subscriptions
            </h2>
            <p className="text-xs text-gray-500">Payment breakdown</p>
          </div>
          <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg group-hover:scale-110 transition-transform">
            <CreditCard className="w-5 h-5 text-white" />
          </div>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="text-center p-2 bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg">
            <p className="text-xl font-extrabold text-blue-700">{total}</p>
            <p className="text-xs text-blue-600 font-semibold mt-0.5">Total</p>
          </div>
          <div className="text-center p-2 bg-gradient-to-br from-green-50 to-green-100 rounded-lg">
            <p className="text-xl font-extrabold text-green-700">{paid}</p>
            <p className="text-xs text-green-600 font-semibold mt-0.5">Paid</p>
          </div>
          <div className="text-center p-2 bg-gradient-to-br from-red-50 to-red-100 rounded-lg">
            <p className="text-xl font-extrabold text-red-700">{outstanding}</p>
            <p className="text-xs text-red-600 font-semibold mt-0.5">Due</p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="space-y-2">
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
        <div className="mt-4 text-center">
          <span className="text-xs font-semibold text-purple-600 group-hover:text-purple-700 inline-flex items-center gap-1">
            View Details →
          </span>
        </div>
      </div>
    </Link>
  )
}

/* Ticket Summary Card */
function TicketSummaryCard({ ticketStats }: any) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-md p-5 animate-scaleIn hover:shadow-xl transition-all">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-lg font-bold text-gray-800">Tickets</h2>
          <p className="text-xs text-gray-500">Support status</p>
        </div>
        <div className="p-2 bg-gradient-to-br from-red-500 to-red-600 rounded-lg">
          <Activity className="w-5 h-5 text-white" />
        </div>
      </div>

      <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
        {/* Pie Chart */}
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

        {/* Legend */}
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

      <Link href="/home/Ticket">
        <button className="w-full mt-4 p-2 bg-gradient-to-r from-red-500 to-red-600 text-white rounded-lg font-semibold text-sm hover:shadow-lg transition-all hover:scale-105">
          View All Tickets →
        </button>
      </Link>
    </div>
  )
}