import { prisma } from '@/lib/prisma'

export async function processRealTimeAlerts(
  device: any,
  payload: Record<string, number>
) {
  if (!payload || Object.keys(payload).length === 0) return

  // 1️⃣ Load active alerts for device
  const alerts = await prisma.realTimeAlert.findMany({
    where: {
      deviceProvisionId: device.id,
      alertStatus: true
    }
  })

  for (const alert of alerts) {
    const value = payload[alert.sensorName]
    if (value === undefined) continue

    let triggered = false

    switch (alert.operator) {
      case '>':  triggered = value > alert.triggerValue; break
      case '<':  triggered = value < alert.triggerValue; break
      case '>=': triggered = value >= alert.triggerValue; break
      case '<=': triggered = value <= alert.triggerValue; break
      case '==': triggered = value === alert.triggerValue; break
    }

    if (!triggered) continue

    // 2️⃣ Prevent alert spamming
    const lastAlert = await prisma.eventLog.findFirst({
      where: {
        deviceName: device.deviceName,
        eventType: 'REALTIME_ALERT',
        description: { contains: alert.alertName }
      },
      orderBy: { createdAt: 'desc' }
    })

    if (!alert.repeatNotification && lastAlert) continue

    // 3️⃣ Save alert event
    await prisma.eventLog.create({
      data: {
        eventType: 'REALTIME_ALERT',
        user: alert.email,
        deviceName: device.deviceName,
        description: `🚨 ${alert.alertName}: ${alert.sensorName} = ${value} ${alert.operator} ${alert.triggerValue}`,
        status: 'triggered'
      }
    })

    // 4️⃣ (Optional) update alert timestamp
    await prisma.realTimeAlert.update({
      where: { id: alert.id },
      data: { updatedAt: new Date() }
    })

    console.log(`🚨 ALERT TRIGGERED: ${alert.alertName}`)
  }
}
