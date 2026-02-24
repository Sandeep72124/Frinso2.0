'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'

interface Device {
  id: number
  imeiNumber: string
  deviceName: string
  deviceAlias: string
  template?: {
    name: string
    sensors: Array<{
      tagName: string
      unit: string
      type?: string
    }>
  }
}

interface UserInfo {
  id: number
  name: string
  email: string
  role: string
  organizationId?: number | null
  vendorId?: number | null
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

export default function MeterReadingReportPage() {
  const router = useRouter()

  // 🔥 Current User State
  const [currentUser, setCurrentUser] = useState<UserInfo | null>(null)

  const [reportFormat, setReportFormat] = useState('')
  const [method, setMethod] = useState('')
  const [reportHeader, setReportHeader] = useState('')

  // For Manual method
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')

  // For Auto-Generated method
  const [reportDay, setReportDay] = useState('')
  const [reportTime, setReportTime] = useState('')
  const [email, setEmail] = useState('')

  const [devices, setDevices] = useState<Device[]>([])
  const [selectedDevices, setSelectedDevices] = useState<number[]>([])
  const [searchDevice, setSearchDevice] = useState('')
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false)
  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  const deviceDropdownRef = useRef<HTMLDivElement>(null)

  const daysOfWeek = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ]

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (deviceDropdownRef.current && !deviceDropdownRef.current.contains(e.target as Node)) {
        setShowDeviceDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  // 🔥 Fetch current user on mount
  useEffect(() => {
    fetchCurrentUser()
    fetchDevices()
  }, [])

  // 🔥 Auto-fill email when user is loaded
  useEffect(() => {
    if (currentUser && !email) {
      setEmail(currentUser.email)
    }
  }, [currentUser])

  async function fetchCurrentUser() {
    try {
      const res = await fetch('http://localhost:3000/api/auth/me', {
        credentials: 'include',
      })
      const data = await res.json()
      
      if (data.success && data.user) {
        setCurrentUser(data.user)
        localStorage.setItem('user', JSON.stringify(data.user))
      } else {
        // Fallback to localStorage
        const cached = localStorage.getItem('user')
        if (cached) {
          setCurrentUser(JSON.parse(cached))
        }
      }
    } catch (error) {
      console.error('Failed to fetch user:', error)
      const cached = localStorage.getItem('user')
      if (cached) {
        setCurrentUser(JSON.parse(cached))
      }
    }
  }

  async function fetchDevices() {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions', {
        credentials: 'include',
      })
      const data = await res.json()
      setDevices(data.devices || [])
    } catch (error) {
      console.error('Failed to fetch devices:', error)
    }
  }

  const filteredDevices = devices.filter((d) =>
    d.deviceName.toLowerCase().includes(searchDevice.toLowerCase()) ||
    d.imeiNumber.toLowerCase().includes(searchDevice.toLowerCase())
  )

  const handleDeviceToggle = (deviceId: number) => {
    if (selectedDevices.includes(deviceId)) {
      setSelectedDevices(selectedDevices.filter((id) => id !== deviceId))
    } else {
      setSelectedDevices([...selectedDevices, deviceId])
    }
  }

  const handleSelectAllDevices = () => {
    if (selectedDevices.length === devices.length && devices.length > 0) {
      setSelectedDevices([])
    } else {
      setSelectedDevices(devices.map((d) => d.id))
    }
  }

  const handleReset = () => {
    setReportFormat('')
    setMethod('')
    setReportHeader('')
    setStartDate('')
    setEndDate('')
    setReportDay('')
    setReportTime('')
    setEmail(currentUser?.email || '')
    setSelectedDevices([])
    setSearchDevice('')
  }

  const handleSubmit = async () => {
    // Validation
    if (!reportFormat) {
      showToast('Please select report format', 'error')
      return
    }

    if (!method) {
      showToast('Please select method', 'error')
      return
    }

    if (!reportHeader) {
      showToast('Please enter report header', 'error')
      return
    }

    if (method === 'Manual') {
      if (!startDate || !endDate) {
        showToast('Please select start and end dates', 'error')
        return
      }
    }

    if (method === 'Auto-Generated') {
      if (!reportDay) {
        showToast('Please select report day', 'error')
        return
      }

      if (!reportTime) {
        showToast('Please select report time', 'error')
        return
      }

      if (!email) {
        showToast('Please enter email address', 'error')
        return
      }
    }

    if (selectedDevices.length === 0) {
      showToast('Please select at least one device', 'error')
      return
    }

    setLoading(true)

    try {
      if (method === 'Manual') {
        // 🔥 MANUAL - IMMEDIATE DOWNLOAD
        const res = await fetch('http://localhost:3000/api/report/meter-reading', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reportHeader,
            reportFormat,
            method: 'Manual',
            startDate,
            endDate,
            deviceIds: selectedDevices,
          }),
        })

        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Failed to generate report')
        }

        const blob = await res.blob()
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `${reportHeader}_${new Date().toISOString().split('T')[0]}.${
          reportFormat === 'PDF' ? 'pdf' : 'xlsx'
        }`
        a.click()

        showToast('✅ Report downloaded successfully!', 'success')
      } else {
        // 🔥 AUTO-GENERATED - SCHEDULE (FIXED - Pass userId)
        const res = await fetch('http://localhost:3000/api/report/meter-reading', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reportHeader,
            reportFormat,
            method: 'Auto-Generated',
            reportDay,
            reportTime,
            email,
            deviceIds: selectedDevices,
            // 🔥 RBAC Fields - Pass current user info
            userId: currentUser?.id,
            organizationId: currentUser?.organizationId,
            vendorId: currentUser?.vendorId,
          }),
        })

        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Failed to schedule report')
        }

        const result = await res.json()
        showToast(`✅ Report scheduled for ${reportDay} at ${reportTime}!`, 'success')
        
        // Reset form after successful schedule
        handleReset()
      }
    } catch (error: any) {
      showToast(error.message || 'Failed to process request', 'error')
    } finally {
      setLoading(false)
    }
  }

  // Get selected devices details
  const selectedDevicesDetails = devices.filter((d) => selectedDevices.includes(d.id))
  
  // Get all unique sensors from selected devices
  const allSensors = new Set<string>()
  selectedDevicesDetails.forEach((device) => {
    if (device.template?.sensors) {
      device.template.sensors.forEach((sensor) => {
        allSensors.add(`${sensor.tagName} (${sensor.unit || 'unit'})`)
      })
    }
  })

  return (
    <div style={{ padding: '2rem', backgroundColor: '#f9fafb', minHeight: '100vh' }}>
      {/* Toast */}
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
            boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            fontSize: '0.9375rem',
            fontWeight: '500',
            animation: 'slideInRight 0.4s ease-out',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>{toast.type === 'success' ? '✓' : '✕'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      <style>
        {`
          @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
        `}
      </style>

      {/* Back Button */}
      <button
        onClick={() => router.back()}
        style={{
          marginBottom: '2rem',
          padding: '0.75rem 1.5rem',
          backgroundColor: 'white',
          border: '1px solid #e5e7eb',
          borderRadius: '0.5rem',
          cursor: 'pointer',
          fontSize: '0.875rem',
          fontWeight: '500',
          display: 'flex',
          alignItems: 'center',
          gap: '0.5rem',
        }}
      >
        ← Back
      </button>

      {/* Main Card */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '1rem',
          padding: '2rem',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: '700',
              color: '#111827',
            }}
          >
            📊 Meter Reading Data Report Config
          </h1>
          
          {/* 🔥 Show current user info */}
          {currentUser && (
            <div style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '0.75rem',
              padding: '0.5rem 1rem',
              backgroundColor: '#f3f4f6',
              borderRadius: '0.5rem',
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                backgroundColor: '#667eea',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: '600',
                fontSize: '0.875rem',
              }}>
                {currentUser.name?.charAt(0).toUpperCase()}
              </div>
              <div>
                <p style={{ margin: 0, fontSize: '0.875rem', fontWeight: '600', color: '#111827' }}>
                  {currentUser.name}
                </p>
                <p style={{ margin: 0, fontSize: '0.75rem', color: '#6b7280' }}>
                  {currentUser.role.replace(/_/g, ' ')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Top Row: Format, Method, Header */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(3, 1fr)',
            gap: '1.5rem',
            marginBottom: '2rem',
          }}
        >
          {/* Report Format */}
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
              Select Report Format
            </label>
            <select
              value={reportFormat}
              onChange={(e) => setReportFormat(e.target.value)}
              style={{
                width: '100%',
                padding: '0.625rem 1rem',
                borderRadius: '0.375rem',
                border: '1px solid #d1d5db',
                fontSize: '0.875rem',
                outline: 'none',
                color: reportFormat ? '#111827' : '#9ca3af',
                backgroundColor: 'white',
              }}
            >
              <option value="">Select Report Format</option>
              <option value="Excel">Excel</option>
              <option value="PDF">PDF</option>
            </select>
          </div>

          {/* Method */}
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
              Method
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              style={{
                width: '100%',
                padding: '0.625rem 1rem',
                borderRadius: '0.375rem',
                border: '1px solid #d1d5db',
                fontSize: '0.875rem',
                outline: 'none',
                color: method ? '#111827' : '#9ca3af',
                backgroundColor: 'white',
              }}
            >
              <option value="">Select Method</option>
              <option value="Manual">Manual</option>
              <option value="Auto-Generated">Auto-Generated</option>
            </select>
          </div>

          {/* Report Header */}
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
              Report Header
            </label>
            <input
              type="text"
              placeholder="Report Header"
              value={reportHeader}
              onChange={(e) => setReportHeader(e.target.value)}
              style={{
                width: '100%',
                padding: '0.625rem 1rem',
                borderRadius: '0.375rem',
                border: '1px solid #d1d5db',
                fontSize: '0.875rem',
                outline: 'none',
                backgroundColor: 'white',
              }}
            />
          </div>
        </div>

        {/* Conditional Row: Manual (Start/End Date) OR Auto-Generated (Day/Time/Email) */}
        {method === 'Manual' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: '1.5rem',
              marginBottom: '2rem',
            }}
          >
            {/* Start Date */}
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
                Start Date
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                }}
              />
            </div>

            {/* End Date */}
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
                End Date
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                }}
              />
            </div>
          </div>
        )}

        {method === 'Auto-Generated' && (
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: '1.5rem',
              marginBottom: '2rem',
            }}
          >
            {/* Report Received On */}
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
                Report Received On
              </label>
              <select
                value={reportDay}
                onChange={(e) => setReportDay(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  fontSize: '0.875rem',
                  outline: 'none',
                  color: reportDay ? '#111827' : '#9ca3af',
                  backgroundColor: 'white',
                }}
              >
                <option value="">Select Days</option>
                {daysOfWeek.map((day) => (
                  <option key={day} value={day}>
                    {day}
                  </option>
                ))}
              </select>
            </div>

            {/* Received Time */}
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
                Received Time
              </label>
              <input
                type="time"
                value={reportTime}
                onChange={(e) => setReportTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                }}
              />
            </div>

            {/* Email */}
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
                Email
              </label>
              <input
                type="email"
                placeholder="Email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.625rem 1rem',
                  borderRadius: '0.375rem',
                  border: '1px solid #d1d5db',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                }}
              />
            </div>
          </div>
        )}

        {/* Select Devices */}
        <div ref={deviceDropdownRef} style={{ marginBottom: '2rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '500',
              color: '#374151',
              marginBottom: '0.5rem',
            }}
          >
            Select Devices
          </label>
          <div style={{ position: 'relative', maxWidth: '520px' }}>
            <button
              onClick={() => setShowDeviceDropdown(!showDeviceDropdown)}
              style={{
                width: '100%',
                padding: '0.625rem 1rem',
                borderRadius: '0.375rem',
                border: '1px solid #d1d5db',
                fontSize: '0.875rem',
                outline: 'none',
                backgroundColor: 'white',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <span style={{ color: selectedDevices.length > 0 ? '#111827' : '#9ca3af' }}>
                {selectedDevices.length > 0
                  ? `${selectedDevices.length} device(s) selected`
                  : 'Select Devices'}
              </span>
              <span>▼</span>
            </button>

            {showDeviceDropdown && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '0.5rem',
                  backgroundColor: 'white',
                  border: '1px solid #d1d5db',
                  borderRadius: '0.5rem',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                  zIndex: 9999,
                  maxHeight: '300px',
                  overflowY: 'auto',
                }}
              >
                {/* Search */}
                <div style={{ padding: '1rem', borderBottom: '1px solid #e5e7eb' }}>
                  <input
                    type="text"
                    placeholder="Search devices..."
                    value={searchDevice}
                    onChange={(e) => setSearchDevice(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.5rem',
                      border: '1px solid #d1d5db',
                      borderRadius: '0.375rem',
                      fontSize: '0.875rem',
                      outline: 'none',
                    }}
                  />
                </div>

                {/* Select All */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.75rem 1rem',
                    cursor: 'pointer',
                    borderBottom: '1px solid #e5e7eb',
                    backgroundColor: '#f9fafb',
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedDevices.length === devices.length && devices.length > 0}
                    onChange={handleSelectAllDevices}
                    style={{
                      width: '1rem',
                      height: '1rem',
                      cursor: 'pointer',
                      accentColor: '#10b981',
                    }}
                  />
                  <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#111827' }}>
                    Select All Devices
                  </span>
                </label>

                {/* Device List */}
                <div>
                  {filteredDevices.length > 0 ? (
                    filteredDevices.map((device) => (
                      <label
                        key={device.id}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.75rem 1rem',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s ease',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f3f4f6'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'white'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedDevices.includes(device.id)}
                          onChange={() => handleDeviceToggle(device.id)}
                          style={{
                            width: '1rem',
                            height: '1rem',
                            cursor: 'pointer',
                            accentColor: '#10b981',
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#111827' }}>
                            {device.deviceName}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                            {device.imeiNumber}
                          </div>
                        </div>
                      </label>
                    ))
                  ) : (
                    <div style={{ padding: '1rem', textAlign: 'center', color: '#9ca3af' }}>
                      No devices found
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 🔥 SHOW SELECTED SENSORS PREVIEW */}
        {selectedDevices.length > 0 && allSensors.size > 0 && (
          <div
            style={{
              marginBottom: '2rem',
              padding: '1rem',
              backgroundColor: '#f0f9ff',
              borderRadius: '0.5rem',
              border: '1px solid #0891b2',
            }}
          >
            <h3
              style={{
                fontSize: '0.875rem',
                fontWeight: '600',
                color: '#0891b2',
                marginBottom: '0.75rem',
              }}
            >
              📊 Report will include the following data columns:
            </h3>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              <span
                style={{
                  padding: '0.375rem 0.75rem',
                  backgroundColor: 'white',
                  borderRadius: '0.375rem',
                  fontSize: '0.75rem',
                  fontWeight: '500',
                  color: '#374151',
                  border: '1px solid #e5e7eb',
                }}
              >
                Timestamp
              </span>
              <span
                style={{
                  padding: '0.375rem 0.75rem',
                  backgroundColor: 'white',
                  borderRadius: '0.375rem',
                  fontSize: '0.75rem',
                  fontWeight: '500',
                  color: '#374151',
                  border: '1px solid #e5e7eb',
                }}
              >
                Device Name
              </span>
              <span
                style={{
                  padding: '0.375rem 0.75rem',
                  backgroundColor: 'white',
                  borderRadius: '0.375rem',
                  fontSize: '0.75rem',
                  fontWeight: '500',
                  color: '#374151',
                  border: '1px solid #e5e7eb',
                }}
              >
                RSSI
              </span>
              <span
                style={{
                  padding: '0.375rem 0.75rem',
                  backgroundColor: 'white',
                  borderRadius: '0.375rem',
                  fontSize: '0.75rem',
                  fontWeight: '500',
                  color: '#374151',
                  border: '1px solid #e5e7eb',
                }}
              >
                Firmware
              </span>
              {Array.from(allSensors).map((sensor, idx) => (
                <span
                  key={idx}
                  style={{
                    padding: '0.375rem 0.75rem',
                    backgroundColor: '#dcfce7',
                    borderRadius: '0.375rem',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                    color: '#166534',
                    border: '1px solid #86efac',
                  }}
                >
                  {sensor}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Buttons */}
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            justifyContent: 'flex-end',
          }}
        >
          <button
            onClick={handleReset}
            style={{
              padding: '0.625rem 2rem',
              backgroundColor: '#e5e7eb',
              color: '#374151',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
            }}
          >
            Reset
          </button>

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: '0.625rem 2rem',
              backgroundColor: loading ? '#9ca3af' : '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '0.375rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Processing...' : method === 'Auto-Generated' ? 'Schedule' : 'Download'}
          </button>
        </div>
      </div>
    </div>
  )
}