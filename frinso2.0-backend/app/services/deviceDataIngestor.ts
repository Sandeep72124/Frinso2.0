import { prisma } from '@/lib/prisma'
import { resolveParameter } from '@/lib/parameterResolver'

export async function ingestDeviceData(
  imei: string,
  rawPayload: Record<string, any>
) {
  const device = await prisma.deviceProvision.findUnique({
    where: { imeiNumber: imei },
    include: {
      template: {
        include: {
          solution: {
            include: {
              parameters: true, // SolutionParameter[]
            },
          },
        },
      },
    },
  })

  if (!device || !device.template) {
    console.warn(`Device/template not found for IMEI ${imei}`)
    return
  }

  const parameters = device.template.solution.parameters

  // 🔹 Build processed parameter object
  const processedData: Record<string, number> = {}

  for (const param of parameters) {
    const value = resolveParameter(rawPayload, param)

    if (value === null) continue

    processedData[param.name] = value
  }

  // 🔹 Store in DeviceData (existing table)
  await prisma.deviceData.create({
    data: {
      deviceId: device.id,
      rawPayload: processedData, // ✅ PROCESSED DATA
      mqttPayload: rawPayload,   // optional: keep raw for debug
    },
  })
}
