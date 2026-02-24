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
    templateSensors: Array<{
      tagName: string
      unit: string
      label?: string
    }>
  }
}

interface Sensor {
  tagName: string
  unit: string
  label?: string
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

export default function ConsumptionSummaryReportPage() {
  const router = useRouter()

  const [reportHeader, setReportHeader] = useState('')
  const [reportFormat, setReportFormat] = useState('')
  const [method, setMethod] = useState('')
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [periodicity, setPeriodicity] = useState('')

  // For Auto-Generated method
  const [reportDay, setReportDay] = useState('')
  const [reportTime, setReportTime] = useState('')
  const [email, setEmail] = useState('')

  const [devices, setDevices] = useState<Device[]>([])
  const [selectedDevices, setSelectedDevices] = useState<number[]>([])
  const [searchDevice, setSearchDevice] = useState('')
  const [showDeviceDropdown, setShowDeviceDropdown] = useState(false)

  const [availableSensors, setAvailableSensors] = useState<Sensor[]>([])
  const [selectedSensors, setSelectedSensors] = useState<string[]>([])
  const [searchSensor, setSearchSensor] = useState('')
  const [showSensorDropdown, setShowSensorDropdown] = useState(false)
  const [loadingSensors, setLoadingSensors] = useState(false)

  const [loading, setLoading] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)

  const deviceDropdownRef = useRef<HTMLDivElement>(null)
  const sensorDropdownRef = useRef<HTMLDivElement>(null)

