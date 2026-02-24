import { prisma } from '@/lib/prisma'
import { normalizeByTemplate } from '@/app/services/sensorNormalizer'

export async function handleMqttMessage(topic: string, payload: any) {
  const imei = payload['Device Id']
  if (!imei) return

  const device = await prisma.deviceProvision.findUnique({
    where: { imeiNumber: imei },
    include: {
      template: {
        include: {
          solution: {
            include: { parameters: true },
          },
        },
      },
    },
  })

  if (!device || !device.template?.solution) return

  // 1️⃣ Save RAW data (ALWAYS)
  await prisma.deviceData.create({
    data: {
      deviceId: device.id,
      rawPayload: payload,
      mqttPayload: payload,
      firmwareVersion: payload.Firm_Ver,
      rssi: payload.RSSI,
    },
  })

  // 2️⃣ Normalize using TEMPLATE mapping
  const normalized = normalizeByTemplate(
    payload,
    device.template.solution.parameters
  )

  console.log('✅ NORMALIZED DATA:', normalized)

  /**
   * Example output:
   * {
   *   Inst_flow_rate: 0.0,
   *   Pos_Cumu_Flow_Int: 0.0,
   *   Pos_Cumu_Flow_Dec: null
   * }
   */

  // ⛔ Stop here for now (as per your requirement)
  // Later this feeds aggregation / download
}
