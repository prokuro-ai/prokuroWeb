/** "Dec 3, 2026" from a YYYY-MM-DD field, without a timezone shift. */
export function formatPostDate(iso: string): string {
  const [year, month, day] = iso.split('-').map(Number)
  return new Date(year!, (month ?? 1) - 1, day).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}