  const periodicityOptions = ['Hourly', 'Daily', 'Weekly', 'Monthly']
  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (deviceDropdownRef.current && !deviceDropdownRef.current.contains(e.target as Node)) {
        setShowDeviceDropdown(false)
      }
      if (sensorDropdownRef.current && !sensorDropdownRef.current.contains(e.target as Node)) {
        setShowSensorDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    fetchDevices()
  }, [])

  // Fetch sensors when devices are selected
  useEffect(() => {
    if (selectedDevices.length > 0) {
      fetchSensorsForDevices()
    } else {
      setAvailableSensors([])
      setSelectedSensors([])
    }
  }, [selectedDevices])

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

  async function fetchSensorsForDevices() {
    setLoadingSensors(true)
    try {
      // Build sensor map from ALL selected devices' historical data
      const allDeviceSensors = new Map<string, Sensor>()

      console.log('🔍 Auto-detecting MQTT parameters from devices:', selectedDevices)

      for (const deviceId of selectedDevices) {
        try {
          // Fetch device's historical data (same as device data page)
          const res = await fetch(
            `http://localhost:3000/api/device-provisions/${deviceId}/data?limit=100`,
            { credentials: 'include' }
          )

          if (!res.ok) {
            console.warn(`⚠️ No data for device ${deviceId}`)
            continue
          }

          const result = await res.json()
          
          console.log(`📡 Device ${deviceId} API response:`, result)

          // Extract sensors from deviceSummary (same structure as device data page)
          if (result.deviceSummary?.sensors && Array.isArray(result.deviceSummary.sensors)) {
            result.deviceSummary.sensors.forEach((sensor: any) => {
              const tagName = sensor.tagName
              
              if (!allDeviceSensors.has(tagName)) {
                allDeviceSensors.set(tagName, {
                  tagName: tagName,
                  label: sensor.label || tagName,
                  unit: sensor.unit || ''
                })
              }
            })
            
            console.log(`✅ Device ${deviceId}: Found ${result.deviceSummary.sensors.length} parameters`)
          }

          // ALTERNATIVE: Extract directly from data records' intVal
          if (result.data && result.data.length > 0) {
            result.data.forEach((record: any) => {
              if (record.intVal) {
                Object.keys(record.intVal).forEach((key) => {
                  if (!allDeviceSensors.has(key)) {
                    // Find unit from sensors if available
                    const sensorMeta = result.deviceSummary?.sensors?.find(
                      (s: any) => s.tagName === key
                    )
                    
                    allDeviceSensors.set(key, {
                      tagName: key,
                      label: sensorMeta?.label || key,
                      unit: sensorMeta?.unit || ''
                    })
                  }
                })
              }
            })
          }
        } catch (deviceError) {
          console.error(`Failed to fetch parameters for device ${deviceId}:`, deviceError)
        }
      }

      // Convert to sorted array
      const sensors = Array.from(allDeviceSensors.values()).sort((a, b) => 
        a.tagName.localeCompare(b.tagName)
      )
      
      setAvailableSensors(sensors)
      
      console.log('📊 Auto-detected MQTT Parameters:', sensors)

      if (sensors.length === 0) {
        showToast('⚠️ No MQTT parameters detected. Devices may not have sent data yet.', 'error')
      } else {
        showToast(`✅ Auto-detected ${sensors.length} MQTT parameters`, 'success')
      }
    } catch (error) {
      console.error('Failed to auto-detect parameters:', error)
      showToast('Failed to detect MQTT parameters', 'error')
      setAvailableSensors([])
    } finally {
      setLoadingSensors(false)
    }
  }

  const filteredDevices = devices.filter((d) =>
    d.deviceName.toLowerCase().includes(searchDevice.toLowerCase()) ||
    d.imeiNumber.toLowerCase().includes(searchDevice.toLowerCase())
  )

  const filteredSensors = availableSensors.filter((s) =>
    s.tagName.toLowerCase().includes(searchSensor.toLowerCase()) ||
    (s.label && s.label.toLowerCase().includes(searchSensor.toLowerCase()))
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

  const handleSensorToggle = (sensorName: string) => {
    if (selectedSensors.includes(sensorName)) {
      setSelectedSensors(selectedSensors.filter((s) => s !== sensorName))
    } else {
      setSelectedSensors([...selectedSensors, sensorName])
    }
  }

  const handleSelectAllSensors = () => {
    if (selectedSensors.length === availableSensors.length && availableSensors.length > 0) {
      setSelectedSensors([])
    } else {
      setSelectedSensors(availableSensors.map((s) => s.tagName))
    }
  }

  const handleReset = () => {
    setReportHeader('')
    setReportFormat('')
    setMethod('')
    setStartDate('')
    setEndDate('')
    setPeriodicity('')
    setReportDay('')
    setReportTime('')
    setEmail('')
    setSelectedDevices([])
    setSelectedSensors([])
    setSearchDevice('')
    setSearchSensor('')
  }

  const handleSubmit = async () => {
    // Validation
    if (!reportHeader) {
      showToast('Please enter report header', 'error')
      return
    }

    if (!reportFormat) {
      showToast('Please select report format', 'error')
      return
    }

    if (!method) {
      showToast('Please select method', 'error')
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

    if (!periodicity) {
      showToast('Please select periodicity', 'error')
      return
    }

    if (selectedDevices.length === 0) {
      showToast('Please select at least one device', 'error')
      return
    }

    if (selectedSensors.length === 0) {
      showToast('Please select at least one parameter', 'error')
      return
    }

    setLoading(true)

    try {
      if (method === 'Manual') {
        // 🔥 MANUAL - IMMEDIATE DOWNLOAD
        const res = await fetch('http://localhost:3000/api/report/consumption-summary', {
          method: 'POST',
          credentials: 'include',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            reportHeader,
            reportFormat,
            method: 'Manual',
            startDate,
            endDate,
            periodicity,
            deviceIds: selectedDevices,
            sensorNames: selectedSensors,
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
        // 🔥 AUTO-GENERATED - SCHEDULE
        const res = await fetch('http://localhost:3000/api/report/consumption-summary', {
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
            periodicity,
            deviceIds: selectedDevices,
            sensorNames: selectedSensors,
          }),
        })

        if (!res.ok) {
          const error = await res.json()
          throw new Error(error.error || 'Failed to schedule report')
        }

        const result = await res.json()
        showToast(`✅ Report scheduled for ${reportDay} at ${reportTime}!`, 'success')
      }
    } catch (error: any) {
      showToast(error.message || 'Failed to process request', 'error')
    } finally {
      setLoading(false)
    }
  }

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
          @keyframes spin {
            to { transform: rotate(360deg); }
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
          transition: 'all 0.2s ease',
        }}
        onMouseEnter={(e) => {
          e.currentTarget.style.backgroundColor = '#f9fafb'
          e.currentTarget.style.transform = 'translateX(-4px)'
        }}
        onMouseLeave={(e) => {
          e.currentTarget.style.backgroundColor = 'white'
          e.currentTarget.style.transform = 'translateX(0)'
        }}
      >
        ← Back
      </button>

      {/* Main Card */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '1rem',
          padding: '2.5rem',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          maxWidth: '1200px',
          margin: '0 auto',
        }}
      >
        <div style={{ marginBottom: '2.5rem' }}>
          <h1
            style={{
              fontSize: '1.875rem',
              fontWeight: '700',
              color: '#111827',
              marginBottom: '0.5rem',
              background: 'linear-gradient(135deg, #0891b2 0%, #06b6d4 100%)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
            }}
          >
            Consumption Summary Report
          </h1>
          <p style={{ fontSize: '0.875rem', color: '#6b7280' }}>
            Configure and generate consumption summary reports with live MQTT parameters
          </p>
        </div>

        {/* Row 1: Report Format, Method, Report Header */}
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
                fontWeight: '600',
                color: '#374151',
                marginBottom: '0.5rem',
              }}
            >
              Report Format <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <select
              value={reportFormat}
              onChange={(e) => setReportFormat(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '2px solid #e5e7eb',
                fontSize: '0.875rem',
                outline: 'none',
                color: reportFormat ? '#111827' : '#9ca3af',
                backgroundColor: 'white',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#0891b2'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb'
              }}
            >
              <option value="">Select Format</option>
              <option value="Excel">Excel (.xlsx)</option>
              <option value="PDF">PDF (.pdf)</option>
            </select>
          </div>

          {/* Method */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '600',
                color: '#374151',
                marginBottom: '0.5rem',
              }}
            >
              Method <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '2px solid #e5e7eb',
                fontSize: '0.875rem',
                outline: 'none',
                color: method ? '#111827' : '#9ca3af',
                backgroundColor: 'white',
                transition: 'all 0.2s ease',
                cursor: 'pointer',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#0891b2'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb'
              }}
            >
              <option value="">Select Method</option>
              <option value="Manual">Manual (Download Now)</option>
              <option value="Auto-Generated">Auto-Generated (Schedule)</option>
            </select>
          </div>

          {/* Report Header */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: '0.875rem',
                fontWeight: '600',
                color: '#374151',
                marginBottom: '0.5rem',
              }}
            >
              Report Header <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <input
              type="text"
              placeholder="Enter report header"
              value={reportHeader}
              onChange={(e) => setReportHeader(e.target.value)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '2px solid #e5e7eb',
                fontSize: '0.875rem',
                outline: 'none',
                backgroundColor: 'white',
                transition: 'all 0.2s ease',
              }}
              onFocus={(e) => {
                e.target.style.borderColor = '#0891b2'
              }}
              onBlur={(e) => {
                e.target.style.borderColor = '#e5e7eb'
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
              padding: '1.5rem',
              backgroundColor: '#f0f9ff',
              borderRadius: '0.75rem',
              border: '1px solid #bae6fd',
            }}
          >
            {/* Start Date */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: '0.5rem',
                }}
              >
                Start Date <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="datetime-local"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #e5e7eb',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                  transition: 'all 0.2s ease',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#0891b2'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb'
                }}
              />
            </div>

            {/* End Date */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: '0.5rem',
                }}
              >
                End Date <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="datetime-local"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #e5e7eb',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                  transition: 'all 0.2s ease',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#0891b2'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb'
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
              padding: '1.5rem',
              backgroundColor: '#fef3c7',
              borderRadius: '0.75rem',
              border: '1px solid #fde68a',
            }}
          >
            {/* Report Received On */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: '0.5rem',
                }}
              >
                Report Day <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                value={reportDay}
                onChange={(e) => setReportDay(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #e5e7eb',
                  fontSize: '0.875rem',
                  outline: 'none',
                  color: reportDay ? '#111827' : '#9ca3af',
                  backgroundColor: 'white',
                  transition: 'all 0.2s ease',
                  cursor: 'pointer',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f59e0b'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb'
                }}
              >
                <option value="">Select Day</option>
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
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: '0.5rem',
                }}
              >
                Report Time <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="time"
                value={reportTime}
                onChange={(e) => setReportTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #e5e7eb',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                  transition: 'all 0.2s ease',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f59e0b'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb'
                }}
              />
            </div>

            {/* Email */}
            <div>
              <label
                style={{
                  display: 'block',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  color: '#374151',
                  marginBottom: '0.5rem',
                }}
              >
                Email <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <input
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.75rem 1rem',
                  borderRadius: '0.5rem',
                  border: '2px solid #e5e7eb',
                  fontSize: '0.875rem',
                  outline: 'none',
                  backgroundColor: 'white',
                  transition: 'all 0.2s ease',
                }}
                onFocus={(e) => {
                  e.target.style.borderColor = '#f59e0b'
                }}
                onBlur={(e) => {
                  e.target.style.borderColor = '#e5e7eb'
                }}
              />
            </div>
          </div>
        )}

        {/* Periodicity */}
        <div style={{ marginBottom: '2rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '600',
              color: '#374151',
              marginBottom: '0.5rem',
            }}
          >
            Select Periodicity <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <select
            value={periodicity}
            onChange={(e) => setPeriodicity(e.target.value)}
            style={{
              width: '100%',
              maxWidth: '520px',
              padding: '0.75rem 1rem',
              borderRadius: '0.5rem',
              border: '2px solid #e5e7eb',
              fontSize: '0.875rem',
              outline: 'none',
              color: periodicity ? '#111827' : '#9ca3af',
              backgroundColor: 'white',
              transition: 'all 0.2s ease',
              cursor: 'pointer',
            }}
            onFocus={(e) => {
              e.target.style.borderColor = '#0891b2'
            }}
            onBlur={(e) => {
              e.target.style.borderColor = '#e5e7eb'
            }}
          >
            <option value="">Select Periodicity</option>
            {periodicityOptions.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
        </div>

        {/* Select Devices */}
        <div ref={deviceDropdownRef} style={{ marginBottom: '2rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '600',
              color: '#374151',
              marginBottom: '0.5rem',
            }}
          >
            Select Devices <span style={{ color: '#ef4444' }}>*</span>
          </label>
          <div style={{ position: 'relative', maxWidth: '100%' }}>
            <button
              onClick={() => setShowDeviceDropdown(!showDeviceDropdown)}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '2px solid #e5e7eb',
                fontSize: '0.875rem',
                outline: 'none',
                backgroundColor: 'white',
                textAlign: 'left',
                cursor: 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#0891b2'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e5e7eb'
              }}
            >
              <span style={{ color: selectedDevices.length > 0 ? '#111827' : '#9ca3af' }}>
                {selectedDevices.length > 0
                  ? `${selectedDevices.length} device(s) selected`
                  : 'Select Devices'}
              </span>
              <span style={{ 
                transform: showDeviceDropdown ? 'rotate(180deg)' : 'rotate(0)',
                transition: 'transform 0.2s ease'
              }}>
                ▼
              </span>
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
                  border: '2px solid #e5e7eb',
                  borderRadius: '0.75rem',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                  zIndex: 9999,
                  maxHeight: '350px',
                  overflowY: 'auto',
                }}
              >
                {/* Search */}
                <div style={{ padding: '1rem', borderBottom: '2px solid #f3f4f6', position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10 }}>
                  <input
                    type="text"
                    placeholder="🔍 Search devices..."
                    value={searchDevice}
                    onChange={(e) => setSearchDevice(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.625rem 1rem',
                      border: '2px solid #e5e7eb',
                      borderRadius: '0.5rem',
                      fontSize: '0.875rem',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#0891b2'
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>

                {/* Select All */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.875rem 1rem',
                    cursor: 'pointer',
                    borderBottom: '1px solid #f3f4f6',
                    backgroundColor: '#f9fafb',
                    fontWeight: '600',
                    color: '#111827',
                    transition: 'background-color 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#f9fafb'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedDevices.length === devices.length && devices.length > 0}
                    onChange={handleSelectAllDevices}
                    style={{
                      width: '1.125rem',
                      height: '1.125rem',
                      cursor: 'pointer',
                      accentColor: '#0891b2',
                    }}
                  />
                  <span style={{ fontSize: '0.875rem' }}>Select All Devices</span>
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
                          padding: '0.875rem 1rem',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s ease',
                          borderBottom: '1px solid #f9fafb',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f9fafb'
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
                            width: '1.125rem',
                            height: '1.125rem',
                            cursor: 'pointer',
                            accentColor: '#0891b2',
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#111827' }}>
                            {device.deviceName}
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.125rem' }}>
                            {device.imeiNumber}
                          </div>
                        </div>
                      </label>
                    ))
                  ) : (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
                      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>📭</div>
                      <div style={{ fontSize: '0.875rem' }}>No devices found</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Selected Devices Preview */}
          {selectedDevices.length > 0 && (
            <div style={{ marginTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {selectedDevices.slice(0, 5).map((deviceId) => {
                const device = devices.find((d) => d.id === deviceId)
                return device ? (
                  <span
                    key={deviceId}
                    style={{
                      padding: '0.375rem 0.75rem',
                      backgroundColor: '#dbeafe',
                      color: '#1e40af',
                      borderRadius: '0.375rem',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    {device.deviceName}
                    <button
                      onClick={() => handleDeviceToggle(deviceId)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#1e40af',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: '1rem',
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  </span>
                ) : null
              })}
              {selectedDevices.length > 5 && (
                <span
                  style={{
                    padding: '0.375rem 0.75rem',
                    backgroundColor: '#f3f4f6',
                    color: '#6b7280',
                    borderRadius: '0.375rem',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                  }}
                >
                  +{selectedDevices.length - 5} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Select MQTT Parameters */}
        <div ref={sensorDropdownRef} style={{ marginBottom: '2rem' }}>
          <label
            style={{
              display: 'block',
              fontSize: '0.875rem',
              fontWeight: '600',
              color: '#374151',
              marginBottom: '0.5rem',
            }}
          >
            Select MQTT Parameters <span style={{ color: '#ef4444' }}>*</span>
            {loadingSensors && (
              <span style={{ marginLeft: '0.5rem', color: '#0891b2', fontSize: '0.75rem' }}>
                🔄 Loading live parameters...
              </span>
            )}
          </label>
          <div style={{ position: 'relative', maxWidth: '100%' }}>
            <button
              onClick={() => setShowSensorDropdown(!showSensorDropdown)}
              disabled={availableSensors.length === 0 && !loadingSensors}
              style={{
                width: '100%',
                padding: '0.75rem 1rem',
                borderRadius: '0.5rem',
                border: '2px solid #e5e7eb',
                fontSize: '0.875rem',
                outline: 'none',
                backgroundColor: availableSensors.length === 0 && !loadingSensors ? '#f9fafb' : 'white',
                textAlign: 'left',
                cursor: availableSensors.length === 0 && !loadingSensors ? 'not-allowed' : 'pointer',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                opacity: availableSensors.length === 0 && !loadingSensors ? 0.6 : 1,
                transition: 'all 0.2s ease',
              }}
              onMouseEnter={(e) => {
                if (availableSensors.length > 0 || loadingSensors) {
                  e.currentTarget.style.borderColor = '#0891b2'
                }
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#e5e7eb'
              }}
            >
              <span style={{ color: selectedSensors.length > 0 ? '#111827' : '#9ca3af' }}>
                {loadingSensors 
                  ? 'Loading MQTT parameters...'
                  : selectedSensors.length > 0
                  ? `${selectedSensors.length} parameter(s) selected`
                  : availableSensors.length === 0
                  ? 'Select device first (no MQTT data yet)'
                  : 'Select MQTT Parameters'}
              </span>
              <span style={{ 
                transform: showSensorDropdown ? 'rotate(180deg)' : 'rotate(0)',
                transition: 'transform 0.2s ease'
              }}>
                ▼
              </span>
            </button>

            {showSensorDropdown && availableSensors.length > 0 && (
              <div
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  right: 0,
                  marginTop: '0.5rem',
                  backgroundColor: 'white',
                  border: '2px solid #e5e7eb',
                  borderRadius: '0.75rem',
                  boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                  zIndex: 9999,
                  maxHeight: '350px',
                  overflowY: 'auto',
                }}
              >
                {/* Info Banner */}
                <div style={{ 
                  padding: '0.75rem 1rem', 
                  background: 'linear-gradient(135deg, #dbeafe, #bfdbfe)',
                  borderBottom: '2px solid #93c5fd',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem'
                }}>
                  <span style={{ fontSize: '1rem' }}>📡</span>
                  <span style={{ fontSize: '0.75rem', color: '#1e40af', fontWeight: '600' }}>
                    Live MQTT Parameters ({availableSensors.length} found)
                  </span>
                </div>

                {/* Search */}
                <div style={{ padding: '1rem', borderBottom: '2px solid #f3f4f6', position: 'sticky', top: 0, backgroundColor: 'white', zIndex: 10 }}>
                  <input
                    type="text"
                    placeholder="🔍 Search parameters..."
                    value={searchSensor}
                    onChange={(e) => setSearchSensor(e.target.value)}
                    style={{
                      width: '100%',
                      padding: '0.625rem 1rem',
                      border: '2px solid #e5e7eb',
                      borderRadius: '0.5rem',
                      fontSize: '0.875rem',
                      outline: 'none',
                      transition: 'all 0.2s ease',
                    }}
                    onFocus={(e) => {
                      e.target.style.borderColor = '#0891b2'
                    }}
                    onBlur={(e) => {
                      e.target.style.borderColor = '#e5e7eb'
                    }}
                  />
                </div>

                {/* Select All */}
                <label
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.75rem',
                    padding: '0.875rem 1rem',
                    cursor: 'pointer',
                    borderBottom: '1px solid #f3f4f6',
                    backgroundColor: '#f9fafb',
                    fontWeight: '600',
                    color: '#111827',
                    transition: 'background-color 0.2s ease',
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = '#f3f4f6'
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = '#f9fafb'
                  }}
                >
                  <input
                    type="checkbox"
                    checked={selectedSensors.length === availableSensors.length && availableSensors.length > 0}
                    onChange={handleSelectAllSensors}
                    style={{
                      width: '1.125rem',
                      height: '1.125rem',
                      cursor: 'pointer',
                      accentColor: '#10b981',
                    }}
                  />
                  <span style={{ fontSize: '0.875rem' }}>Select All Parameters</span>
                </label>

                {/* Sensor List */}
                <div>
                  {filteredSensors.length > 0 ? (
                    filteredSensors.map((sensor) => (
                      <label
                        key={sensor.tagName}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '0.75rem',
                          padding: '0.875rem 1rem',
                          cursor: 'pointer',
                          transition: 'background-color 0.2s ease',
                          borderBottom: '1px solid #f9fafb',
                        }}
                        onMouseEnter={(e) => {
                          e.currentTarget.style.backgroundColor = '#f9fafb'
                        }}
                        onMouseLeave={(e) => {
                          e.currentTarget.style.backgroundColor = 'white'
                        }}
                      >
                        <input
                          type="checkbox"
                          checked={selectedSensors.includes(sensor.tagName)}
                          onChange={() => handleSensorToggle(sensor.tagName)}
                          style={{
                            width: '1.125rem',
                            height: '1.125rem',
                            cursor: 'pointer',
                            accentColor: '#10b981',
                          }}
                        />
                        <div style={{ flex: 1 }}>
                          <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#111827', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                            {sensor.label || sensor.tagName}
                            <span style={{ 
                              padding: '0.125rem 0.375rem', 
                              background: '#dbeafe', 
                              color: '#1e40af', 
                              fontSize: '0.625rem', 
                              borderRadius: '0.25rem',
                              fontWeight: '700'
                            }}>
                              MQTT
                            </span>
                          </div>
                          <div style={{ fontSize: '0.75rem', color: '#6b7280', marginTop: '0.125rem' }}>
                            {sensor.tagName} {sensor.unit && `(${sensor.unit})`}
                          </div>
                        </div>
                      </label>
                    ))
                  ) : (
                    <div style={{ padding: '2rem', textAlign: 'center', color: '#9ca3af' }}>
                      <div style={{ fontSize: '2rem', marginBottom: '0.5rem' }}>🔍</div>
                      <div style={{ fontSize: '0.875rem' }}>No parameters found</div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Selected Sensors Preview */}
          {selectedSensors.length > 0 && (
            <div style={{ marginTop: '0.75rem', display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {selectedSensors.slice(0, 8).map((sensorName) => {
                const sensor = availableSensors.find((s) => s.tagName === sensorName)
                return sensor ? (
                  <span
                    key={sensorName}
                    style={{
                      padding: '0.375rem 0.75rem',
                      backgroundColor: '#d1fae5',
                      color: '#065f46',
                      borderRadius: '0.375rem',
                      fontSize: '0.75rem',
                      fontWeight: '500',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '0.5rem',
                    }}
                  >
                    {sensor.label || sensor.tagName}
                    <button
                      onClick={() => handleSensorToggle(sensorName)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#065f46',
                        cursor: 'pointer',
                        padding: 0,
                        fontSize: '1rem',
                        lineHeight: 1,
                      }}
                    >
                      ×
                    </button>
                  </span>
                ) : null
              })}
              {selectedSensors.length > 8 && (
                <span
                  style={{
                    padding: '0.375rem 0.75rem',
                    backgroundColor: '#f3f4f6',
                    color: '#6b7280',
                    borderRadius: '0.375rem',
                    fontSize: '0.75rem',
                    fontWeight: '500',
                  }}
                >
                  +{selectedSensors.length - 8} more
                </span>
              )}
            </div>
          )}
        </div>

        {/* Buttons */}
        <div
          style={{
            display: 'flex',
            gap: '1rem',
            justifyContent: 'flex-end',
            marginTop: '2.5rem',
            paddingTop: '2rem',
            borderTop: '2px solid #f3f4f6',
          }}
        >
          <button
            onClick={handleReset}
            style={{
              padding: '0.75rem 2rem',
              backgroundColor: 'white',
              color: '#374151',
              border: '2px solid #e5e7eb',
              borderRadius: '0.5rem',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              transition: 'all 0.2s ease',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = '#f9fafb'
              e.currentTarget.style.borderColor = '#d1d5db'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = 'white'
              e.currentTarget.style.borderColor = '#e5e7eb'
            }}
          >
            🔄 Reset
          </button>

          <button
            onClick={handleSubmit}
            disabled={loading}
            style={{
              padding: '0.75rem 2rem',
              backgroundColor: loading ? '#9ca3af' : method === 'Auto-Generated' ? '#f59e0b' : '#10b981',
              color: 'white',
              border: 'none',
              borderRadius: '0.5rem',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '0.875rem',
              fontWeight: '600',
              opacity: loading ? 0.7 : 1,
              transition: 'all 0.2s ease',
              boxShadow: loading ? 'none' : '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(-2px)'
                e.currentTarget.style.boxShadow = '0 10px 15px -3px rgba(0, 0, 0, 0.1)'
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.transform = 'translateY(0)'
                e.currentTarget.style.boxShadow = '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
              }
            }}
          >
            {loading ? '⏳ Processing...' : method === 'Auto-Generated' ? '📅 Schedule Report' : '📥 Download Report'}
          </button>
        </div>
      </div>
    </div>
  )
}