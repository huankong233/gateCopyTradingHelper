import type { CapturedPositionGroup } from '../types'
import { FUTURES_POSITIONS_URL, TRADFI_POSITIONS_URL } from '../constants'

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

export function parseTradfiPositionGroups(body: string): CapturedPositionGroup[] | undefined {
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
          totalValue: 0,
          weightedEntryPrice: 0,
          sizeUnit: '手',
        }
        groups.set(key, group)
      }

      const size = parseFiniteNumber(position.size)
      const value = parseFiniteNumber(position.value)
      const margin = parseFiniteNumber(position.margin)
      const entryPrice = parseFiniteNumber(position.entry_price)
      const currentPrice = parseFiniteNumber(position.counterparty_price)
      const unrealisedPnl = parseFiniteNumber(position.unrealized_pnl)

      if (size !== undefined)
        group.totalSize += size

      if (value !== undefined)
        group.totalValue += value

      if (margin !== undefined)
        group.totalMargin += margin

      if (size !== undefined && entryPrice !== undefined) {
        group.pricedSize += size
        group.weightedEntryPrice += entryPrice * size
      }

      if (currentPrice !== undefined)
        group.markPrice = currentPrice

      if (unrealisedPnl !== undefined)
        group.unrealisedPnl = (group.unrealisedPnl ?? 0) + unrealisedPnl
    }

    const groupsList = [...groups.values()]
    for (const group of groupsList) {
      if (group.unrealisedPnl !== undefined && group.totalMargin > 0)
        group.profitRate = group.unrealisedPnl / group.totalMargin
    }

    return groupsList
  }
  catch {
    return undefined
  }
}

export function parseFuturesPositionGroups(body: string): CapturedPositionGroup[] | undefined {
  try {
    const payload: unknown = JSON.parse(body)
    if (!isRecord(payload) || !Array.isArray(payload.data))
      return undefined

    const groups = new Map<string, CapturedPositionGroup>()

    for (const position of payload.data) {
      if (!isRecord(position))
        continue

      const pair = toText(position.market)
      const rawLeverage = toText(position.leverage)
      const leverage = rawLeverage === '0' || rawLeverage === ''
        ? toText(position.cross_leverage_limit)
        : rawLeverage
      const direction = toText(position.side)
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
          totalValue: 0,
          weightedEntryPrice: 0,
          sizeUnit: '个',
        }
        groups.set(key, group)
      }

      const size = parseFiniteNumber(position.qty) ?? parseFiniteNumber(position.size)
      const value = parseFiniteNumber(position.position_price)
      const margin = parseFiniteNumber(position.margin)
      const entryPrice = parseFiniteNumber(position.entry_price)
      const markPrice = parseFiniteNumber(position.mark_price)
      const unrealisedPnl = parseFiniteNumber(position.unrealised_pnl)

      if (size !== undefined)
        group.totalSize += size

      if (value !== undefined)
        group.totalValue += value

      if (margin !== undefined)
        group.totalMargin += margin

      if (size !== undefined && entryPrice !== undefined) {
        group.pricedSize += size
        group.weightedEntryPrice += entryPrice * size
      }

      if (markPrice !== undefined && group.markPrice === undefined)
        group.markPrice = markPrice

      if (unrealisedPnl !== undefined)
        group.unrealisedPnl = (group.unrealisedPnl ?? 0) + unrealisedPnl
    }

    const groupsList = [...groups.values()]
    for (const group of groupsList) {
      if (group.unrealisedPnl !== undefined && group.totalValue > 0) {
        const cost = group.totalValue - group.unrealisedPnl
        if (cost > 0)
          group.profitRate = group.unrealisedPnl / cost
      }
    }

    return groupsList
  }
  catch {
    return undefined
  }
}

export async function fetchTradfiPositions(): Promise<CapturedPositionGroup[] | undefined> {
  try {
    const response = await window.fetch(TRADFI_POSITIONS_URL, {
      credentials: 'include',
    })
    if (!response.ok)
      return undefined

    return parseTradfiPositionGroups(await response.text())
  }
  catch {
    return undefined
  }
}

export async function fetchFuturesPositions(): Promise<CapturedPositionGroup[] | undefined> {
  try {
    const response = await window.fetch(FUTURES_POSITIONS_URL, {
      credentials: 'include',
    })
    if (!response.ok)
      return undefined

    return parseFuturesPositionGroups(await response.text())
  }
  catch {
    return undefined
  }
}
