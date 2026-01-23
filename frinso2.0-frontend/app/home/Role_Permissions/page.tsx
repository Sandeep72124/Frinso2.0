'use client'

import { useState } from 'react'
import { Download, Plus, X } from 'lucide-react'

export default function RolePermissionPage() {
  const [showRoleForm, setShowRoleForm] = useState(false)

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
            onClick={() => setShowRoleForm(true)}
            className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-full text-sm shadow hover:bg-blue-700 transition"
          >
            <Plus size={16} /> Add New
          </button>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b bg-gray-100">
            <tr>
              {['S.NO', 'ROLE NAME', 'DASHBOARD NAME', 'ACTION'].map(h => (
                <th
                  key={h}
                  className="px-4 py-3 text-left font-semibold text-gray-700"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            <tr>
              <td colSpan={4} className="text-center py-12 text-gray-500">
                No role permissions available
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex justify-center items-center gap-4 text-sm text-gray-600">
        <span>Items per page</span>
        <select className="border rounded px-2 py-1">
          <option>10</option>
        </select>
        <span>0–0 of 0</span>

        <div className="flex gap-2">
          <button className="border rounded px-2 py-1 text-gray-400">⏮</button>
          <button className="border rounded px-2 py-1 text-gray-400">◀</button>
          <button className="border rounded px-2 py-1 text-gray-400">▶</button>
          <button className="border rounded px-2 py-1 text-gray-400">⏭</button>
        </div>
      </div>

      {/* ================= ROLE FORM MODAL ================= */}
      {showRoleForm && (
        <Modal title="Role Form" onClose={() => setShowRoleForm(false)}>
          <div className="space-y-4">

            <select className="input">
              <option value="">Dashboard Name</option>
              <option>Super Admin Dashboard</option>
              <option>Sub Admin Dashboard</option>
              <option>Organization Dashboard</option>
              <option>Vendor Dashboard</option>
              <option>End User Dashboard</option>
            </select>

            <input className="input" placeholder="Role Name" />

            <input className="input" placeholder="Description" />

            <select className="input">
              <option value="">Access Level</option>
              <option>Read</option>
              <option>Write</option>
              <option>Full Access</option>
            </select>

            <div className="flex justify-end gap-4 pt-6">
              <button className="bg-blue-600 text-white px-6 py-2 rounded">
                Submit
              </button>
              <button
                onClick={() => setShowRoleForm(false)}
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
