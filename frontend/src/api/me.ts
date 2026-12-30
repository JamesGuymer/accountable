import { useQuery } from '@tanstack/react-query'
import { request } from './client'

/** The signed-in person. `name` is null without a display name. */
export type Me = { name: string | null; email: string }

export const useMe = () => useQuery({ queryKey: ['me'], queryFn: () => request<Me>('/me') })
