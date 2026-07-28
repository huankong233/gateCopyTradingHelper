import { ACCOUNT_INFO_ENDPOINT } from '../constants'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

export function isAccountInfoRequest(url: string): boolean {
  try {
    return new URL(url, window.location.href).pathname === ACCOUNT_INFO_ENDPOINT
  }
  catch {
    return false
  }
}

export function parseAccountBalance(body: string): number | undefined {
  try {
    const payload: unknown = JSON.parse(body)
    if (!isRecord(payload) || !isRecord(payload.data))
      return undefined

    const balance = Number(payload.data.total_equity)
    return Number.isFinite(balance) ? balance : undefined
  }
  catch {
    return undefined
  }
}
