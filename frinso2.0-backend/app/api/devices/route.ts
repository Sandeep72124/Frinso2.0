import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET() {
  try {
    const organizations = await prisma.organization.findMany({
      include: {
        devices: {
          orderBy: { lastSeen: 'desc' },
        },
      },
    })

    return NextResponse.json(
      organizations.map((org) => ({
        id: org.id,
        name: org.name,
        devices: org.devices.map((d) => ({
          deviceId: d.deviceId,
          isOnline: d.isOnline,
          lastSeen: d.lastSeen,
          rssi: d.rssi,
        })),
      }))
    )
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to fetch devices' },
      { status: 500 }
    )
  }
}
