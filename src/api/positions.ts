import type { CapturedPositionGroup } from '../types'
import { POSITIONS_ENDPOINT } from '../constants'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function parseFiniteNumber(value: unknown): number | undefined {
  if (typeof value !== 'number' && typeof value !== 'string')
    return undefined

  const number = Number(value)
  return Number.isFinite(number) ? number : undefined
}

function toText(value: unknown): string {
  if (typeof value === 'string')
    return value.trim()

  return typeof value === 'number' && Number.isFinite(value) ? String(value) : ''
}

export function isPositionsRequest(url: string): boolean {
  try {
    return new URL(url, window.location.href).pathname === POSITIONS_ENDPOINT
  }
  catch {
    return false
  }
}

export function parsePositionGroups(body: string): CapturedPositionGroup[] | undefined {
  try {
    const payload: unknown = JSON.parse(body)
    if (!isRecord(payload) || !isRecord(payload.data) || !Array.isArray(payload.data.list))
      return undefined

    const groups = new Map<string, CapturedPositionGroup>()

    for (const position of payload.data.list) {
      if (!isRecord(position))
        continue

      const pair = toText(position.base_symbol)
      const leverage = toText(position.leverage)
      const direction = toText(position.position_dir)
      const key = `${pair}\u0000${leverage}\u0000${direction}`

      if (!pair)
        continue

      let group = groups.get(key)
      if (!group) {
        group = {
          direction,
          leverage,
          pair,
          pricedSize: 0,
          totalMargin: 0,
          totalSize: 0,
          totalUnrealizedPnl: 0,
          totalValue: 0,
          weightedEntryPrice: 0,
        }
        groups.set(key, group)
      }

      const size = parseFiniteNumber(position.size)
      const value = parseFiniteNumber(position.value)
      const margin = parseFiniteNumber(position.margin)
      const unrealizedPnl = parseFiniteNumber(position.unrealized_pnl)
      const entryPrice = parseFiniteNumber(position.entry_price)

      if (size !== undefined)
        group.totalSize += size

      if (value !== undefined)
        group.totalValue += value

      if (margin !== undefined)
        group.totalMargin += margin

      if (unrealizedPnl !== undefined)
        group.totalUnrealizedPnl += unrealizedPnl

      if (size !== undefined && entryPrice !== undefined) {
        group.pricedSize += size
        group.weightedEntryPrice += entryPrice * size
      }
    }

    return [...groups.values()]
  }
  catch {
    return undefined
  }
}
