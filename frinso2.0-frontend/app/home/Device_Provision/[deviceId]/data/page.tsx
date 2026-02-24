'use client'

import { useState, useRef, useEffect, useMemo, ReactNode } from 'react'
import { useParams } from 'next/navigation'
const user =
  typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('user') || '{}')
    : null

const userRole = user?.role

interface TemplateSensor {
  tagName: string
  label: string
  unit?: string
}

interface DeviceData {
  id: number
  imei: string
  deviceName: string
  deviceAlias: string
  timestamp: string
  rssi: number | string
  intVal: Record<string, unknown>
  firmVer: string
  organizationName: string
  vendorName: string
  userName: string
  userEmail: string
  templateName: string
}

interface DeviceSummary {
  id: number
  imei: string
  name: string
  alias: string
  status: string
  isOnline: boolean
  emoxStatus: string
  organization: string
  vendor: string
  user: string
  userEmail: string
  template: string
  sensors?: TemplateSensor[]
}

interface Toast {
  message: string
  type: 'success' | 'error'
}

export default function DeviceDataPage(): ReactNode {
  const params = useParams()
  const deviceId = params.deviceId as string

  const [deviceSummary, setDeviceSummary] = useState<DeviceSummary | null>(null)
  const [startDate, setStartDate] = useState('')
  const [endDate, setEndDate] = useState('')
  const [data, setData] = useState<DeviceData[]>([])
  const [selectedRows, setSelectedRows] = useState<number[]>([])
  const [itemsPerPage, setItemsPerPage] = useState(10)
  const [currentPage, setCurrentPage] = useState(1)
  const [showItemsDropdown, setShowItemsDropdown] = useState(false)
  const [showDownloadDropdown, setShowDownloadDropdown] = useState(false)
  const [loading, setLoading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [toast, setToast] = useState<Toast | null>(null)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)

  const [selectedSensors, setSelectedSensors] = useState<string[]>([])
  const [showSensorFilter, setShowSensorFilter] = useState(false)
  const [sensorColumns, setSensorColumns] = useState<TemplateSensor[]>([])

  const itemsDropdownRef = useRef<HTMLDivElement>(null)
  const downloadDropdownRef = useRef<HTMLDivElement>(null)
  const sensorFilterRef = useRef<HTMLDivElement>(null)

  const itemsPerPageOptions = [5, 10, 50, 100, 500, 1000, 3000]

  const showToast = (message: string, type: 'success' | 'error' = 'success'): void => {
    setToast({ message, type })
    setTimeout(() => setToast(null), 4000)
  }
const isAdmin =
  userRole === 'SUPER_ADMIN' ||
  userRole === 'ADMIN' ||
  userRole === 'SUB_ADMIN'

  useEffect(() => {
    function handleClickOutside(e: MouseEvent): void {
      if (itemsDropdownRef.current && !itemsDropdownRef.current.contains(e.target as Node)) {
        setShowItemsDropdown(false)
      }
      if (downloadDropdownRef.current && !downloadDropdownRef.current.contains(e.target as Node)) {
        setShowDownloadDropdown(false)
      }
      if (sensorFilterRef.current && !sensorFilterRef.current.contains(e.target as Node)) {
        setShowSensorFilter(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  useEffect(() => {
    if (!deviceId) return

    async function fetchDeviceSummary(): Promise<void> {
      try {
        const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}`,{
          credentials: 'include'  ,
        })
        if (!res.ok) return

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const json: any = await res.json()

        if (json.device) {
          const deviceData = json.device as DeviceSummary

          setDeviceSummary({
            id: deviceData.id,
            imei: deviceData.imei,
            name: deviceData.name,
            alias: deviceData.alias,
            status: deviceData.status || 'INACTIVE',
            isOnline: deviceData.isOnline || false,
            emoxStatus: deviceData.emoxStatus || 'OFFLINE',
            organization: deviceData.organization || '-',
            vendor: deviceData.vendor || '-',
            user: deviceData.user || 'Unknown',
            userEmail: deviceData.userEmail || '-',
            template: deviceData.template || 'N/A',
            sensors: [],
          })
        }
      } catch (e) {
        console.error('❌ Device summary fetch failed:', e)
      }
    }

    fetchDeviceSummary()
  }, [deviceId])

  // 🔥 Build dynamic sensor columns from API response
  const filteredColumns = useMemo(() => {
    if (selectedSensors.length === 0) return sensorColumns
    return sensorColumns.filter((col) => selectedSensors.includes(col.tagName))
  }, [sensorColumns, selectedSensors])

  const fetchData = async (): Promise<void> => {
    if (!startDate || !endDate) {
      showToast('Please select both start and end dates', 'error')
      return
    }

    try {
      setLoading(true)

      const startISO = new Date(startDate).toISOString()
      const endISO = new Date(endDate).toISOString()

      const res = await fetch(
        `http://localhost:3000/api/device-provisions/${deviceId}/data?startDate=${encodeURIComponent(
          startISO
        )}&endDate=${encodeURIComponent(endISO)}`
        ,{credentials: 'include',  }
      )

      if (!res.ok) {
        const errText = await res.text()
        throw new Error(errText)
      }

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result: any = await res.json()

      console.log('📊 API Response:', result)

      setData(result.data || [])

      if (result.deviceSummary) {
        // ✅ Update device summary
        setDeviceSummary({
          id: result.deviceSummary.id,
          imei: result.deviceSummary.imei,
          name: result.deviceSummary.name,
          alias: result.deviceSummary.alias,
          status: result.deviceSummary.status || 'INACTIVE',
          isOnline: result.deviceSummary.isOnline || false,
          emoxStatus: result.deviceSummary.emoxStatus || 'OFFLINE',
          organization: result.deviceSummary.organization || '-',
          vendor: result.deviceSummary.vendor || '-',
          user: result.deviceSummary.user || 'Unknown',
          userEmail: result.deviceSummary.userEmail || '-',
          template: result.deviceSummary.template || 'N/A',
          sensors: result.deviceSummary.sensors || [],
        })

        // 🔥 Set sensor columns from API - Fixed with proper typing
        if (result.deviceSummary.sensors && Array.isArray(result.deviceSummary.sensors)) {
          console.log('📊 Sensors from API:', result.deviceSummary.sensors)

          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const sensors: TemplateSensor[] = (result.deviceSummary.sensors as Array<Record<string, unknown>>).map(
            (s: Record<string, unknown>) => ({
              tagName: (s.tagName as string) || '',
              label: (s.label as string) || (s.tagName as string) || '',
              unit: (s.unit as string) || '',
            })
          )

          setSensorColumns(sensors)

          // Auto-select all sensors
          setSelectedSensors(sensors.map((s) => s.tagName))

          console.log('📊 Sensor columns set:', sensors.map((s) => s.tagName).join(', '))
        } else {
          console.warn('⚠️ No sensors in API response')
          setSensorColumns([])
          setSelectedSensors([])
        }
      }

      setCurrentPage(1)
      setSelectedRows([])

      showToast(`✅ Loaded ${result.count || result.data?.length || 0} records`, 'success')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch data'
      console.error('❌ Fetch error:', error)
      showToast(message, 'error')
      setData([])
      setSensorColumns([])
      setSelectedSensors([])
    } finally {
      setLoading(false)
    }
  }

  const totalPages = Math.ceil(data.length / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = Math.min(startIndex + itemsPerPage, data.length)
  const paginatedData = data.slice(startIndex, endIndex)

  const handleSelectAll = (checked: boolean): void => {
    if (checked) {
      setSelectedRows(paginatedData.map((item) => item.id))
    } else {
      setSelectedRows([])
    }
  }

  const handleSelectRow = (id: number, checked: boolean): void => {
    if (checked) {
      setSelectedRows([...selectedRows, id])
    } else {
      setSelectedRows(selectedRows.filter((rowId) => rowId !== id))
    }
  }

  const handleSensorToggle = (tagName: string): void => {
    setSelectedSensors((prev) => {
      if (prev.includes(tagName)) {
        return prev.filter((s) => s !== tagName)
      } else {
        return [...prev, tagName]
      }
    })
  }

  const handleSelectAllSensors = (): void => {
    setSelectedSensors(sensorColumns.map((s) => s.tagName))
  }

  const handleDeselectAllSensors = (): void => {
    setSelectedSensors([])
  }

  /* ================= CSV DOWNLOAD ================= */
  const downloadCSV = (): void => {
    if (data.length === 0) {
      showToast('No data to download', 'error')
      return
    }

    // Device Info Header
    const deviceInfo = [
      `Device Name: ${deviceSummary?.name || '-'}`,
      `Device Alias: ${deviceSummary?.alias || '-'}`,
      `IMEI: ${deviceSummary?.imei || '-'}`,
      `Organization: ${deviceSummary?.organization || '-'}`,
      `Vendor: ${deviceSummary?.vendor || '-'}`,
      `User: ${deviceSummary?.user || '-'}`,
      `Template: ${deviceSummary?.template || '-'}`,
      `Status: ${deviceSummary?.status || '-'}`,
      '',
      '',
    ]

    // 🔥 Column Headers - timestamp, RSSI, sensor columns, firmware
    const columnsToUse = selectedSensors.length > 0 ? filteredColumns : sensorColumns

    const headers = [
      'Timestamp',
      'RSSI',
      ...columnsToUse.map((s) => (s.unit ? `${s.label} (${s.unit})` : s.label)),
      'Firmware Version',
    ]

    // Data rows
    const rows = data.map((item) => {
      const rowData = [
        item.timestamp,
        item.rssi !== 'N/A' ? item.rssi : '-',
        ...columnsToUse.map((sensor) => {
          const value = item.intVal?.[sensor.tagName]
          return value !== undefined && value !== null ? String(value) : '-'
        }),
        item.firmVer || '-',
      ]

      return rowData
    })

    // Combine everything
    const csvLines = [
      ...deviceInfo,
      headers.join(','),
      ...rows.map((r) =>
        r
          .map((cell) => {
            // Escape commas in values
            if (typeof cell === 'string' && cell.includes(',')) {
              return `"${cell}"`
            }
            return cell
          })
          .join(',')
      ),
    ]

    const csv = csvLines.join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)

    const a = document.createElement('a')
    a.href = url
    const sensorCount = selectedSensors.length > 0 ? selectedSensors.length : sensorColumns.length
    const filename = `${deviceSummary?.imei || deviceId}_${
      deviceSummary?.alias?.replace(/\s+/g, '_') || 'device'
    }_${sensorCount}_sensors_${new Date().toISOString().split('T')[0]}.csv`
    a.download = filename
    a.click()

    showToast(`📥 CSV downloaded with ${sensorCount} sensor${sensorCount > 1 ? 's' : ''}!`, 'success')
    setShowDownloadDropdown(false)
  }

  /* ================= BULK DELETE ================= */
  const handleBulkDelete = async (): Promise<void> => {
    if (selectedRows.length === 0) {
      showToast('No rows selected', 'error')
      return
    }

    setShowDeleteConfirm(true)
  }

  const confirmDelete = async (): Promise<void> => {
    setDeleting(true)
    setShowDeleteConfirm(false)

    try {
      const res = await fetch(`http://localhost:3000/api/device-provisions/${deviceId}/data/delete`, {
        method: 'DELETE',
        credentials: 'include'  ,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: selectedRows }),
      })

      if (!res.ok) throw new Error('Failed to delete records')

      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const result: any = await res.json()

      setData((prev) => prev.filter((item) => !selectedRows.includes(item.id)))
      setSelectedRows([])

      showToast(`✅ ${result.deleted} records deleted successfully!`, 'success')
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete records'
      showToast(message, 'error')
    } finally {
      setDeleting(false)
    }
  }

  const downloadPDF = (): void => {
    showToast('PDF download coming soon!', 'success')
    setShowDownloadDropdown(false)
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
            minWidth: '300px',
            animation: 'slideInRight 0.4s ease-out',
          }}
        >
          <span style={{ fontSize: '1.25rem' }}>{toast.type === 'success' ? '✓' : '✕'}</span>
          <span>{toast.message}</span>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {showDeleteConfirm && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 10000,
          }}
          onClick={() => setShowDeleteConfirm(false)}
        >
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '1rem',
              padding: '2rem',
              maxWidth: '400px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.3)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ fontSize: '3rem', textAlign: 'center', marginBottom: '1rem' }}>⚠️</div>
            <h3 style={{ fontSize: '1.25rem', fontWeight: '700', textAlign: 'center', marginBottom: '1rem' }}>
              Confirm Deletion
            </h3>
            <p style={{ fontSize: '0.875rem', color: '#6b7280', textAlign: 'center', marginBottom: '2rem' }}>
              Are you sure you want to delete {selectedRows.length} record{selectedRows.length > 1 ? 's' : ''}?
              This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '1rem' }}>
              <button
                onClick={() => setShowDeleteConfirm(false)}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: '#e5e7eb',
                  color: '#374151',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                onClick={confirmDelete}
                style={{
                  flex: 1,
                  padding: '0.75rem',
                  backgroundColor: '#ef4444',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.5rem',
                  fontSize: '0.875rem',
                  fontWeight: '600',
                  cursor: 'pointer',
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <style>
        {`
          @keyframes slideInRight {
            from { transform: translateX(100%); opacity: 0; }
            to { transform: translateX(0); opacity: 1; }
          }
          .custom-scrollbar::-webkit-scrollbar { width: 6px; }
          .custom-scrollbar::-webkit-scrollbar-track { background: #f3f4f6; border-radius: 10px; }
          .custom-scrollbar::-webkit-scrollbar-thumb { background: #0891b2; border-radius: 10px; }
        `}
      </style>

      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '2rem',
        }}
      >
        <div>
          <h1
            style={{
              fontSize: '1.5rem',
              fontWeight: '700',
              color: '#111827',
              margin: 0,
              marginBottom: '0.5rem',
            }}
          >
            Device: {deviceSummary?.name || 'Loading...'}
          </h1>
          {deviceSummary && (
            <>
              <div
                style={{
                  fontSize: '0.875rem',
                  color: '#6b7280',
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '0.5rem',
                }}
              >
                <span>
                  <strong>IMEI:</strong> {deviceSummary.imei}
                </span>
                <span>•</span>
                <span>
                  <strong>Alias:</strong> {deviceSummary.alias}
                </span>
                <span>•</span>
                <span>
                  <strong>Template:</strong> {deviceSummary.template || 'N/A'}
                </span>
                <span>•</span>
                <span
                  style={{
                    color: deviceSummary.status === 'ACTIVE' ? '#10b981' : '#ef4444',
                    fontWeight: '600',
                  }}
                >
                  {deviceSummary.status}
                </span>
              </div>
              <div style={{ fontSize: '0.75rem', color: '#9ca3af', marginTop: '0.25rem' }}>
                <span>{deviceSummary.organization === '-' ? 'No Organization' : deviceSummary.organization}</span>
                <span style={{ margin: '0 0.5rem' }}>→</span>
                <span>{deviceSummary.vendor === '-' ? 'No Vendor' : deviceSummary.vendor}</span>
                <span style={{ margin: '0 0.5rem' }}>→</span>
                <span>{deviceSummary.user}</span>
              </div>
            </>
          )}
        </div>

        {/* Download Menu */}
        <div ref={downloadDropdownRef} style={{ position: 'relative' }}>
          <button
            onClick={() => setShowDownloadDropdown(!showDownloadDropdown)}
            style={{
              padding: '0.5rem',
              backgroundColor: 'white',
              border: '1px solid #e5e7eb',
              borderRadius: '0.375rem',
              cursor: 'pointer',
              fontSize: '1.25rem',
              transition: 'all 0.2s ease',
            }}
            onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
            onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'white')}
          >
            ⋮
          </button>

          {showDownloadDropdown && (
            <div
              style={{
                position: 'absolute',
                top: '100%',
                right: 0,
                marginTop: '0.5rem',
                width: '180px',
                backgroundColor: 'white',
                border: '1px solid #e5e7eb',
                borderRadius: '0.5rem',
                boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                zIndex: 9999,
                overflow: 'hidden',
              }}
            >
              <div
                onClick={downloadCSV}
                style={{
                  padding: '0.75rem 1rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  borderBottom: '1px solid #f3f4f6',
                  transition: 'background-color 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'white')}
              >
                📥 Download as CSV
              </div>
              <div
                onClick={downloadPDF}
                style={{
                  padding: '0.75rem 1rem',
                  fontSize: '0.875rem',
                  cursor: 'pointer',
                  transition: 'background-color 0.2s ease',
                }}
                onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#f3f4f6')}
                onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'white')}
              >
                📄 Download as PDF
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Info Badge */}
      <div
        style={{
          backgroundColor: '#ecfeff',
          border: '1px solid #06b6d4',
          borderRadius: '0.5rem',
          padding: '1rem',
          marginBottom: '2rem',
          display: 'flex',
          alignItems: 'center',
          gap: '0.75rem',
        }}
      >
        <span style={{ fontSize: '1.25rem' }}>📡</span>
        <span style={{ fontSize: '0.875rem', color: '#0e7490' }}>
          <strong>Historical Data:</strong> Select date range to view and download device data history
        </span>
      </div>

      {/* Date Filters */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: '1.5rem',
          marginBottom: '1.5rem',
        }}
      >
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
            Start Date:
          </label>
          <input
            type="datetime-local"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '0.5rem',
              border: '1px solid #e5e7eb',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
        </div>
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
            End Date:
          </label>
          <input
            type="datetime-local"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            style={{
              width: '100%',
              padding: '0.75rem 1rem',
              borderRadius: '0.5rem',
              border: '1px solid #e5e7eb',
              fontSize: '0.875rem',
              outline: 'none',
            }}
          />
        </div>
      </div>

      {/* Action Buttons Row */}
      <div style={{ marginBottom: '2rem', display: 'flex', gap: '1rem', alignItems: 'center', flexWrap: 'wrap' }}>
        <button
          onClick={fetchData}
          disabled={loading}
          style={{
            backgroundColor: loading ? '#9ca3af' : '#0891b2',
            color: 'white',
            padding: '0.75rem 2rem',
            borderRadius: '0.5rem',
            border: 'none',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: '0.875rem',
            fontWeight: '600',
            transition: 'all 0.2s ease',
          }}
        >
          {loading ? '⏳ Loading...' : '📡 Fetch Historical Data'}
        </button>

        {/* Sensor Filter */}
        {sensorColumns.length > 0 && (
          <div ref={sensorFilterRef} style={{ position: 'relative' }}>
            <button
              onClick={() => setShowSensorFilter(!showSensorFilter)}
              style={{
                backgroundColor: 'white',
                color: '#0891b2',
                padding: '0.75rem 1.5rem',
                borderRadius: '0.5rem',
                border: '2px solid #0891b2',
                cursor: 'pointer',
                fontSize: '0.875rem',
                fontWeight: '600',
                transition: 'all 0.2s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
              }}
            >
              🔍 Filter Sensors ({selectedSensors.length}/{sensorColumns.length})
            </button>

            {showSensorFilter && (
              <div
                className="custom-scrollbar"
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: 0,
                  marginTop: '0.5rem',
                  width: '350px',
                  maxHeight: '400px',
                  overflowY: 'auto',
                  backgroundColor: 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.5rem',
                  boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                  zIndex: 9999,
                  padding: '1rem',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '1rem',
                    paddingBottom: '0.75rem',
                    borderBottom: '1px solid #e5e7eb',
                  }}
                >
                  <span style={{ fontSize: '0.875rem', fontWeight: '600', color: '#111827' }}>
                    Select Sensors
                  </span>
                  <div style={{ display: 'flex', gap: '0.5rem' }}>
                    <button
                      onClick={handleSelectAllSensors}
                      style={{
                        fontSize: '0.75rem',
                        color: '#0891b2',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Select All
                    </button>
                    <button
                      onClick={handleDeselectAllSensors}
                      style={{
                        fontSize: '0.75rem',
                        color: '#ef4444',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        textDecoration: 'underline',
                      }}
                    >
                      Clear
                    </button>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                  {sensorColumns.map((sensor) => (
                    <label
                      key={sensor.tagName}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '0.75rem',
                        padding: '0.5rem',
                        borderRadius: '0.375rem',
                        cursor: 'pointer',
                        transition: 'background-color 0.2s ease',
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.backgroundColor = '#f3f4f6'
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.backgroundColor = 'transparent'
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
                          accentColor: '#0891b2',
                        }}
                      />
                      <div style={{ flex: 1 }}>
                        <div style={{ fontSize: '0.875rem', fontWeight: '500', color: '#111827' }}>
                          {sensor.label}
                        </div>
                        {sensor.unit && (
                          <div style={{ fontSize: '0.75rem', color: '#6b7280' }}>
                            Unit: {sensor.unit}
                          </div>
                        )}
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* BULK DELETE BUTTON */}
       {isAdmin && selectedRows.length > 0 && (
  <button
    onClick={handleBulkDelete}
    disabled={deleting}
    style={{
      backgroundColor: deleting ? '#9ca3af' : '#ef4444',
      color: 'white',
      padding: '0.75rem 2rem',
      borderRadius: '0.5rem',
      border: 'none',
      cursor: deleting ? 'not-allowed' : 'pointer',
      fontSize: '0.875rem',
      fontWeight: '600',
      display: 'flex',
      alignItems: 'center',
      gap: '0.5rem',
    }}
  >
    {deleting ? '⏳ Deleting...' : `🗑️ Delete ${selectedRows.length} Selected`}
  </button>
)}

      </div>

      {/* Table */}
      <div
        style={{
          backgroundColor: 'white',
          borderRadius: '0.75rem',
          overflow: 'hidden',
          boxShadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1)',
        }}
      >
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#f9fafb', borderBottom: '2px solid #e5e7eb' }}>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'center',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    position: 'sticky',
                    left: 0,
                    backgroundColor: '#f9fafb',
                    zIndex: 10,
                  }}
                >
                 {isAdmin && (
  <input
    type="checkbox"
    checked={
      paginatedData.length > 0 &&
      paginatedData.every((item) => selectedRows.includes(item.id))
    }
    onChange={(e) => handleSelectAll(e.target.checked)}
    style={{
      width: '1.125rem',
      height: '1.125rem',
      cursor: 'pointer',
      accentColor: '#0891b2',
    }}
  />
)}

                </th>

                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  TIMESTAMP
                </th>
                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  RSSI
                </th>

                {/* 🔥 SENSOR COLUMNS FROM API */}
                {sensorColumns.map((sensor) => (
                  <th
                    key={sensor.tagName}
                    style={{
                      padding: '1rem',
                      textAlign: 'left',
                      fontSize: '0.75rem',
                      fontWeight: '700',
                      color: '#111827',
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                      backgroundColor: selectedSensors.includes(sensor.tagName)
                        ? '#ecfeff'
                        : '#f9fafb',
                    }}
                  >
                    {sensor.unit ? `${sensor.label} (${sensor.unit})` : sensor.label}
                  </th>
                ))}

                <th
                  style={{
                    padding: '1rem',
                    textAlign: 'left',
                    fontSize: '0.75rem',
                    fontWeight: '700',
                    color: '#111827',
                    textTransform: 'uppercase',
                    whiteSpace: 'nowrap',
                  }}
                >
                  FIRMWARE
                </th>
              </tr>
            </thead>
            <tbody>
              {paginatedData.length > 0 ? (
                paginatedData.map((item) => (
                  <tr
                    key={item.id}
                    style={{
                      borderBottom: '1px solid #f3f4f6',
                      transition: 'background-color 0.2s ease',
                    }}
                    onMouseOver={(e) => (e.currentTarget.style.backgroundColor = '#f9fafb')}
                    onMouseOut={(e) => (e.currentTarget.style.backgroundColor = 'white')}
                  >
                    <td
                      style={{
                        padding: '1rem',
                        textAlign: 'center',
                        position: 'sticky',
                        left: 0,
                        backgroundColor: 'inherit',
                        zIndex: 5,
                      }}
                    >
                      {isAdmin && (
  <input
    type="checkbox"
    checked={selectedRows.includes(item.id)}
    onChange={(e) => handleSelectRow(item.id, e.target.checked)}
    style={{
      width: '1.125rem',
      height: '1.125rem',
      cursor: 'pointer',
      accentColor: '#0891b2',
    }}
  />
)}

                    </td>

                    <td
                      style={{
                        padding: '1rem',
                        fontSize: '0.875rem',
                        color: '#111827',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {item.timestamp}
                    </td>
                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#111827' }}>
                      {item.rssi !== 'N/A' ? item.rssi : '-'}
                    </td>

                    {/* 🔥 SENSOR DATA CELLS */}
                    {sensorColumns.map((sensor) => {
                      const value = item.intVal?.[sensor.tagName]
                      const displayValue =
                        value !== undefined && value !== null && value !== 'ERROR' ? String(value) : '-'

                      return (
                        <td
                          key={sensor.tagName}
                          style={{
                            padding: '1rem',
                            fontSize: '0.875rem',
                            color: value === 'ERROR' ? '#ef4444' : '#111827',
                            fontWeight: value === 'ERROR' ? '600' : '400',
                            backgroundColor: selectedSensors.includes(sensor.tagName)
                              ? '#f0f9ff'
                              : 'inherit',
                          }}
                        >
                          {displayValue}
                        </td>
                      )
                    })}

                    <td style={{ padding: '1rem', fontSize: '0.875rem', color: '#6b7280' }}>
                      {item.firmVer || '-'}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={sensorColumns.length + 4}
                    style={{
                      padding: '3rem',
                      textAlign: 'center',
                      color: '#9ca3af',
                      fontSize: '0.875rem',
                    }}
                  >
                    {loading
                      ? '⏳ Loading historical data...'
                      : 'No data. Select date range and click "Fetch Historical Data"'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data.length > 0 && (
          <div
            style={{
              padding: '1rem 1.5rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              borderTop: '1px solid #e5e7eb',
              backgroundColor: '#fafafa',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
              <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>Items per page</span>
              <div ref={itemsDropdownRef} style={{ position: 'relative' }}>
                <button
                  onClick={() => setShowItemsDropdown(!showItemsDropdown)}
                  style={{
                    padding: '0.5rem 2.5rem 0.5rem 1rem',
                    backgroundColor: 'white',
                    border: '1px solid #e5e7eb',
                    borderRadius: '0.375rem',
                    cursor: 'pointer',
                    fontSize: '0.875rem',
                  }}
                >
                  {itemsPerPage} <span style={{ position: 'absolute', right: '0.75rem' }}>▼</span>
                </button>
                {showItemsDropdown && (
                  <div
                    className="custom-scrollbar"
                    style={{
                      position: 'absolute',
                      bottom: '100%',
                      left: 0,
                      marginBottom: '0.5rem',
                      width: '100%',
                      maxHeight: '240px',
                      overflowY: 'auto',
                      backgroundColor: 'white',
                      border: '1px solid #e5e7eb',
                      borderRadius: '0.5rem',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.15)',
                      zIndex: 9999,
                    }}
                  >
                    {itemsPerPageOptions.map((option) => (
                      <div
                        key={option}
                        onClick={() => {
                          setItemsPerPage(option)
                          setCurrentPage(1)
                          setShowItemsDropdown(false)
                        }}
                        style={{
                          padding: '0.75rem 1rem',
                          fontSize: '0.875rem',
                          cursor: 'pointer',
                          backgroundColor: itemsPerPage === option ? '#f0f9ff' : 'white',
                        }}
                      >
                        {option}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              <span style={{ fontSize: '0.875rem', color: '#6b7280' }}>
                {startIndex + 1}–{endIndex} of {data.length}
              </span>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem' }}>
              <button
                onClick={() => setCurrentPage(1)}
                disabled={currentPage === 1}
                style={{
                  padding: '0.5rem',
                  backgroundColor: currentPage === 1 ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                ⟨⟨
              </button>
              <button
                onClick={() => setCurrentPage(currentPage - 1)}
                disabled={currentPage === 1}
                style={{
                  padding: '0.5rem',
                  backgroundColor: currentPage === 1 ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: currentPage === 1 ? 'not-allowed' : 'pointer',
                }}
              >
                ⟨
              </button>
              <button
                onClick={() => setCurrentPage(currentPage + 1)}
                disabled={currentPage === totalPages}
                style={{
                  padding: '0.5rem',
                  backgroundColor: currentPage === totalPages ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                ⟩
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={currentPage === totalPages}
                style={{
                  padding: '0.5rem',
                  backgroundColor: currentPage === totalPages ? '#f3f4f6' : 'white',
                  border: '1px solid #e5e7eb',
                  borderRadius: '0.375rem',
                  cursor: currentPage === totalPages ? 'not-allowed' : 'pointer',
                }}
              >
                ⟩⟩
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Column Info */}
      {sensorColumns.length > 0 && (
        <div
          style={{
            marginTop: '2rem',
            backgroundColor: '#f0f9ff',
            border: '1px solid #0891b2',
            borderRadius: '0.5rem',
            padding: '1rem',
          }}
        >
          <div
            style={{
              fontSize: '0.875rem',
              color: '#0e7490',
              marginBottom: '0.5rem',
              fontWeight: '600',
            }}
          >
            📊 {selectedSensors.length} of {sensorColumns.length} sensor
            {sensorColumns.length > 1 ? 's' : ''} selected for download:
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
            {(selectedSensors.length > 0 ? filteredColumns : sensorColumns).map((sensor) => (
              <span
                key={sensor.tagName}
                style={{
                  backgroundColor: 'white',
                  padding: '0.25rem 0.625rem',
                  borderRadius: '0.25rem',
                  fontSize: '0.75rem',
                  color: '#0891b2',
                  border: '1px solid #0891b2',
                }}
              >
                {sensor.unit ? `${sensor.label} (${sensor.unit})` : sensor.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}