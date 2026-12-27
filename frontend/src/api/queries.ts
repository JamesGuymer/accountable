import { useQuery } from '@tanstack/react-query'
import { request } from './client'
import type {
  ContactDetail,
  ContactRow,
  Dashboard,
  DealRow,
  OrganizationDetail,
  OrganizationRow,
  TimelineEntry,
} from './types'

/** Loads a path such as "contacts/3/timeline". Its parts are the key, so everything about a record starts the same. */
function useLoad<T>(...parts: (string | number)[]) {
  return useQuery({ queryKey: parts, queryFn: () => request<T>(`/${parts.join('/')}`) })
}

export const useOrganizations = () => useLoad<OrganizationRow[]>('organizations')
export const useContacts = () => useLoad<ContactRow[]>('contacts')
export const useDeals = () => useLoad<DealRow[]>('deals')
export const useOrganization = (id: number) => useLoad<OrganizationDetail>('organizations', id)
export const useContact = (id: number) => useLoad<ContactDetail>('contacts', id)
export const useDeal = (id: number) => useLoad<DealRow>('deals', id)
export const useTimeline = (kind: 'contacts' | 'deals', id: number) => useLoad<TimelineEntry[]>(kind, id, 'timeline')

/** The figures depend on today's date, so the day is part of the key and a new one loads them again. */
export const useDashboard = (day: string) =>
  useQuery({ queryKey: ['dashboard', day], queryFn: () => request<Dashboard>('/dashboard') })
