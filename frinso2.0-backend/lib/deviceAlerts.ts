import { prisma } from '@/lib/prisma'

export async function checkOfflineAlerts() {
  const OFFLINE_TIMEOUT = 2 * 60 * 1000

  const offlineDevices = await prisma.device.findMany({
    where: {
      isOnline: false,
      lastSeen: {
        lt: new Date(Date.now() - OFFLINE_TIMEOUT),
      },
    },
  })

  for (const device of offlineDevices) {
    console.warn('🚨 DEVICE OFFLINE:', device.deviceId)

    // later: email / SMS / WhatsApp
  }
}
