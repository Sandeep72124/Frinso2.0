'use client'

export default function AdmassPage() {
  return (
    <div className="p-6 space-y-6 bg-gray-50 min-h-screen">

      {/* Top Bar */}
      <div className="flex flex-wrap justify-between items-center gap-4">
        <input
          type="text"
          placeholder="Search..."
          className="w-[420px] border border-gray-300 rounded-full px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
        />

        <button className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2 rounded-full text-sm shadow hover:bg-blue-700 transition">
          ⬇ Export Data
        </button>
      </div>

      {/* Table Card */}
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden">

        <table className="w-full text-sm">
          <thead className="bg-gray-100 border-b">
            <tr>
              {[
                'S.NO',
                'IMEI',
                'Device Name',
                'Last Publish Time',
                'Status',
                'Action',
              ].map(head => (
                <th
                  key={head}
                  className="px-4 py-3 text-left font-semibold text-gray-700"
                >
                  {head}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            <tr>
              <td colSpan={6} className="text-center py-12 text-gray-500">
                No Admass devices available
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex justify-center items-center gap-4 text-sm text-gray-600">
        <span>Items per page</span>

        <select className="border rounded px-2 py-1 focus:outline-none">
          <option>10</option>
          <option>25</option>
        </select>

        <span>0–0 of 0</span>

        <div className="flex gap-2">
          <button className="border rounded px-2 py-1 text-gray-400 cursor-not-allowed">
            ⏮
          </button>
          <button className="border rounded px-2 py-1 text-gray-400 cursor-not-allowed">
            ◀
          </button>
          <button className="border rounded px-2 py-1 text-gray-400 cursor-not-allowed">
            ▶
          </button>
          <button className="border rounded px-2 py-1 text-gray-400 cursor-not-allowed">
            ⏭
          </button>
        </div>
      </div>
    </div>
  )
}
