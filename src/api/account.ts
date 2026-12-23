import type { AccountInfo } from '../types'
import { FUTURES_STATISTIC_URL, TRADFI_ACCOUNT_INFO_URL } from '../constants'
import { addAmounts, convertMaintenanceMargin, parseFiniteNumber } from './margin'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

// null means the currency breakdown is incomplete; undefined means it was not supplied.
function parseMaintenanceMargin(data: Record<string, unknown>): number | null | undefined {
  const balances = data.balances ?? data.currencies
  const entries = isRecord(balances) ? Object.entries(balances) : []
  let total: number | undefined = 0
  for (const [key, item] of entries) {
    if (!isRecord(item))
      return null

    const amount = parseFiniteNumber(item.total_maintenance_margin ?? item.maintenance_margin)
    const currency = typeof item.currency === 'string' ? item.currency : key
    total = addAmounts(total, convertMaintenanceMargin(amount, currency, item.index_price))
  }
  return entries.length ? total ?? null : parseFiniteNumber(data.total_maintenance_margin ?? data.total_mm)
}

function parseAccountMargin(data: Record<string, unknown>) {
  return {
    totalMarginBalance: parseFiniteNumber(data.total_margin_balance ?? data.margin_balance),
    totalMaintenanceMargin: parseMaintenanceMargin(data),
    maintenanceRate: parseFiniteNumber(data.maintenance_margin_rate),
  }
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
      ...parseAccountMargin(payload.data),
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
      ...parseAccountMargin(payload.data),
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
