import type { CopyTradingVariant } from './routes'
import type { AccountInfo, CapturedPositionGroup } from './types'
import {
  fetchFuturesAccountInfo,
  fetchTradfiAccountInfo,
} from './api/account'
import { fetchFuturesPositions, fetchTradfiPositions } from './api/positions'
import { observePage } from './navigation'
import { getCopyTradingVariant } from './routes'
import { loadRefreshInterval } from './settings'
import { updateNativeAccountSummary } from './ui/account-summary'
import { createPositionsCard } from './ui/positions-card'
import './style.css'

const positionsCard = createPositionsCard({
  onRefreshIntervalChange: restartRefreshing,
})
let latestAccount: AccountInfo | undefined
let refreshTimer: number | undefined
let refreshing = false
let currentVariant: CopyTradingVariant | undefined
let currentUrl = window.location.href

function getActiveVariant(): CopyTradingVariant | undefined {
  return getCopyTradingVariant(new URL(window.location.href))
}

function fetchPositions(variant: CopyTradingVariant): Promise<CapturedPositionGroup[] | undefined> {
  return variant === 'tradfi'
    ? fetchTradfiPositions()
    : fetchFuturesPositions()
}

function fetchAccountInfo(variant: CopyTradingVariant): Promise<AccountInfo | undefined> {
  return variant === 'tradfi'
    ? fetchTradfiAccountInfo()
    : fetchFuturesAccountInfo()
}

async function refreshAll(): Promise<void> {
  if (refreshing)
    return

  const variant = getActiveVariant()
  if (!variant)
    return

  refreshing = true
  try {
    const [positions, account] = await Promise.all([
      fetchPositions(variant),
      fetchAccountInfo(variant),
    ])

    if (getActiveVariant() !== variant)
      return

    if (positions)
      positionsCard.updatePositions(positions)

    if (account) {
      latestAccount = account
      positionsCard.updateAccount(account)
      if (variant === 'tradfi')
        updateNativeAccountSummary(account)
    }
  }
  finally {
    refreshing = false
  }
}

function startRefreshing(): void {
  if (refreshTimer !== undefined)
    return

  void refreshAll()
  refreshTimer = window.setInterval(() => void refreshAll(), loadRefreshInterval())
}

function stopRefreshing(): void {
  if (refreshTimer === undefined)
    return

  window.clearInterval(refreshTimer)
  refreshTimer = undefined
}

function restartRefreshing(): void {
  stopRefreshing()
  startRefreshing()
}

function updatePageState(): void {
  const urlChanged = window.location.href !== currentUrl
  currentUrl = window.location.href
  const variant = getActiveVariant()

  if (!variant) {
    currentVariant = undefined
    stopRefreshing()
    positionsCard.unmount()
    latestAccount = undefined
    return
  }

  if (variant !== currentVariant) {
    currentVariant = variant
    positionsCard.unmount()
    stopRefreshing()
  }

  positionsCard.mount()
  startRefreshing()

  if (urlChanged)
    void refreshAll()
}

observePage({
  onDomChange: () => {
    const variant = getActiveVariant()
    if (!variant)
      return

    positionsCard.mount()
    if (variant === 'tradfi' && latestAccount)
      updateNativeAccountSummary(latestAccount)
  },
  onNavigation: updatePageState,
})

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', updatePageState, { once: true })
else
  updatePageState()
