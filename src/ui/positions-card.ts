import type { CapturedPositionGroup } from '../types'
import { POSITIONS_CARD_ID } from '../constants'

interface MarginSummary {
  marginLevel?: number
  totalUsedMargin: number
}

export interface PositionsCard {
  mount: () => void
  unmount: () => void
  updateAccountBalance: (balance: number) => void
  updatePositions: (positions: CapturedPositionGroup[]) => void
}

function formatNumber(
  value: number,
  maximumFractionDigits = 8,
  minimumFractionDigits = 0,
): string {
  return new Intl.NumberFormat('zh-CN', {
    maximumFractionDigits,
    minimumFractionDigits,
  }).format(value)
}

function formatDirection(direction: string): string {
  if (direction.toLowerCase() === 'long')
    return '多'

  if (direction.toLowerCase() === 'short')
    return '空'

  return direction || '--'
}

function appendText(
  parent: HTMLElement,
  tagName: 'span' | 'strong',
  text: string,
): HTMLElement {
  const element = document.createElement(tagName)
  element.textContent = text
  parent.append(element)
  return element
}

function findCardHost():
  | { host: HTMLElement, secondChild: Element }
  | undefined {
  const stacks = document.querySelectorAll<HTMLElement>('.mantine-Stack-root')

  for (const host of stacks) {
    const originalDivs = Array.from(host.children).filter((child) => {
      return child.tagName === 'DIV' && child.id !== POSITIONS_CARD_ID
    })

    if (originalDivs.length === 2 && originalDivs[1])
      return { host, secondChild: originalDivs[1] }
  }
}

function createCardElement(): HTMLElement {
  const element = document.createElement('div')
  element.id = POSITIONS_CARD_ID
  element.dataset.gfcRoot = ''
  element.innerHTML = `
    <div class="gfc-card-header">
      <strong>TradFi 仓位概览</strong>
      <span class="gfc-card-status"></span>
    </div>
    <div class="gfc-position-table"></div>
  `
  return element
}

function createPositionRow(
  position: CapturedPositionGroup,
  marginSummary: MarginSummary,
): HTMLElement {
  const averageOpenPrice
    = position.pricedSize > 0
      ? formatNumber(position.weightedEntryPrice / position.pricedSize, 2, 2)
      : '--'
  const row = document.createElement('div')
  row.className = 'gfc-position-row'

  const pairCell = document.createElement('div')
  pairCell.className = 'gfc-pair'
  appendText(pairCell, 'strong', position.pair)
  appendText(
    pairCell,
    'span',
    `${position.leverage || '--'}x · ${formatDirection(position.direction)}`,
  )

  const valueCell = document.createElement('div')
  valueCell.className = 'gfc-position-value'
  appendText(valueCell, 'strong', `${formatNumber(position.totalSize)} 手`)
  appendText(valueCell, 'span', `${formatNumber(position.totalValue)} USDT`)

  const averagePriceCell = document.createElement('div')
  averagePriceCell.className = 'gfc-price'
  averagePriceCell.dataset.label = '平均开仓价'
  appendText(averagePriceCell, 'strong', averageOpenPrice)

  const marginCell = document.createElement('div')
  marginCell.className = 'gfc-margin-info'
  marginCell.dataset.label = '保证金比例 / 总占用保证金'
  const marginLevel = appendText(
    marginCell,
    'strong',
    marginSummary.marginLevel === undefined
      ? '--'
      : `${formatNumber(marginSummary.marginLevel, 2, 2)}%`,
  )
  marginLevel.className = 'gfc-margin-level'
  if (
    marginSummary.marginLevel !== undefined
    && marginSummary.marginLevel <= 50
  ) {
    marginLevel.classList.add('gfc-margin-level--danger')
  }
  appendText(
    marginCell,
    'span',
    `总占用 ${formatNumber(marginSummary.totalUsedMargin, 2, 2)} USDT`,
  )

  row.append(pairCell, valueCell, averagePriceCell, marginCell)
  return row
}

export function createPositionsCard(): PositionsCard {
  let accountBalance: number | undefined
  let card: HTMLElement | undefined
  let capturedPositions: CapturedPositionGroup[] | undefined
  let lastRefreshAt: Date | undefined
  let refreshTimer: number | undefined

  function getMarginSummary(): MarginSummary {
    const totalUsedMargin
      = capturedPositions?.reduce((sum, position) => {
        return sum + position.totalMargin
      }, 0) ?? 0
    // const totalUnrealizedPnl = capturedPositions?.reduce((sum, position) => {
    //   return sum + position.totalUnrealizedPnl
    // }, 0) ?? 0
    const marginLevel
      = accountBalance !== undefined && totalUsedMargin > 0
        ? (accountBalance / totalUsedMargin) * 100
        : undefined

    return { marginLevel, totalUsedMargin }
  }

  function updateStatus(): void {
    const status = card?.querySelector<HTMLElement>('.gfc-card-status')
    if (!status)
      return

    if (!capturedPositions) {
      status.textContent = '等待接口数据'
      return
    }

    const count = `${capturedPositions.length} 个仓位组合`
    if (!lastRefreshAt) {
      status.textContent = count
      return
    }

    const elapsedSeconds = Math.max(
      0,
      Math.floor((Date.now() - lastRefreshAt.getTime()) / 1000),
    )
    const refreshTime = lastRefreshAt.toLocaleTimeString('zh-CN', {
      hour12: false,
    })
    status.textContent = `${count} · ${elapsedSeconds} 秒前 · ${refreshTime}`
  }

  function render(): void {
    if (!card)
      return

    const table = card.querySelector<HTMLElement>('.gfc-position-table')
    if (!table)
      return

    table.replaceChildren()
    updateStatus()

    if (!capturedPositions) {
      const empty = document.createElement('div')
      empty.className = 'gfc-empty'
      empty.textContent = '正在等待仓位接口返回'
      table.append(empty)
      return
    }

    if (capturedPositions.length === 0) {
      const empty = document.createElement('div')
      empty.className = 'gfc-empty'
      empty.textContent = '暂无持仓'
      table.append(empty)
      return
    }

    const head = document.createElement('div')
    head.className = 'gfc-position-head'
    head.ariaHidden = 'true'
    for (const label of [
      '交易对 / 杠杆',
      '手数 / 仓位价值',
      '平均开仓价',
      '保证金比例 / 总占用保证金',
    ])
      appendText(head, 'span', label)
    table.append(head)

    const marginSummary = getMarginSummary()
    capturedPositions.forEach((position) => {
      table.append(createPositionRow(position, marginSummary))
    })
  }

  function startRefreshClock(): void {
    if (refreshTimer !== undefined)
      return

    refreshTimer = window.setInterval(updateStatus, 1000)
  }

  function markRefreshed(): void {
    lastRefreshAt = new Date()
    startRefreshClock()
  }

  function stopRefreshClock(): void {
    if (refreshTimer === undefined)
      return

    window.clearInterval(refreshTimer)
    refreshTimer = undefined
  }

  return {
    mount: () => {
      if (card?.isConnected)
        return

      const target = findCardHost()
      if (!target)
        return

      card = createCardElement()
      target.host.insertBefore(card, target.secondChild)
      render()
    },
    unmount: () => {
      accountBalance = undefined
      card?.remove()
      card = undefined
      capturedPositions = undefined
      lastRefreshAt = undefined
      stopRefreshClock()
    },
    updateAccountBalance: (balance) => {
      accountBalance = balance
      markRefreshed()
      render()
    },
    updatePositions: (positions) => {
      capturedPositions = positions
      markRefreshed()
      render()
    },
  }
}
