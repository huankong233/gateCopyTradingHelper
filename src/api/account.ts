import type { AccountInfo } from '../types'
import { FUTURES_STATISTIC_URL, TRADFI_ACCOUNT_INFO_URL } from '../constants'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseFiniteNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string')
    return undefined

  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

export function parseTradfiAccountInfo(body: string): AccountInfo | undefined {
  try {
    const payload: unknown = JSON.parse(body)
    if (!isRecord(payload) || !isRecord(payload.data))
      return undefined

    const totalEquity = parseFiniteNumber(payload.data.total_equity)
    const totalFollowAmount = parseFiniteNumber(payload.data.total_follow_amount)
    const totalUnrealizedPnl = parseFiniteNumber(payload.data.total_unrealized_pnl)
    const totalRealizedPnl = parseFiniteNumber(payload.data.total_realized_pnl)
    const totalShareProfit = parseFiniteNumber(payload.data.total_share_profit)

    if (
      totalEquity === undefined
      || totalFollowAmount === undefined
      || totalUnrealizedPnl === undefined
      || totalRealizedPnl === undefined
      || totalShareProfit === undefined
    ) {
      return undefined
    }

    return {
      totalEquity,
      totalFollowAmount,
      totalRealizedPnl,
      totalShareProfit,
      totalUnrealizedPnl,
    }
  }
  catch {
    return undefined
  }
}

export function parseFuturesAccountInfo(body: string): AccountInfo | undefined {
  try {
    const payload: unknown = JSON.parse(body)
    if (!isRecord(payload) || !isRecord(payload.data))
      return undefined

    const totalEquity = parseFiniteNumber(payload.data.total_account_money_pnl)
    const totalFollowAmount = parseFiniteNumber(payload.data.follow_money)
    const totalRealizedPnl = parseFiniteNumber(payload.data.total_profit)

    if (
      totalEquity === undefined
      || totalFollowAmount === undefined
      || totalRealizedPnl === undefined
    ) {
      return undefined
    }

    return {
      totalEquity,
      totalFollowAmount,
      totalRealizedPnl,
      totalShareProfit: 0,
      totalUnrealizedPnl: 0,
    }
  }
  catch {
    return undefined
  }
}

export async function fetchTradfiAccountInfo(): Promise<AccountInfo | undefined> {
  try {
    const response = await window.fetch(TRADFI_ACCOUNT_INFO_URL, {
      credentials: 'include',
    })
    if (!response.ok)
      return undefined

    return parseTradfiAccountInfo(await response.text())
  }
  catch {
    return undefined
  }
}

export async function fetchFuturesAccountInfo(): Promise<AccountInfo | undefined> {
  try {
    const response = await window.fetch(FUTURES_STATISTIC_URL, {
      credentials: 'include',
    })
    if (!response.ok)
      return undefined

    return parseFuturesAccountInfo(await response.text())
  }
  catch {
    return undefined
  }
}
