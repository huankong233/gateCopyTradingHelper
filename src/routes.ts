export type CopyTradingVariant = 'tradfi' | 'futures'

export function getCopyTradingVariant(url: URL): CopyTradingVariant | undefined {
  if (!url.pathname.toLowerCase().includes('copytrading'))
    return undefined

  const mode = url.searchParams.get('mode')
  if (mode === 'tradfi')
    return 'tradfi'

  if (mode === 'futures')
    return 'futures'

  return undefined
}
