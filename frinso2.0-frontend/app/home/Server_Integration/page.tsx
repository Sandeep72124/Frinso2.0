import Link from 'next/link'
import { ArrowUp, Radio, Shield } from 'lucide-react'

export default function ServerHomePage() {
  return (
    <div className="p-6">
      <div className="bg-white border rounded-xl p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">

          <Link href="/home/Server_Integration/hwra">
            <div className="border rounded-lg p-5 flex justify-between items-center cursor-pointer hover:shadow-md">
              <div>
                <p className="text-sm text-gray-600 font-semibold">HWRA</p>
                <p className="text-xl font-bold">0</p>
              </div>
              <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                <ArrowUp className="text-purple-600" />
              </div>
            </div>
          </Link>

          <Link href="/home/Server_Integration/radico">
            <div className="border rounded-lg p-5 flex justify-between items-center cursor-pointer hover:shadow-md">
              <div>
                <p className="text-sm text-gray-600 font-semibold">Radico</p>
                <p className="text-xl font-bold">0</p>
              </div>
              <div className="w-10 h-10 bg-yellow-100 rounded-full flex items-center justify-center">
                <Radio className="text-yellow-600" />
              </div>
            </div>
          </Link>

          <Link href="/home/Server_Integration/tata">
            <div className="border rounded-lg p-5 flex justify-between items-center cursor-pointer hover:shadow-md">
              <div>
                <p className="text-sm text-gray-600 font-semibold">TATA</p>
                <p className="text-xl font-bold">0</p>
              </div>
              <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center">
                <Shield className="text-indigo-600" />
              </div>
            </div>
          </Link>

        </div>
      </div>
    </div>
  )
}
