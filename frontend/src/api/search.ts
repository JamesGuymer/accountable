import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { request } from './client'

/** What `/search` returns. The names match backend/crm/schemas.py. */
export type SearchResult = { id: number; name: string; detail: string | null }
export type SearchGroup = { results: SearchResult[]; total: number }
export type SearchKind = 'organizations' | 'contacts' | 'deals'
export type SearchResults = Record<SearchKind, SearchGroup>

const PAUSE = 250
const SHORTEST = 2

/** The text as it was when the typing last paused. */
function usePaused(text: string) {
  const [paused, setPaused] = useState(text)
  useEffect(() => {
    const timer = setTimeout(() => setPaused(text), PAUSE)
    return () => clearTimeout(timer)
  }, [text])
  return paused
}

/**
 * Searches for the text once the typing pauses, if it has two characters without the spaces around it. The last
 * results stay until the next arrive, and `isCurrent` says whether they are for the text as it is now.
 */
export function useSearch(text: string) {
  const wanted = text.trim()
  const asked = usePaused(wanted)
  const isLongEnough = wanted.length >= SHORTEST
  const { data, error, isPlaceholderData } = useQuery({
    queryKey: ['search', asked],
    queryFn: () => request<SearchResults>(`/search?q=${encodeURIComponent(asked)}`),
    enabled: asked.length >= SHORTEST,
    placeholderData: keepPreviousData,
  })
  return {
    wanted,
    results: isLongEnough ? data : undefined,
    error: isLongEnough ? error : null,
    isCurrent: isLongEnough && asked === wanted && !!data && !isPlaceholderData,
  }
}
