'use client'

import { useState, useEffect } from 'react'
import { WifiOff, Download, Search, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

interface Device {
  id: number
  imei: string
  deviceName: string
  deviceAlias: string
  customerName: string
  rssi: number | null
  lastSeen: string
  status: string
}

interface AuthUser {
  id: number
  name: string
  email: string
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SUB_ADMIN' | 'ORGANIZATION' | 'VENDOR' | 'END_USER'
  organizationId?: number | null
  vendorId?: number | null
}

export default function OfflineDevicesPage() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null)
  const [authLoading, setAuthLoading] = useState(true)
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const itemsPerPage = 10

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

  useEffect(() => {
    if (currentUser) {
      fetchOfflineDevices()
      const interval = setInterval(fetchOfflineDevices, 10000)
      return () => clearInterval(interval)
    }
  }, [currentUser])

  const fetchOfflineDevices = async () => {
    if (!currentUser) return

    try {
      // 🔥 Send userId and userRole to backend for RBAC filtering
      const url = new URL('http://localhost:3000/api/devices/offline-devices',)
      url.searchParams.append('userId', currentUser.id.toString())
      url.searchParams.append('userRole', currentUser.role)

      const res = await fetch(url.toString(), {
        cache: 'no-store',
         credentials: 'include',
      })
      const data = await res.json()
      
      if (data.success) {
        setDevices(data.devices || [])
        console.log(`✅ Loaded ${data.devices?.length || 0} offline devices for ${currentUser.role}`)
      } else {
        console.error('Failed to fetch offline devices:', data.error)
        setDevices([])
      }
    } catch (error) {
      console.error('Failed to fetch offline devices:', error)
      setDevices([])
    } finally {
      setLoading(false)
    }
  }

  const filteredDevices = devices.filter(device =>
    device.imei?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    device.deviceName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    device.deviceAlias?.toLowerCase().includes(searchTerm.toLowerCase()) ||
    device.customerName?.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const totalPages = Math.ceil(filteredDevices.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const paginatedDevices = filteredDevices.slice(startIndex, startIndex + itemsPerPage)

  const handleExport = () => {
    const csvContent = [
      ['IMEI No', 'Device Name', 'Device Alias', 'Customer Name', 'RSSI', 'Date Time', 'Status'],
      ...filteredDevices.map(device => [
        device.imei,
        device.deviceName,
        device.deviceAlias,
        device.customerName,
        device.rssi || '',
        device.lastSeen,
        device.status
      ])
    ]
      .map(row => row.join(','))
      .join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = window.URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `offline-devices-${new Date().toISOString().split('T')[0]}.csv`
    a.click()
  }

  if (authLoading) {
    return (
      <div>
        <style dangerouslySetInnerHTML={{
          __html: `
            @keyframes spin {
              to { transform: rotate(360deg); }
            }
          `
        }} />
        <div style={{ 
          minHeight: '100vh', 
          display: 'flex', 
          alignItems: 'center', 
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #e2ababff 0%, #b68181ff 100%)'
        }}>
          <div style={{ textAlign: 'center' }}>
            <div style={{
              width: '50px',
              height: '50px',
              border: '4px solid #f3f4f6',
              borderTop: '4px solid #ef4444',
              borderRadius: '50%',
              margin: '0 auto 20px',
              animation: 'spin 1s linear infinite'
            }} />
            <p style={{ color: 'white', fontSize: '16px' }}>Loading...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!currentUser) {
    return (
      <div style={{ 
        minHeight: '100vh', 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #e2ababff 0%, #b68181ff 100%)'
      }}>
        <div style={{ 
          background: 'white', 
          padding: '2rem', 
          borderRadius: '1rem',
          boxShadow: '0 10px 30px rgba(0,0,0,0.2)'
        }}>
          <p style={{ color: '#ef4444', fontSize: '18px', fontWeight: '600' }}>
            Unauthorized - Please login
          </p>
        </div>
      </div>
    )
  }

  return (
    <div>
      <style dangerouslySetInnerHTML={{
        __html: `
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `
      }} />
      <div style={{
        minHeight: '100vh',
        background: 'linear-gradient(135deg, #e2ababff 0%, #b68181ff 100%)',
        padding: '30px'
      }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto' }}>
        {/* Header */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          padding: '25px 30px',
          marginBottom: '25px',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
              <Link href="/home/overview">
                <button style={{
                  padding: '10px',
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  border: 'none',
                  borderRadius: '10px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center'
                }}>
                  <ArrowLeft style={{ width: '20px', height: '20px', color: 'white' }} />
                </button>
              </Link>
              <div>
                <h1 style={{
                  fontSize: '28px',
                  fontWeight: '700',
                  background: 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  marginBottom: '5px'
                }}>
                  🔴 Offline Devices
                </h1>
                <p style={{ fontSize: '14px', color: '#666' }}>
                  Total: {filteredDevices.length} inactive devices
                </p>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '15px' }}>
              {/* Search */}
              <div style={{ position: 'relative' }}>
                <input
                  type="text"
                  placeholder="Search..."
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value)
                    setCurrentPage(1)
                  }}
                  style={{
                    width: '300px',
                    padding: '12px 40px 12px 15px',
                    border: '2px solid #e0e0e0',
                    borderRadius: '10px',
                    fontSize: '14px',
                    outline: 'none',
                    transition: 'all 0.3s ease'
                  }}
                  onFocus={(e) => e.currentTarget.style.borderColor = '#ef4444'}
                  onBlur={(e) => e.currentTarget.style.borderColor = '#e0e0e0'}
                />
                <Search style={{
                  position: 'absolute',
                  right: '12px',
                  top: '50%',
                  transform: 'translateY(-50%)',
                  width: '20px',
                  height: '20px',
                  color: '#999'
                }} />
              </div>

              {/* Export Button */}
              <button
                onClick={handleExport}
                style={{
                  padding: '12px 25px',
                  background: 'linear-gradient(135deg, #0891b2 0%, #0e7490 100%)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '10px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  boxShadow: '0 5px 15px rgba(8, 145, 178, 0.3)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => e.currentTarget.style.transform = 'translateY(-2px)'}
                onMouseOut={(e) => e.currentTarget.style.transform = 'translateY(0)'}
              >
                <Download style={{ width: '18px', height: '18px' }} />
                Export Data
              </button>
            </div>
          </div>
        </div>

        {/* Table */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          overflow: 'hidden',
          boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
        }}>
          {loading ? (
            <div style={{ padding: '60px', textAlign: 'center' }}>
              <div style={{
                width: '50px',
                height: '50px',
                border: '4px solid #f3f4f6',
                borderTop: '4px solid #ef4444',
                borderRadius: '50%',
                margin: '0 auto 20px',
                animation: 'spin 1s linear infinite'
              }} />
              <p style={{ color: '#999', fontSize: '16px' }}>Loading offline devices...</p>
            </div>
          ) : (
            <div>
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: '#1f2937', color: 'white' }}>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>IMEI No</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Device Name</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Device Alias</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Customer Name</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>RSSI</th>
                      <th style={{ padding: '18px', textAlign: 'left', fontSize: '14px', fontWeight: '600' }}>Date Time</th>
                      <th style={{ padding: '18px', textAlign: 'center', fontSize: '14px', fontWeight: '600' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedDevices.length === 0 ? (
                      <tr>
                        <td colSpan={7} style={{ padding: '60px', textAlign: 'center', color: '#999', fontSize: '16px' }}>
                          {searchTerm ? 'No matching offline devices found' : 'No offline devices found'}
                        </td>
                      </tr>
                    ) : (
                      paginatedDevices.map((device) => (
                        <tr
                          key={device.id}
                          style={{
                            borderBottom: '1px solid #f0f0f0',
                            transition: 'background 0.2s ease'
                          }}
                          onMouseOver={(e) => e.currentTarget.style.background = '#fef2f2'}
                          onMouseOut={(e) => e.currentTarget.style.background = 'transparent'}
                        >
                          <td style={{ padding: '18px', fontSize: '14px', fontWeight: '500' }}>{device.imei}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{device.deviceName}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{device.deviceAlias}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{device.customerName}</td>
                          <td style={{ padding: '18px', fontSize: '14px', fontWeight: '600' }}>{device.rssi || '-'}</td>
                          <td style={{ padding: '18px', fontSize: '14px' }}>{device.lastSeen || '-'}</td>
                          <td style={{ padding: '18px', textAlign: 'center' }}>
                            <span style={{
                              padding: '6px 16px',
                              background: 'linear-gradient(135deg, #fecaca 0%, #fca5a5 100%)',
                              color: '#991b1b',
                              borderRadius: '20px',
                              fontSize: '13px',
                              fontWeight: '600',
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '6px'
                            }}>
                              <WifiOff style={{ width: '14px', height: '14px' }} />
                              Inactive
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              {filteredDevices.length > 0 && (
                <div style={{
                  padding: '20px 30px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  borderTop: '1px solid #f0f0f0'
                }}>
                  <p style={{ fontSize: '14px', color: '#666' }}>
                    {startIndex + 1}–{Math.min(startIndex + itemsPerPage, filteredDevices.length)} of {filteredDevices.length}
                  </p>

                  <div style={{ display: 'flex', gap: '10px' }}>
                    <button
                      onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
                      disabled={currentPage === 1}
                      style={{
                        padding: '8px 16px',
                        background: currentPage === 1 ? '#f3f4f6' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                        color: currentPage === 1 ? '#9ca3af' : 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      Previous
                    </button>

                    <button
                      onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
                      disabled={currentPage === totalPages}
                      style={{
                        padding: '8px 16px',
                        background: currentPage === totalPages ? '#f3f4f6' : 'linear-gradient(135deg, #ef4444 0%, #dc2626 100%)',
                        color: currentPage === totalPages ? '#9ca3af' : 'white',
                        border: 'none',
                        borderRadius: '8px',
                        fontSize: '14px',
                        fontWeight: '600',
                        cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                        transition: 'all 0.3s ease'
                      }}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
     </div>
  )
}