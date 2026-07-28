export function isTradfiCopyTradingPage(url: URL): boolean {
  return url.pathname.toLowerCase().includes('copytrading')
    && url.searchParams.get('mode') === 'tradfi'
}
