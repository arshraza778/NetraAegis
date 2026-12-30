/** Wording deliberately describes visual similarity, never identity. */
export function confidenceTone(c: number) {
  if (c >= 0.75) return { label: 'Strong visual similarity', text: 'text-success', bar: 'bg-success' }
  if (c >= 0.55) return { label: 'Moderate visual similarity', text: 'text-warning', bar: 'bg-warning' }
  return { label: 'Weak visual similarity', text: 'text-destructive', bar: 'bg-destructive' }
}
