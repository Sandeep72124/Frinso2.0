'use client'

import { useEffect, useState } from 'react'
import { Download, Settings, CheckCircle, XCircle, Loader2 } from 'lucide-react'
import { useRouter } from 'next/navigation'

interface HwraDevice {
  id: number
  deviceName: string
  deviceAlias: string
  imeiNumber: string
  organizationName?: string
  vendorName?: string
  userName: string
  hwraConfig: {
    id: number
    isActive: boolean
    targetType: string
    nocNumber?: string
    lastPublishTime?: string
  } | null
}

export default function HWRA_ServerPage() {
  const router = useRouter()
  const [devices, setDevices] = useState<HwraDevice[]>([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)

  useEffect(() => {
    fetchHwraDevices()
  }, [])

  async function fetchHwraDevices() {
    try {
      const res = await fetch('http://localhost:3000/api/device-provisions/${deviceId}/hwra', {
        credentials: 'include',
      })
      const data = await res.json()
      setDevices(data.devices || [])
    } catch (error) {
      console.error('Failed to fetch HWRA devices:', error)
    } finally {
      setLoading(false)
    }
  }

  async function exportData() {
    const csv = [
      ['Device Name', 'IMEI', 'Organization', 'Vendor', 'User', 'Status', 'Target Type', 'NOC Number'].join(','),
      ...filteredDevices.map(d =>
        [
          d.deviceName,
          d.imeiNumber,
          d.organizationName || '-',
          d.vendorName || '-',
          d.userName,
          d.hwraConfig?.isActive ? 'Active' : 'Inactive',
          d.hwraConfig?.targetType || '-',
          d.hwraConfig?.nocNumber || '-',
        ].join(',')
      ),
    ].join('\n')

    const blob = new Blob([csv], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = 'hwra_devices.csv'
    a.click()
  }

  const filteredDevices = devices.filter(d =>
    d.deviceName.toLowerCase().includes(search.toLowerCase()) ||
    d.imeiNumber.toLowerCase().includes(search.toLowerCase()) ||
    d.organizationName?.toLowerCase().includes(search.toLowerCase()) ||
    d.userName.toLowerCase().includes(search.toLowerCase())
  )

  const paginatedDevices = filteredDevices.slice(
    (page - 1) * pageSize,
    page * pageSize
  )

  const totalPages = Math.ceil(filteredDevices.length / pageSize)

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      </div>
    )
  }

  return (
    <div className="p-6 space-y-5">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">HWRA Server Devices</h1>
          <p className="text-sm text-gray-600 mt-1">
            Manage devices with HWRA/third-party integration configured
          </p>
        </div>
      </div>

      {/* Search & Export */}
      <div className="flex justify-between items-center gap-4">
        <input
          placeholder="Search by device name, IMEI, organization..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          className="flex-1 max-w-md border border-gray-300 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        />
        <button
          onClick={exportData}
          className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-medium transition-colors"
        >
          <Download size={16} />
          Export Data
        </button>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {[
                  'S.NO',
                  'Device Name',
                  'IMEI No.',
                  'Organization',
                  'Vendor',
                  'User',
                  'Target Type',
                  'Status',
                  'Last Activity',
                  'Action',
                ].map(h => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {paginatedDevices.length > 0 ? (
                paginatedDevices.map((device, idx) => (
                  <tr
                    key={device.id}
                    className="hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-4 py-3 text-gray-900 font-medium">
                      {(page - 1) * pageSize + idx + 1}
                    </td>
                    <td className="px-4 py-3 text-gray-900 font-medium">
                      {device.deviceName}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {device.imeiNumber}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {device.organizationName || '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {device.vendorName || '-'}
                    </td>
                    <td className="px-4 py-3 text-gray-600">
                      {device.userName}
                    </td>
                    <td className="px-4 py-3">
                      {device.hwraConfig?.targetType ? (
                        <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                          {device.hwraConfig.targetType}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-xs">Not configured</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      {device.hwraConfig?.isActive ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-green-100 text-green-800">
                          <CheckCircle className="w-3 h-3" />
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-gray-100 text-gray-800">
                          <XCircle className="w-3 h-3" />
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-gray-600 text-xs">
                      {device.hwraConfig?.lastPublishTime || 'Never'}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() =>
                          router.push(`/home/Device_Provision/${device.id}/hwra`)
                        }
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors"
                      >
                        <Settings className="w-3.5 h-3.5" />
                        Configure
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={10} className="text-center py-12 text-gray-500">
                    {search ? (
                      <>No devices found matching "{search}"</>
                    ) : (
                      <>No HWRA devices configured yet</>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {filteredDevices.length > 0 && (
          <div className="flex justify-between items-center px-6 py-4 bg-gray-50 border-t border-gray-200">
            <div className="flex items-center gap-3 text-sm text-gray-600">
              <span>Items per page</span>
              <select
                value={pageSize}
                onChange={e => {
                  setPageSize(Number(e.target.value))
                  setPage(1)
                }}
                className="border border-gray-300 rounded px-2 py-1 text-sm"
              >
                {[10, 25, 50, 100].map(size => (
                  <option key={size} value={size}>
                    {size}
                  </option>
                ))}
              </select>
              <span>
                {(page - 1) * pageSize + 1}–
                {Math.min(page * pageSize, filteredDevices.length)} of{' '}
                {filteredDevices.length}
              </span>
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setPage(1)}
                disabled={page === 1}
                className="border border-gray-300 rounded px-3 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                ⏮
              </button>
              <button
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                className="border border-gray-300 rounded px-3 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                ◀
              </button>
              <button
                onClick={() => setPage(page + 1)}
                disabled={page === totalPages}
                className="border border-gray-300 rounded px-3 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                ▶
              </button>
              <button
                onClick={() => setPage(totalPages)}
                disabled={page === totalPages}
                className="border border-gray-300 rounded px-3 py-1 text-sm disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-100"
              >
                ⏭
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}