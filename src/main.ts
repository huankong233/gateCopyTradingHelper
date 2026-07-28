import { fetchAccountInfo } from './api/account'
import { parsePositionGroups } from './api/positions'
import { installPositionsInterceptor } from './api/request-interceptor'
import { observePage } from './navigation'
import { isTradfiCopyTradingPage } from './routes'
import { updateNativeAccountSummary } from './ui/account-summary'
import { createPositionsCard } from './ui/positions-card'
import './style.css'

const positionsCard = createPositionsCard()
let accountRequestVersion = 0
let latestAccount: Awaited<ReturnType<typeof fetchAccountInfo>>

function isActivePage(): boolean {
  return isTradfiCopyTradingPage(new URL(window.location.href))
}

function updatePageState(): void {
  if (isActivePage()) {
    positionsCard.mount()
  }
  else {
    positionsCard.unmount()
    latestAccount = undefined
  }
}

async function refreshAccountInfo(): Promise<void> {
  const requestVersion = ++accountRequestVersion
  const account = await fetchAccountInfo()

  if (!account || requestVersion !== accountRequestVersion || !isActivePage())
    return

  latestAccount = account
  positionsCard.updateAccount(account)
  updateNativeAccountSummary(account)
}

installPositionsInterceptor(({ body }) => {
  if (!isActivePage())
    return

  const positions = parsePositionGroups(body)
  if (!positions)
    return

  positionsCard.updatePositions(positions)
  void refreshAccountInfo()
})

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
