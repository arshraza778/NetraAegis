import { createStore, useStore } from '@/lib/create-store'

import { runSearch } from './lib/search-engine'
import type { SearchFilters, SearchHistoryEntry, SearchMethod, SubmittedQuery, UploadedImage } from './types'

export const DEFAULT_FILTERS: SearchFilters = {
  range: '24h',
  from: '',
  to: '',
  cameraIds: [],
  zone: 'all',
  minConfidence: 0,
}

export const SEARCH_DELAY_MS = 900
const HISTORY_KEY = 'vi.personSearch.history.v1'
const SESSION_KEY = 'vi.personSearch.session.v1'
const HISTORY_LIMIT = 12

interface PersonSearchState {
  method: SearchMethod
  description: string
  image: UploadedImage | null
  filters: SearchFilters
  status: 'idle' | 'searching' | 'done'
  submitted: SubmittedQuery | null
  history: SearchHistoryEntry[]
  /** Last result opened, highlighted when returning to the list */
  selectedId: string | null
}

function read<T>(storage: () => Storage, key: string, fallback: T): T {
  try {
    const raw = storage().getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(storage: () => Storage, key: string, value: unknown) {
  try {
    storage().setItem(key, JSON.stringify(value))
  } catch {
    /* storage unavailable or full — keep working in memory */
  }
}

const local = () => window.localStorage
const session = () => window.sessionStorage

type SessionSnapshot = Pick<PersonSearchState, 'method' | 'description' | 'image' | 'filters' | 'submitted'>

const restored = read<Partial<SessionSnapshot>>(session, SESSION_KEY, {})

export const personSearchStore = createStore<PersonSearchState>({
  method: restored.method ?? 'description',
  description: restored.description ?? '',
  image: restored.image ?? null,
  filters: { ...DEFAULT_FILTERS, ...restored.filters },
  status: restored.submitted ? 'done' : 'idle',
  submitted: restored.submitted ?? null,
  history: read<SearchHistoryEntry[]>(local, HISTORY_KEY, []),
  selectedId: null,
})

let lastHistory = personSearchStore.getState().history
personSearchStore.subscribe(() => {
  const s = personSearchStore.getState()
  write(session, SESSION_KEY, {
    method: s.method,
    description: s.description,
    image: s.image,
    filters: s.filters,
    submitted: s.submitted,
  } satisfies SessionSnapshot)
  if (s.history !== lastHistory) {
    lastHistory = s.history
    write(local, HISTORY_KEY, s.history)
  }
})

export function usePersonSearch<S>(selector: (s: PersonSearchState) => S) {
  return useStore(personSearchStore, selector)
}

const set = personSearchStore.setState
const uid = (prefix: string) => `${prefix}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
let searchTimer: number | undefined

function sameSearch(a: SearchHistoryEntry, b: SearchHistoryEntry) {
  return (
    a.method === b.method &&
    a.description === b.description &&
    a.image?.dataUrl === b.image?.dataUrl &&
    JSON.stringify(a.filters) === JSON.stringify(b.filters)
  )
}

export function canSearch(s: Pick<PersonSearchState, 'method' | 'description' | 'image'>) {
  return s.method === 'image' ? s.image !== null : s.description.trim().length > 0
}

export const personSearchActions = {
  setMethod: (method: SearchMethod) => set({ method }),
  setDescription: (description: string) => set({ description }),
  setImage: (image: UploadedImage | null) => set({ image }),
  setFilters: (patch: Partial<SearchFilters>) => set((s) => ({ filters: { ...s.filters, ...patch } })),
  resetFilters: () => set({ filters: DEFAULT_FILTERS }),
  select: (selectedId: string | null) => set({ selectedId }),

  /** Run the scripted search after a short simulated delay. */
  submit() {
    const s = personSearchStore.getState()
    if (!canSearch(s) || s.status === 'searching') return
    const query: SubmittedQuery = {
      id: uid('q'),
      method: s.method,
      description: s.description.trim(),
      image: s.method === 'image' ? s.image : null,
      ranAt: Date.now(),
    }
    set({ status: 'searching' })
    window.clearTimeout(searchTimer)
    searchTimer = window.setTimeout(() => {
      const filters = personSearchStore.getState().filters
      const entry: SearchHistoryEntry = {
        id: query.id,
        createdAt: query.ranAt,
        method: query.method,
        description: query.description,
        image: query.image,
        filters,
        resultCount: runSearch(query, filters, Date.now()).length,
      }
      set((state) => ({
        status: 'done',
        submitted: query,
        selectedId: null,
        // Re-running an identical search moves it to the top instead of duplicating it
        history: [entry, ...state.history.filter((h) => !sameSearch(h, entry))].slice(0, HISTORY_LIMIT),
      }))
    }, SEARCH_DELAY_MS)
  },

  /** Clear the query, image, filters and results (history is kept). */
  clear() {
    window.clearTimeout(searchTimer)
    set({ description: '', image: null, filters: DEFAULT_FILTERS, status: 'idle', submitted: null, selectedId: null })
  },

  /** Load a previous search into the form and run it again. */
  rerun(entry: SearchHistoryEntry) {
    set({
      method: entry.method,
      description: entry.description,
      image: entry.image,
      filters: { ...DEFAULT_FILTERS, ...entry.filters },
    })
    personSearchActions.submit()
  },

  removeHistory: (id: string) => set((s) => ({ history: s.history.filter((h) => h.id !== id) })),
  clearHistory: () => set({ history: [] }),
}
