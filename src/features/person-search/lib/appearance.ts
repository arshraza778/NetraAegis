import type { Appearance, ClothingColor, ClothingItem, ClothingSlot } from '../types'

/** Display colours for clothing swatches and silhouettes. */
export const COLOR_HEX: Record<ClothingColor, string> = {
  black: '#24242b',
  white: '#e6e6ea',
  grey: '#85858f',
  blue: '#3b6fd6',
  navy: '#283a68',
  red: '#c23b32',
  maroon: '#6e2130',
  green: '#2f8f55',
  yellow: '#e0b52a',
  orange: '#d9762b',
  brown: '#7a5232',
  khaki: '#b59f6b',
  beige: '#d3c49f',
}

const COLOR_WORDS: Record<string, ClothingColor> = {
  black: 'black',
  dark: 'black',
  white: 'white',
  grey: 'grey',
  gray: 'grey',
  blue: 'blue',
  navy: 'navy',
  red: 'red',
  maroon: 'maroon',
  green: 'green',
  olive: 'green',
  yellow: 'yellow',
  orange: 'orange',
  brown: 'brown',
  khaki: 'khaki',
  beige: 'beige',
  cream: 'beige',
}

/** Colours a camera could plausibly confuse (lighting, compression). */
const SIMILAR_COLORS: [ClothingColor, ClothingColor][] = [
  ['blue', 'navy'],
  ['navy', 'black'],
  ['black', 'grey'],
  ['white', 'beige'],
  ['khaki', 'beige'],
  ['khaki', 'brown'],
  ['red', 'maroon'],
  ['red', 'orange'],
  ['yellow', 'orange'],
]

interface GarmentDef {
  slot: ClothingSlot
  garment: string
  /** Related garments that count as a partial match */
  family: string
}

const GARMENTS: Record<string, GarmentDef> = {
  jacket: { slot: 'upper', garment: 'jacket', family: 'outer' },
  coat: { slot: 'upper', garment: 'jacket', family: 'outer' },
  hoodie: { slot: 'upper', garment: 'hoodie', family: 'outer' },
  sweatshirt: { slot: 'upper', garment: 'hoodie', family: 'outer' },
  sweater: { slot: 'upper', garment: 'sweater', family: 'outer' },
  shirt: { slot: 'upper', garment: 'shirt', family: 'top' },
  't-shirt': { slot: 'upper', garment: 't-shirt', family: 'top' },
  tshirt: { slot: 'upper', garment: 't-shirt', family: 'top' },
  tee: { slot: 'upper', garment: 't-shirt', family: 'top' },
  top: { slot: 'upper', garment: 'shirt', family: 'top' },
  kurta: { slot: 'upper', garment: 'kurta', family: 'top' },
  uniform: { slot: 'upper', garment: 'uniform shirt', family: 'top' },
  jeans: { slot: 'lower', garment: 'jeans', family: 'long' },
  denim: { slot: 'lower', garment: 'jeans', family: 'long' },
  trousers: { slot: 'lower', garment: 'trousers', family: 'long' },
  pants: { slot: 'lower', garment: 'trousers', family: 'long' },
  joggers: { slot: 'lower', garment: 'trousers', family: 'long' },
  pyjama: { slot: 'lower', garment: 'pyjama', family: 'long' },
  pajama: { slot: 'lower', garment: 'pyjama', family: 'long' },
  shorts: { slot: 'lower', garment: 'shorts', family: 'short' },
  skirt: { slot: 'lower', garment: 'skirt', family: 'short' },
  shoes: { slot: 'footwear', garment: 'shoes', family: 'closed' },
  shoe: { slot: 'footwear', garment: 'shoes', family: 'closed' },
  sneakers: { slot: 'footwear', garment: 'sneakers', family: 'closed' },
  trainers: { slot: 'footwear', garment: 'sneakers', family: 'closed' },
  boots: { slot: 'footwear', garment: 'boots', family: 'closed' },
  sandals: { slot: 'footwear', garment: 'sandals', family: 'open' },
  slippers: { slot: 'footwear', garment: 'sandals', family: 'open' },
  chappals: { slot: 'footwear', garment: 'sandals', family: 'open' },
  backpack: { slot: 'accessory', garment: 'backpack', family: 'bag' },
  bag: { slot: 'accessory', garment: 'bag', family: 'bag' },
  cap: { slot: 'accessory', garment: 'cap', family: 'headwear' },
  hat: { slot: 'accessory', garment: 'cap', family: 'headwear' },
  helmet: { slot: 'accessory', garment: 'helmet', family: 'headwear' },
  umbrella: { slot: 'accessory', garment: 'umbrella', family: 'umbrella' },
}

