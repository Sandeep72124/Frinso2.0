'use client'

import { useState } from 'react'
import { Download, Plus, X } from 'lucide-react'

export default function AssignDevicePage() {
  const [showAssign, setShowAssign] = useState(false)

  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">

      {/* Top Bar */}
      <div className="flex justify-between items-center gap-4">
        <input
          type="text"
          placeholder="Search..."
          className="w-[420px] border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <div className="flex gap-3">
          <button className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-full text-sm shadow hover:bg-blue-700 transition">
            <Download size={16} /> Export Data
          </button>

          <button
            onClick={() => setShowAssign(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-full text-sm shadow hover:bg-blue-700 transition"
          >
            <Plus size={16} /> Add New
          </button>
        </div>
      </div>

      {/* Empty Content Area (as per screenshot) */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm h-[70vh]" />

      {/* ================= ASSIGN DEVICE MODAL ================= */}
      {showAssign && (
        <Modal title="Assign Device Form" onClose={() => setShowAssign(false)}>
          <div className="space-y-4">

            <select className="input">
              <option>Select Device</option>
              {/* dynamic device list later */}
            </select>

            <select className="input">
              <option>Select User</option>
              {/* dynamic user list later */}
            </select>

            <div className="flex justify-end gap-4 pt-6">
              <button className="bg-blue-600 text-white px-6 py-2 rounded">
                Submit
              </button>
              <button
                onClick={() => setShowAssign(false)}
                className="bg-red-500 text-white px-6 py-2 rounded"
              >
                Cancel
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  )
}

/* ================= MODAL ================= */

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
      <div className="bg-white w-full max-w-xl rounded-xl shadow-lg">
        <div className="flex justify-between items-center px-5 py-3 border-b bg-blue-50">
          <h2 className="font-bold">{title}</h2>
          <button onClick={onClose}>
            <X />
          </button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  )
}

/* ================= INPUT STYLE ================= */

const input =
  'w-full border rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
