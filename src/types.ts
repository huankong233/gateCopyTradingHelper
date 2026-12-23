export interface AccountInfo {
  maintenanceRate?: number
  totalMarginBalance?: number
  totalMaintenanceMargin?: number | null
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
  totalMargin: number | undefined
  maintenanceMargin?: number
  estimatedFee?: boolean
  sharedMaintenanceRate?: number
  totalSize: number
  totalValue: number | undefined
  weightedEntryPrice: number
  sizeUnit: string
  markPrice?: number
  unrealisedPnl?: number
  profitRate?: number
}
