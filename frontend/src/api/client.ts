/** Why a request failed. `status` is 0 when the server couldn't be reached. */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message)
  }
}

const UNREACHABLE = "The server isn't answering. Check that Accountable is still running, then try again."

export async function request<T>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(UNREACHABLE, 0)
  })
  if (!response.ok) throw new ApiError(await reason(response), response.status)
  return response.status === 204 ? (undefined as T) : response.json()
}

/** The API explains a refusal in `detail`, which is a list when a field is invalid. */
async function reason(response: Response) {
  if (response.status >= 500) return UNREACHABLE
  const { detail } = await response.json()
  return typeof detail === 'string' ? detail : detail.map((problem: { msg: string }) => problem.msg).join('. ')
}
