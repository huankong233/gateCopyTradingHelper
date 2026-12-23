export type PnlColorMode = 'green-up' | 'red-up'
export type PositionDisplay = 'value' | 'quantity' | 'both'

const POSITION_DISPLAY_STORAGE_KEY = 'gcth:futures-position-display'
export const PNL_COLOR_STORAGE_KEY = 'gcth:pnl-color-mode'
export const REFRESH_INTERVAL_STORAGE_KEY = 'gcth:refresh-interval-ms'
export const DEFAULT_REFRESH_INTERVAL_MS = 10_000
export const REFRESH_INTERVAL_OPTIONS = [5_000, 10_000, 15_000, 30_000, 60_000]

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key)
  }
  catch {
    return null
  }
}

function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value)
  }
  catch {}
}

export function loadPnlColorMode(): PnlColorMode {
  return readStorage(PNL_COLOR_STORAGE_KEY) === 'red-up' ? 'red-up' : 'green-up'
}

export function savePnlColorMode(mode: PnlColorMode): void {
  writeStorage(PNL_COLOR_STORAGE_KEY, mode)
}

export function loadPositionDisplay(): PositionDisplay {
  const mode = readStorage(POSITION_DISPLAY_STORAGE_KEY)
  return mode === 'quantity' || mode === 'both' ? mode : 'value'
}

export function savePositionDisplay(mode: PositionDisplay): void {
  writeStorage(POSITION_DISPLAY_STORAGE_KEY, mode)
}

export function loadRefreshInterval(): number {
  const value = Number(readStorage(REFRESH_INTERVAL_STORAGE_KEY))
  return REFRESH_INTERVAL_OPTIONS.includes(value)
    ? value
    : DEFAULT_REFRESH_INTERVAL_MS
}

export function saveRefreshInterval(interval: number): void {
  writeStorage(REFRESH_INTERVAL_STORAGE_KEY, String(interval))
}
