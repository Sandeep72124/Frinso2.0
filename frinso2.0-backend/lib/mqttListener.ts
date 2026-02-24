// lib/mqttListener.ts

import { prisma } from '@/lib/prisma'
import { resolveParameters } from '@/lib/parameterResolver'

export async function handleMqttMessage(
  topic: string,
  message: Buffer
) {
  try {
    const payload = JSON.parse(message.toString())

    const imei = payload['Device Id'] || topic.split('/').pop()
    if (!imei) return

    const device = await prisma.deviceProvision.findUnique({
      where: { imeiNumber: imei },
      select: { id: true },
    })
    if (!device) return

    const rawIntVal = payload.Int_val || {}

    // 🔥 MAIN LINE: resolve parameters using Modbus config
    const resolvedValues = await resolveParameters(
      device.id,
      rawIntVal
    )

    // ❌ If nothing valid, don’t save junk
    if (Object.keys(resolvedValues).length === 0) return

    const cleanPayload = {
      ...payload,
      Int_val: resolvedValues,
    }

    await prisma.deviceData.create({
      data: {
        deviceId: device.id,
        rawPayload: payload,
        firmwareVersion: payload.Firm_Ver || null,
        rssi: payload.RSSI || null,
      },
    })

    await prisma.device.update({
      where: { deviceId: imei },
      data: { isOnline: true, lastSeen: new Date() },
    })

    console.log(
      `✅ MQTT saved for ${imei}:`,
      Object.keys(resolvedValues)
    )
  } catch (e) {
    console.error('❌ mqttListener error:', e)
  }
}
