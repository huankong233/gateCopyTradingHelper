export interface AccountInfo {
  totalEquity: number
  totalFollowAmount: number
  totalRealizedPnl: number
  totalShareProfit: number
  totalUnrealizedPnl: number
}

export interface CapturedPositionGroup {
  direction: string
  leverage: string
  pair: string
  pricedSize: number
  totalMargin: number
  totalSize: number
  totalValue: number
  weightedEntryPrice: number
  sizeUnit: string
  markPrice?: number
  unrealisedPnl?: number
  profitRate?: number
}
