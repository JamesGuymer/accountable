import { QueryClient } from '@tanstack/react-query'
import { ApiError } from './client'

/** A record that's missing or invalid stays that way, so only the server's own failures are worth another try. */
const canRetry = (error: Error) => !(error instanceof ApiError) || error.status === 0 || error.status >= 500

export const createQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      // The server can be on this computer, where a browser that's offline still reaches it, so nothing waits
      // for the internet to come back. On Render, a request made offline fails and says so.
      queries: { networkMode: 'always', retry: (count, error) => count < 2 && canRetry(error), retryDelay: 500 },
      // One scope makes the saves run one at a time, in order.
      mutations: { networkMode: 'always', scope: { id: 'save' } },
    },
  })
