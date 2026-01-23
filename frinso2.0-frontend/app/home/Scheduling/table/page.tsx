'use client'

import { useState } from 'react'
import {
  Download,
  Plus,
  Upload,
  X,
} from 'lucide-react'

export default function ScheduleTablePage() {
  const [showAdd, setShowAdd] = useState(false)
  const [showBulk, setShowBulk] = useState(false)

  return (
    <div className="p-6 space-y-6">

      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <input
          type="text"
          placeholder="Search..."
          className="w-full md:w-96 border rounded-full px-4 py-2 text-sm focus:outline-none"
        />

        <div className="flex gap-3">
          <button className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm flex items-center gap-2">
            <Download size={16} /> Export Data
          </button>

          <button
            onClick={() => setShowAdd(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm flex items-center gap-2"
          >
            <Plus size={16} /> Add New
          </button>

          <button
            onClick={() => setShowBulk(true)}
            className="bg-blue-600 text-white px-4 py-2 rounded-full text-sm flex items-center gap-2"
          >
            <Upload size={16} /> Bulk Add
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b">
            <tr>
              {[
                'S.NO',
                'Schedule Name',
                'Device Name',
                'Email Id',
                'Schedule Type',
                'Email Status',
                'Working Days',
                'Cooldown Duration',
                'Command Status',
                'Status',
                'Action',
              ].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold text-gray-700">
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            <tr>
              <td colSpan={11} className="text-center py-10 text-gray-500">
                No data available
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-4 text-sm text-gray-600">
        <span>Items per page</span>
        <select className="border rounded px-2 py-1">
          <option>10</option>
          <option>25</option>
        </select>
        <span>0–0 of 0</span>
        <div className="flex gap-2">
          <button className="border rounded px-2 py-1">⏮</button>
          <button className="border rounded px-2 py-1">◀</button>
          <button className="border rounded px-2 py-1">▶</button>
          <button className="border rounded px-2 py-1">⏭</button>
        </div>
      </div>

      {/* ================= ADD SCHEDULE MODAL ================= */}
      {showAdd && (
        <Modal title="Scheduling Form" onClose={() => setShowAdd(false)}>
          <div className="space-y-4">

            <input className="input" placeholder="Scheduling Name" />
            <select className="input">
              <option>Select Device</option>
            </select>

            <div>
              <label className="font-semibold text-sm">Working Days</label>
              <div className="flex gap-2 mt-2">
                <select className="input flex-1">
                  <option>Select Day</option>
                </select>
                <input className="input flex-1" placeholder="Schedule On" />
                <input className="input flex-1" placeholder="Schedule Off" />
              </div>
            </div>

            <input className="input" placeholder="Cool down interval (in minutes)" />
            <input className="input" placeholder="Off command interval (in minutes)" />

            <select className="input">
              <option>Select Sensor</option>
            </select>

            <input className="input" placeholder="Set Value" />

            <select className="input">
              <option>Select Operator</option>
              <option>&gt;</option>
              <option>&gt;=</option>
              <option>&lt;</option>
              <option>&lt;=</option>
              <option>==</option>
              <option>!=</option>
            </select>

            <input className="input" placeholder="Email" />
            <input className="input" placeholder="Event Message" />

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
        <Modal title="Bulk Add Scheduling" onClose={() => setShowBulk(false)}>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              Upload your schedule data using CSV or Excel format.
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

/* ================= REUSABLE MODAL ================= */
function Modal({
  title,
  children,
  onClose,
}: {
  title: string
  children: React.ReactNode
  onClose: () => void
}) {
  return (
    <div className="fixed inset-0 bg-black/30 flex items-center justify-center z-50">
      <div className="bg-white w-full max-w-2xl rounded-xl shadow-lg">
        <div className="flex justify-between items-center px-5 py-3 border-b">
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

/* ================= INPUT STYLE ================= */
const inputStyle =
  'w-full border rounded px-3 py-2 text-sm focus:outline-none'

declare global {
  namespace JSX {
    interface IntrinsicElements {
      input: any
      select: any
    }
  }
}

