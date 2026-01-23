'use client'

import { useState } from 'react'
import { Download, Plus, Upload, X } from 'lucide-react'

export default function FactoryRegistryPage() {
  const [showAdd, setShowAdd] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [deviceCategory, setDeviceCategory] = useState('ESP32')
  const [batteryEnabled, setBatteryEnabled] = useState(false)

  return (
    <div className="p-6 space-y-6">

      {/* Top Bar */}
      <div className="flex justify-between items-center gap-4">
        <input
          placeholder="Search..."
          className="w-[420px] border rounded-full px-4 py-2 text-sm"
        />

        <div className="flex gap-3">
          <button className="btn-primary">
            <Download size={16} /> Export Data
          </button>
          <button onClick={() => setShowAdd(true)} className="btn-primary">
            <Plus size={16} /> Add New
          </button>
          <button onClick={() => setShowBulk(true)} className="btn-primary">
            <Upload size={16} /> Bulk Upload
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border rounded-xl shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b">
            <tr>
              {[
                'S.NO',
                'Device Name',
                'IMEI Number',
                'Device Category',
                'Sim Number',
                'Sim Vendor',
                'Delete',
              ].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={7} className="py-10 text-center text-gray-500">
                No factory devices available
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <Pagination />

      {/* ================= ADD FACTORY REGISTRY MODAL ================= */}
      {showAdd && (
        <Modal title="Factory Registry Form" onClose={() => setShowAdd(false)}>
          <div className="space-y-4">

            <input className="input" placeholder="Device Name" />
            <input className="input" placeholder="IMEI Number" />

            {/* SIM Vendor */}
            <select className="input">
              <option>Sim Vendor</option>
              <option>Airtel_Open</option>
              <option>Jio_Open</option>
              <option>Airtel_M2M</option>
              <option>Jio_M2M</option>
              <option>Vi_Open</option>
              <option>Vi_M2M</option>
              <option>Custom</option>
            </select>

            <input className="input" placeholder="Sim Number" />

            <input
              className="input"
              defaultValue="30"
              placeholder="Connection Time Interval"
            />

            {/* Device Category */}
            <div>
              <p className="font-semibold text-sm mb-2">Device Category</p>
              <div className="flex gap-6">
                {['ESP32', 'F6', 'ESP32_SLAVE'].map(cat => (
                  <label key={cat} className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="deviceCategory"
                      checked={deviceCategory === cat}
                      onChange={() => setDeviceCategory(cat)}
                    />
                    {cat}
                  </label>
                ))}
              </div>
            </div>

            {/* Slave Selection */}
            {(deviceCategory === 'F6' ||
              deviceCategory === 'ESP32_SLAVE') && (
              <select className="input">
                <option>Select slave</option>
                <option>Primary</option>
                {Array.from({ length: 32 }).map((_, i) => (
                  <option key={i}>{i + 1}</option>
                ))}
              </select>
            )}

            {/* Battery Config */}
            <div>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={batteryEnabled}
                  onChange={e => setBatteryEnabled(e.target.checked)}
                />
                Enable Battery Config
              </label>
            </div>

            {batteryEnabled && (
              <div className="grid grid-cols-2 gap-4">
                <input
                  className="input"
                  placeholder="Min Range Battery Value"
                  defaultValue="6"
                />
                <input
                  className="input"
                  placeholder="Max Range Battery Value"
                  defaultValue="8.5"
                />
              </div>
            )}

            {/* Actions */}
            <div className="flex justify-end gap-4 pt-4">
              <button className="bg-blue-600 text-white px-6 py-2 rounded">
                Submit
              </button>
              <button
                onClick={() => setShowAdd(false)}
                className="bg-red-500 text-white px-6 py-2 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* ================= BULK UPLOAD MODAL ================= */}
      {showBulk && (
        <Modal
          title="Bulk Add Factory Devices"
          onClose={() => setShowBulk(false)}
        >
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Upload your factory devices data using CSV or Excel format.
            </p>

            <input type="file" className="border rounded px-3 py-2 w-full" />

            <div className="bg-gray-50 border rounded p-4 text-sm">
              <p className="font-semibold mb-2">Important Notes:</p>
              <ul className="list-disc ml-5 space-y-1">
                <li>Maximum 200 rows</li>
                <li>Column names are case-sensitive</li>
                <li>Unique Device ID required</li>
                <li>Maximum file size: 5MB</li>
                <li>Formats: CSV, Excel (.xlsx)</li>
                <li>
                  slaveId is mandatory for F6 or ESP32_SLAVE category
                </li>
              </ul>
            </div>

            <div className="flex justify-end gap-4">
              <button className="bg-blue-500 text-white px-4 py-2 rounded">
                Upload File
              </button>
              <button className="bg-green-500 text-white px-4 py-2 rounded">
                Get Template
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ================= HELPERS ================= */

function Pagination() {
  return (
    <div className="flex justify-center items-center gap-4 text-sm text-gray-600">
      <span>Items per page</span>
      <select className="border rounded px-2 py-1">
        <option>10</option>
      </select>
      <span>0–0 of 0</span>
      <div className="flex gap-2">
        <button className="border rounded px-2 py-1">⏮</button>
        <button className="border rounded px-2 py-1">◀</button>
        <button className="border rounded px-2 py-1">▶</button>
        <button className="border rounded px-2 py-1">⏭</button>
      </div>
    </div>
  )
}

function Modal({
  title,
  onClose,
  children,
}: {
  title: string
  onClose: () => void
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 bg-black/30 z-50 flex items-center justify-center">
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-lg">
        <div className="flex justify-between items-center px-5 py-3 border-b bg-blue-50">
          <h2 className="font-bold">{title}</h2>
          <button onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="p-5 max-h-[80vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  )
}

/* ================= STYLES ================= */

const btn =
  'flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-full text-sm'

const input =
  'w-full border rounded px-3 py-2 text-sm focus:outline-none'

