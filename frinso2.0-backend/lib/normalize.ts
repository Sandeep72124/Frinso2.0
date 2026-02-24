export function normalizeKey(key: string) {
  return key
    .toLowerCase()
    .replace(/[\s_]+/g, '')   // space + underscore remove
    .replace(/[^a-z0-9]/g, '') // safety
}
