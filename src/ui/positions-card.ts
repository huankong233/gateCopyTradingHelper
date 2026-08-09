import type { PnlColorMode } from '../settings'
import type { AccountInfo, CapturedPositionGroup } from '../types'
import { POSITIONS_CARD_ID } from '../constants'
import { getCopyTradingVariant } from '../routes'
import {
  loadPnlColorMode,
  loadRefreshInterval,
  REFRESH_INTERVAL_OPTIONS,
  savePnlColorMode,
  saveRefreshInterval,
} from '../settings'

interface PositionsCardOptions {
  onRefreshIntervalChange?: (interval: number) => void
}

interface MarginSummary {
  marginLevel?: number
  totalUsedMargin: number
}

export interface PositionsCard {
  mount: () => void
  unmount: () => void
  updateAccount: (account: AccountInfo) => void
  updatePositions: (positions: CapturedPositionGroup[]) => void
}

function buildIntervalOptions(): string {
  return REFRESH_INTERVAL_OPTIONS
    .map(interval => `<option value="${interval}">${interval / 1000} 秒</option>`)
    .join('')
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

function formatSigned(value: number, maximumFractionDigits = 2): string {
  const formatted = formatNumber(value, maximumFractionDigits, maximumFractionDigits)
  return value > 0 ? `+${formatted}` : formatted
}

function formatPercent(value: number): string {
  const formatted = formatNumber(value * 100, 2, 2)
  return value > 0 ? `+${formatted}%` : `${formatted}%`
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

function findCardInsertionTarget():
  | { parent: HTMLElement, before: Element | null }
  | undefined {
  if (getCopyTradingVariant(new URL(window.location.href)) === 'futures') {
    const anchor = document.querySelector('.mantine-zks33a')
    if (!anchor?.parentElement)
      return undefined

    return { parent: anchor.parentElement, before: anchor.nextElementSibling }
  }

  const target = findCardHost()
  if (!target)
    return undefined

  return { parent: target.host, before: target.secondChild }
}

function createCardElement(): HTMLElement {
  const element = document.createElement('div')
  element.id = POSITIONS_CARD_ID
  element.dataset.gcthRoot = ''
  const title = getCopyTradingVariant(new URL(window.location.href)) === 'futures'
    ? '合约 仓位概况'
    : 'CFD 仓位概况'
  element.innerHTML = `
    <div class="gcth-card-header">
      <strong>${title}</strong>
      <div class="gcth-card-meta">
        <span class="gcth-card-status"></span>
        <button class="gcth-settings-toggle" type="button" title="设置">设置</button>
      </div>
    </div>
    <div class="gcth-settings-panel" hidden>
      <label class="gcth-setting">
        <span>涨跌颜色</span>
        <select class="gcth-setting-color">
          <option value="green-up">绿涨红跌</option>
          <option value="red-up">红涨绿跌</option>
        </select>
      </label>
      <label class="gcth-setting">
        <span>获取频率</span>
        <select class="gcth-setting-interval">${buildIntervalOptions()}</select>
      </label>
    </div>
    <div class="gcth-position-table"></div>
  `
  return element
}

function createPositionRow(
  position: CapturedPositionGroup,
  marginSummary: MarginSummary,
): HTMLElement {
  const averageOpenPriceValue = position.pricedSize > 0
    ? position.weightedEntryPrice / position.pricedSize
    : undefined
  const averageOpenPrice = averageOpenPriceValue === undefined
    ? '--'
    : formatNumber(averageOpenPriceValue, 2, 2)
  const row = document.createElement('div')
  row.className = 'gcth-position-row'

  const pairCell = document.createElement('div')
  pairCell.className = 'gcth-pair'
  appendText(pairCell, 'strong', position.pair)
  appendText(
    pairCell,
    'span',
    `${position.leverage || '--'}x · ${formatDirection(position.direction)}`,
  )

  const valueCell = document.createElement('div')
  valueCell.className = 'gcth-position-value'
  appendText(valueCell, 'strong', `${formatNumber(position.totalSize)} ${position.sizeUnit}`)
  appendText(valueCell, 'span', `${formatNumber(position.totalValue)} USDT`)

  const averagePriceCell = document.createElement('div')
  averagePriceCell.className = 'gcth-price'
  averagePriceCell.dataset.label = '平均开仓价'
  appendText(averagePriceCell, 'strong', averageOpenPrice)
  if (position.markPrice !== undefined) {
    const diff = averageOpenPriceValue === undefined
      ? undefined
      : position.markPrice - averageOpenPriceValue
    const diffRate = diff !== undefined
      && averageOpenPriceValue !== undefined
      && averageOpenPriceValue > 0
      ? diff / averageOpenPriceValue
      : undefined
    const pnlClass = diff === undefined
      ? ''
      : diff > 0
        ? 'gcth-pnl--profit'
        : diff < 0
          ? 'gcth-pnl--loss'
          : ''

    const currentRow = document.createElement('div')
    currentRow.className = 'gcth-price-current'
    const current = appendText(currentRow, 'span', formatNumber(position.markPrice, 2, 2))
    current.classList.add('gcth-price-mark')
    if (pnlClass)
      current.classList.add(pnlClass)

    if (diff !== undefined && diffRate !== undefined) {
      const diffSpan = appendText(
        currentRow,
        'span',
        `${formatSigned(diff)} (${formatPercent(diffRate)})`,
      )
      if (pnlClass)
        diffSpan.classList.add(pnlClass)
    }
    averagePriceCell.append(currentRow)
  }

  const pnlCell = document.createElement('div')
  pnlCell.className = 'gcth-pnl'
  pnlCell.dataset.label = '浮动盈亏'
  if (position.unrealisedPnl !== undefined) {
    const pnl = appendText(pnlCell, 'strong', `${formatSigned(position.unrealisedPnl)} USDT`)
    if (position.unrealisedPnl > 0)
      pnl.classList.add('gcth-pnl--profit')
    else if (position.unrealisedPnl < 0)
      pnl.classList.add('gcth-pnl--loss')
  }
  else {
    appendText(pnlCell, 'strong', '--')
  }

  const marginCell = document.createElement('div')
  marginCell.className = 'gcth-margin-info'
  marginCell.dataset.label = '保证金比例 / 总占用保证金'
  const marginLevel = appendText(
    marginCell,
    'strong',
    marginSummary.marginLevel === undefined
      ? '--'
      : `${formatNumber(marginSummary.marginLevel, 2, 2)}%`,
  )
  marginLevel.className = 'gcth-margin-level'
  if (
    marginSummary.marginLevel !== undefined
    && marginSummary.marginLevel <= 50
  ) {
    marginLevel.classList.add('gcth-margin-level--danger')
  }
  appendText(
    marginCell,
    'span',
    `总占用 ${formatNumber(marginSummary.totalUsedMargin, 2, 2)} USDT`,
  )

  row.append(pairCell, valueCell, averagePriceCell, pnlCell, marginCell)
  return row
}

export function createPositionsCard(options: PositionsCardOptions = {}): PositionsCard {
  const { onRefreshIntervalChange } = options
  let account: AccountInfo | undefined
  let card: HTMLElement | undefined
  let capturedPositions: CapturedPositionGroup[] | undefined
  let lastRefreshAt: Date | undefined
  let refreshTimer: number | undefined
  let pnlColorMode: PnlColorMode = loadPnlColorMode()

  function setupSettings(): void {
    if (!card)
      return

    card.dataset.gcthPnlColor = pnlColorMode
    const toggle = card.querySelector<HTMLButtonElement>('.gcth-settings-toggle')
    const panel = card.querySelector<HTMLElement>('.gcth-settings-panel')
    if (!toggle || !panel)
      return

    const colorSelect = panel.querySelector<HTMLSelectElement>('.gcth-setting-color')
    const intervalSelect = panel.querySelector<HTMLSelectElement>('.gcth-setting-interval')

    if (colorSelect) {
      colorSelect.value = pnlColorMode
      colorSelect.addEventListener('change', () => {
        pnlColorMode = colorSelect.value === 'red-up' ? 'red-up' : 'green-up'
        savePnlColorMode(pnlColorMode)
        card?.setAttribute('data-gcth-pnl-color', pnlColorMode)
      })
    }

    if (intervalSelect) {
      intervalSelect.value = String(loadRefreshInterval())
      intervalSelect.addEventListener('change', () => {
        const interval = Number(intervalSelect.value)
        if (!Number.isFinite(interval) || interval <= 0)
          return

        saveRefreshInterval(interval)
        onRefreshIntervalChange?.(interval)
      })
    }

    toggle.addEventListener('click', (event) => {
      event.stopPropagation()
      panel.hidden = !panel.hidden
    })

    panel.addEventListener('click', event => event.stopPropagation())
    document.addEventListener('click', () => {
      panel.hidden = true
    })
  }

  function getMarginSummary(): MarginSummary {
    const totalUsedMargin
      = capturedPositions?.reduce((sum, position) => {
        return sum + position.totalMargin
      }, 0) ?? 0
    const marginLevel
      = account !== undefined && totalUsedMargin > 0
        ? (account.totalEquity / totalUsedMargin) * 100
        : undefined

    return { marginLevel, totalUsedMargin }
  }

  function updateStatus(): void {
    const status = card?.querySelector<HTMLElement>('.gcth-card-status')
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

    const table = card.querySelector<HTMLElement>('.gcth-position-table')
    if (!table)
      return

    table.replaceChildren()
    updateStatus()

    if (!capturedPositions) {
      const empty = document.createElement('div')
      empty.className = 'gcth-empty'
      empty.textContent = '正在等待仓位接口返回'
      table.append(empty)
      return
    }

    if (capturedPositions.length === 0) {
      const empty = document.createElement('div')
      empty.className = 'gcth-empty'
      empty.textContent = '暂无持仓'
      table.append(empty)
      return
    }

    const head = document.createElement('div')
    head.className = 'gcth-position-head'
    head.ariaHidden = 'true'
    for (const label of [
      '交易对 / 杠杆',
      '数量 / 仓位价值',
      '平均开仓价 / 当前价格',
      '浮动盈亏',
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

      const target = findCardInsertionTarget()
      if (!target)
        return

      card = createCardElement()
      target.parent.insertBefore(card, target.before)
      setupSettings()
      render()
    },
    unmount: () => {
      account = undefined
      card?.remove()
      card = undefined
      capturedPositions = undefined
      lastRefreshAt = undefined
      stopRefreshClock()
    },
    updateAccount: (nextAccount) => {
      account = nextAccount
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
