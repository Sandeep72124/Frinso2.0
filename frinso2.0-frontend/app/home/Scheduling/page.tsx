import Link from 'next/link'
import { CalendarClock, Table2 } from 'lucide-react'

export default function ACScheduleHome() {
  return (
    <div className="p-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl">

        {/* AC Schedule Stats Card */}
        <Link href="/home/Scheduling/stats">
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition cursor-pointer p-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">
              Ac-Schedule-Stats
            </h2>
            <div className="w-12 h-12 rounded-full bg-purple-100 flex items-center justify-center">
              <CalendarClock className="w-6 h-6 text-purple-600" />
            </div>
          </div>
        </Link>

        {/* Schedule Table Card */}
        <Link href="/home/Scheduling/table">
          <div className="bg-white border border-gray-200 rounded-xl shadow-sm hover:shadow-md transition cursor-pointer p-6 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-800">
              Schedule Table
            </h2>
            <div className="w-12 h-12 rounded-full bg-yellow-100 flex items-center justify-center">
              <Table2 className="w-6 h-6 text-yellow-600" />
            </div>
          </div>
        </Link>

      </div>
    </div>
  )
}
