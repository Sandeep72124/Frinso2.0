import { prisma } from '@/lib/prisma'
import { checkOfflineAlerts } from '@/lib/deviceAlerts'

export function startOfflineDetector() {
  setInterval(async () => {
    const OFFLINE_TIMEOUT = 2 * 60 * 1000

    await prisma.device.updateMany({
      where: {
        lastSeen: {
          lt: new Date(Date.now() - OFFLINE_TIMEOUT),
        },
      },
      data: {
        isOnline: false,
      },
    })

    await checkOfflineAlerts()
  }, 60 * 1000)
}
