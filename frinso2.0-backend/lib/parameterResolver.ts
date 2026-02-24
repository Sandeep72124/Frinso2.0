// lib/parameterResolver.ts

import { prisma } from '@/lib/prisma'

function normalize(key: string) {
  return key.trim().toLowerCase()
}

export async function resolveParameters(
  deviceId: number,
  incoming: Record<string, any>
): Promise<Record<string, any>> {
  const config = await prisma.modbusConfig.findUnique({
    where: { deviceId },
  })

  if (!config || !config.sensors) return {}

  const map: Record<string, string> = {}

  for (const s of config.sensors as any[]) {
    // map by parameter name
    map[normalize(s.parameterName)] = s.parameterName

    // map by register address if firmware sends register as key
    if (s.registerAddress !== undefined) {
      map[String(s.registerAddress)] = s.parameterName
    }
  }

  const result: Record<string, any> = {}

  for (const [rawKey, value] of Object.entries(incoming)) {
    const finalKey =
      map[normalize(rawKey)] ||
      map[rawKey]

    if (!finalKey) continue   // 🔥 DROP UNKNOWN PARAMS

    result[finalKey] = value
  }

  return result
}