const familyOf = (garment: string) => Object.values(GARMENTS).find((g) => g.garment === garment)?.family

export const SUPPORTED_COLORS = Object.keys(COLOR_HEX) as ClothingColor[]
export const SUPPORTED_GARMENTS = [...new Set(Object.values(GARMENTS).map((g) => g.garment))]

export interface ParsedDescription {
  terms: { label: string; item: ClothingItem }[]
  /** Words that look meaningful but the demo matcher does not understand */
  ignored: string[]
}

const STOP_WORDS = new Set([
  'a', 'an', 'and', 'the', 'with', 'wearing', 'in', 'person', 'man', 'woman', 'someone', 'who', 'is', 'was',
  'has', 'having', 'carrying', 'of', 'on', 'or', 'pair', 'light', 'pale', 'bright', 'coloured', 'colored',
])

/**
 * SCRIPTED keyword parser: finds "<colour> <garment>" pairs in free text.
 * It is a demo stand-in for a real vision-language model.
 */
export function parseDescription(text: string): ParsedDescription {
  const tokens = text
    .toLowerCase()
    .replace(/t shirt/g, 't-shirt')
    .split(/[^a-z-]+/)
    .filter(Boolean)
  const terms: ParsedDescription['terms'] = []
  const ignored: string[] = []
  let pendingColor: { word: string; color: ClothingColor } | null = null

  for (const token of tokens) {
    const word = token.endsWith('s') && !GARMENTS[token] && GARMENTS[token.slice(0, -1)] ? token.slice(0, -1) : token
    if (COLOR_WORDS[word]) {
      pendingColor = { word, color: COLOR_WORDS[word] }
      continue
    }
    const def = GARMENTS[word]
    if (def) {
      terms.push({
        label: pendingColor ? `${pendingColor.word} ${token}` : token,
        item: { slot: def.slot, garment: def.garment, color: pendingColor?.color },
      })
      pendingColor = null
      continue
    }
    if (!STOP_WORDS.has(word) && word.length > 2) ignored.push(token)
  }
  if (pendingColor) ignored.push(pendingColor.word)
  return { terms, ignored: [...new Set(ignored)] }
}

function colorScore(wanted: ClothingColor | undefined, seen: ClothingColor | undefined) {
  if (!wanted) return 1
  if (!seen) return 0
  if (wanted === seen) return 1
  return SIMILAR_COLORS.some(([a, b]) => (a === wanted && b === seen) || (a === seen && b === wanted)) ? 0.5 : 0
}

function garmentScore(wanted: string, seen: string) {
  if (wanted === seen) return 1
  return familyOf(wanted) === familyOf(seen) ? 0.6 : 0
}

/** Compare one requested clothing item with an appearance; returns the best observed item. */
export function matchItem(item: ClothingItem, appearance: Appearance): { score: number; observed?: ClothingItem } {
  const candidates =
    item.slot === 'accessory' ? appearance.accessories : [appearance[item.slot as Exclude<ClothingSlot, 'accessory'>]]
  let best: { score: number; observed?: ClothingItem } = { score: 0 }
  for (const seen of candidates) {
    const g = garmentScore(item.garment, seen.garment)
    if (g === 0) continue
    const score = Math.round(g * colorScore(item.color, seen.color) * 100) / 100
    if (score > best.score) best = { score, observed: seen }
  }
  // Right slot but wrong garment type still tells us something (e.g. colour of the top)
  if (best.score === 0 && item.slot !== 'accessory' && item.color) {
    const seen = appearance[item.slot as Exclude<ClothingSlot, 'accessory'>]
    const c = colorScore(item.color, seen.color)
    if (c > 0) best = { score: Math.round(0.35 * c * 100) / 100, observed: seen }
  }
  return best
}

export const itemLabel = (item: ClothingItem) => [item.color, item.garment].filter(Boolean).join(' ')

export function appearanceItems(a: Appearance): ClothingItem[] {
  return [a.upper, a.lower, a.footwear, ...a.accessories]
}

export function describeAppearance(a: Appearance) {
  const main = `${itemLabel(a.upper)}, ${itemLabel(a.lower)} and ${itemLabel(a.footwear)}`
  return a.accessories.length ? `${main}; ${a.accessories.map(itemLabel).join(', ')}` : main
}

export const SLOT_LABELS: Record<ClothingSlot, string> = {
  upper: 'Upper body',
  lower: 'Lower body',
  footwear: 'Footwear',
  accessory: 'Carried / worn',
}
