import { SolutionParameter } from '@prisma/client'

export function normalizeByTemplate(
  rawPayload: any,
  parameters: SolutionParameter[]
) {
  const result: Record<string, number | null> = {}

  const intVal = rawPayload?.Int_val || {}

  for (const p of parameters) {
    const rawKey = p.rawSource
    if (!rawKey) continue

    const rawValue = intVal[rawKey]

    if (
      rawValue === undefined ||
      rawValue === null ||
      rawValue === 'ERROR'
    ) {
      result[p.name] = null
      continue
    }

    const num = parseFloat(rawValue)
    if (isNaN(num)) {
      result[p.name] = null
      continue
    }

    result[p.name] = num * (p.scaling || 1)
  }

  return result
}
