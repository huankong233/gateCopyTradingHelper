import { parseAccountBalance } from './api/account'
import { parsePositionGroups } from './api/positions'

import { installApiInterceptor } from './api/request-interceptor'
import { observePage } from './navigation'
import { isTradfiCopyTradingPage } from './routes'
import { createPositionsCard } from './ui/positions-card'
import './style.css'

const positionsCard = createPositionsCard()

function isActivePage(): boolean {
  return isTradfiCopyTradingPage(new URL(window.location.href))
}

function updatePageState(): void {
  if (isActivePage())
    positionsCard.mount()
  else
    positionsCard.unmount()
}

installApiInterceptor({
  onAccountInfo: ({ body }) => {
    if (!isActivePage())
      return

    const balance = parseAccountBalance(body)
    if (balance !== undefined)
      positionsCard.updateAccountBalance(balance)
  },
  onPositions: ({ body }) => {
    if (!isActivePage())
      return

    const positions = parsePositionGroups(body)
    if (positions)
      positionsCard.updatePositions(positions)
  },
})

observePage({
  onDomChange: () => {
    if (isActivePage())
      positionsCard.mount()
  },
  onNavigation: updatePageState,
})

if (document.readyState === 'loading')
  document.addEventListener('DOMContentLoaded', updatePageState, { once: true })
else
  updatePageState()
