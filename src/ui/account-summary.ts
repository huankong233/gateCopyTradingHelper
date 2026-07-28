import type { AccountInfo } from '../types'

function formatValue(value: number, showPositiveSign = false): string {
  const formattedValue = new Intl.NumberFormat('en-US', {
    maximumFractionDigits: 2,
    minimumFractionDigits: 2,
  }).format(value)

  return showPositiveSign && value > 0 ? `+${formattedValue}` : formattedValue
}

function updateProfitColor(container: HTMLElement, target: HTMLElement, value: number): void {
  const color = value > 0
    ? 'var(--color-pd-2)'
    : value < 0
      ? 'var(--color-pd-1)'
      : ''
  const coloredElements = [
    target,
    ...container.querySelectorAll<HTMLElement>('.tabular-nums'),
  ]

  coloredElements.forEach((element) => {
    if (color)
      element.style.color = color
    else
      element.style.removeProperty('color')
  })
}

export function updateNativeAccountSummary(account: AccountInfo): void {
  const values = [
    account.totalEquity,
    account.totalFollowAmount,
    account.totalUnrealizedPnl,
    account.totalRealizedPnl,
    account.totalShareProfit,
  ]
  const containers = document.querySelectorAll<HTMLElement>('.mantine-19nixuu .flex')

  values.forEach((value, index) => {
    const container = containers[index]
    const valueElement = container?.querySelector<HTMLElement>('.mantine-wopxva')
    const isProfit = index === 2 || index === 3
    const target = isProfit
      ? valueElement?.querySelector<HTMLElement>('.mantine-Text-root')
      : valueElement
    const formattedValue = formatValue(value, isProfit)

    if (target && target.textContent !== formattedValue)
      target.textContent = formattedValue

    if (container && target && isProfit)
      updateProfitColor(container, target, value)
  })
}
