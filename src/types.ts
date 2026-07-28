export interface CapturedPositionGroup {
  direction: string
  leverage: string
  pair: string
  pricedSize: number
  totalMargin: number
  totalSize: number
  totalUnrealizedPnl: number
  totalValue: number
  weightedEntryPrice: number
}

export interface ApiResponseSnapshot {
  body: string
  status: number
}
