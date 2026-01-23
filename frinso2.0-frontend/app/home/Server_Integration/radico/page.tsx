'use client'
import { Download } from 'lucide-react'

export default function Radico_ServerPage() {
  return (
    <div className="p-6 space-y-5">

      <div className="flex justify-between items-center">
        <input
          placeholder="Search..."
          className="w-96 border rounded-full px-4 py-2 text-sm"
        />
        <button className="bg-blue-600 text-white px-4 py-2 rounded-full flex items-center gap-2 text-sm">
          <Download size={16} /> Export Data
        </button>
      </div>

      <div className="bg-white border rounded-xl shadow-sm">
        <table className="w-full text-sm">
          <thead className="border-b">
            <tr>
              {[
                'S.NO',
                'Device Name',
                'IMEI No.',
                'Org Name',
                'Vendor Name',
                'User Name',
                'Status',
                'Last Publish Time',
              ].map(h => (
                <th key={h} className="px-4 py-3 text-left font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td colSpan={8} className="text-center py-10 text-gray-500">
                No Radico server data available
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <Pagination />
    </div>
  )
}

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
