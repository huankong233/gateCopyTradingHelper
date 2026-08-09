import { fetchAccountInfo } from './api/account'
import { fetchPositions } from './api/positions'
import { REFRESH_INTERVAL_MS } from './constants'
import { observePage } from './navigation'
import { isTradfiCopyTradingPage } from './routes'
import { updateNativeAccountSummary } from './ui/account-summary'
import { createPositionsCard } from './ui/positions-card'
import './style.css'

const positionsCard = createPositionsCard()
let latestAccount: Awaited<ReturnType<typeof fetchAccountInfo>>
let refreshTimer: number | undefined
let refreshing = false

function isActivePage(): boolean {
  return isTradfiCopyTradingPage(new URL(window.location.href))
}

async function refreshAll(): Promise<void> {
  if (refreshing || !isActivePage())
    return

  refreshing = true
  try {
    const [positions, account] = await Promise.all([
      fetchPositions(),
      fetchAccountInfo(),
    ])

    if (!isActivePage())
      return

    if (positions)
      positionsCard.updatePositions(positions)

    if (account) {
      latestAccount = account
      positionsCard.updateAccount(account)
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
  refreshTimer = window.setInterval(() => void refreshAll(), REFRESH_INTERVAL_MS)
}

function stopRefreshing(): void {
  if (refreshTimer === undefined)
    return

  window.clearInterval(refreshTimer)
  refreshTimer = undefined
}

function updatePageState(): void {
  if (isActivePage()) {
    positionsCard.mount()
    startRefreshing()
  }
  else {
    stopRefreshing()
    positionsCard.unmount()
    latestAccount = undefined
  }
}

observePage({
  onDomChange: () => {
    if (isActivePage()) {
      positionsCard.mount()
      if (latestAccount) {
        updateNativeAccountSummary(latestAccount)
      }
    }
  },
  onNavigation: updatePageState,
})

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', updatePageState, { once: true })
else
  updatePageState()
