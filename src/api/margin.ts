import type { AccountInfo, CapturedPositionGroup } from '../types'

// Shared estimate when the response contains neither a closing fee nor a fee rate.
export const DEFAULT_CLOSE_FEE_RATE = 0.00075

export function parseFiniteNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' && (typeof value !== 'string' || !value.trim()))
    return undefined

  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

// An incomplete sum would understate the margin required by the account.
export function addAmounts(a: number | undefined, b: number | undefined): number | undefined {
  return a !== undefined && b !== undefined && Number.isFinite(a + b) ? a + b : undefined
}

export function convertMaintenanceMargin(amount: number | undefined, currency: string, price: unknown): number | undefined {
  if (amount === undefined || amount < 0)
    return undefined
  if (amount === 0)
    return 0

  const index = parseFiniteNumber(price) ?? (currency.toUpperCase() === 'USDT' ? 1 : undefined)
  return index !== undefined && index > 0 ? amount * index : undefined
}

export function calculatePositionMargin(value: number | undefined, leverage: number | undefined, direction: string, fee?: number, feeRate = DEFAULT_CLOSE_FEE_RATE): number | undefined {
  if (value === undefined || leverage === undefined || leverage <= 0)
    return undefined

  const initial = value / leverage
  if (fee !== undefined)
    return fee >= 0 ? initial + fee : undefined

  // The reserved closing fee is based on the bankruptcy price, not the mark price.
  if (feeRate < 0 || (direction !== 'long' && direction !== 'short'))
    return undefined
  const closingValue = direction === 'short' ? value + initial : value - initial
  return initial + closingValue * feeRate
}

export function getMarginSummary(positions: CapturedPositionGroup[], account?: AccountInfo) {
  const totalUsedMargin = positions.reduce<number | undefined>((sum, p) => addAmounts(sum, p.totalMargin), 0)
  const reportedRate = account?.maintenanceRate ?? positions[0]?.sharedMaintenanceRate
  const estimatedBalance = account?.totalMarginBalance === undefined && reportedRate !== undefined
  const balance = estimatedBalance ? account?.totalEquity : account?.totalMarginBalance
  const maintenance = account?.totalMaintenanceMargin === undefined
    ? positions.reduce<number | undefined>((sum, p) => addAmounts(sum, p.maintenanceMargin), 0)
    : account.totalMaintenanceMargin

  // Some responses provide only the account ratio, not a currency breakdown.
  const estimatedMaintenance = maintenance === undefined && reportedRate !== undefined && reportedRate > 0 && balance !== undefined && balance > 0
  const totalMaintenanceMargin = estimatedMaintenance ? balance / reportedRate : maintenance ?? undefined
  const rate = maintenance === undefined
    ? reportedRate
    : maintenance !== null && maintenance > 0 && balance !== undefined
      ? balance / maintenance
      : undefined

  return { totalUsedMargin, totalMaintenanceMargin, balance, rate, estimatedBalance, estimatedMaintenance }
}
