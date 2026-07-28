interface PageObserverOptions {
  onDomChange: () => void
  onNavigation: () => void
}

export function observePage(options: PageObserverOptions): void {
  let currentUrl = window.location.href

  const handleNavigation = (): void => {
    if (window.location.href === currentUrl)
      return

    currentUrl = window.location.href
    options.onNavigation()
  }

  const originalPushState = window.history.pushState
  const originalReplaceState = window.history.replaceState

  window.history.pushState = function pushState(...args): void {
    originalPushState.apply(this, args)
    handleNavigation()
  }

  window.history.replaceState = function replaceState(...args): void {
    originalReplaceState.apply(this, args)
    handleNavigation()
  }

  window.addEventListener('popstate', handleNavigation)

  const observer = new MutationObserver(options.onDomChange)
  observer.observe(document.documentElement, {
    childList: true,
    subtree: true,
  })
}
