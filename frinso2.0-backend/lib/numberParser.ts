export function parseNumber(value: any): number | null {
  if (value === null || value === undefined) return null

  if (typeof value === 'string') {
    if (value.toUpperCase() === 'ERROR') return null
    const n = parseFloat(value)
    return isNaN(n) ? null : n
  }

  if (typeof value === 'number') return value

  return null
}
