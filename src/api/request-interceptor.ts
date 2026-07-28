import type { ApiResponseSnapshot } from '../types'
import { ACCOUNT_INFO_RESPONSE_EVENT, POSITIONS_RESPONSE_EVENT } from '../constants'
import { isAccountInfoRequest } from './account'
import { isPositionsRequest } from './positions'

type ResponseKind = 'account' | 'positions'
type ResponseHandler = (snapshot: ApiResponseSnapshot) => void

interface ApiResponseHandlers {
  onAccountInfo: ResponseHandler
  onPositions: ResponseHandler
}

function getFetchUrl(input: RequestInfo | URL): string {
  if (input instanceof Request)
    return input.url

  return input.toString()
}

function getResponseKind(url: string): ResponseKind | undefined {
  if (isPositionsRequest(url))
    return 'positions'

  if (isAccountInfoRequest(url))
    return 'account'
}

function emitResponse(
  kind: ResponseKind,
  snapshot: ApiResponseSnapshot,
  handlers: ApiResponseHandlers,
): void {
  const eventName = kind === 'positions'
    ? POSITIONS_RESPONSE_EVENT
    : ACCOUNT_INFO_RESPONSE_EVENT
  window.dispatchEvent(new CustomEvent(eventName, {
    detail: snapshot,
  }))

  if (kind === 'positions')
    handlers.onPositions(snapshot)
  else
    handlers.onAccountInfo(snapshot)
}

function interceptFetch(handlers: ApiResponseHandlers): void {
  const originalFetch = window.fetch.bind(window)

  window.fetch = async (...args: Parameters<typeof window.fetch>): Promise<Response> => {
    const response = await originalFetch(...args)
    const kind = getResponseKind(getFetchUrl(args[0]))

    if (kind) {
      void response.clone().text().then((body) => {
        emitResponse(kind, { body, status: response.status }, handlers)
      }).catch(() => {})
    }

    return response
  }
}

function interceptXmlHttpRequest(handlers: ApiResponseHandlers): void {
  const requestUrls = new WeakMap<XMLHttpRequest, string>()
  const originalOpen = XMLHttpRequest.prototype.open as (
    this: XMLHttpRequest,
    method: string,
    url: string,
    async: boolean,
    username?: string | null,
    password?: string | null,
  ) => void
  const originalSend = XMLHttpRequest.prototype.send

  XMLHttpRequest.prototype.open = function open(
    this: XMLHttpRequest,
    method: string,
    url: string,
    async: boolean = true,
    username?: string | null,
    password?: string | null,
  ): void {
    requestUrls.set(this, new URL(url, window.location.href).href)
    originalOpen.call(this, method, url, async, username, password)
  }

  XMLHttpRequest.prototype.send = function send(
    this: XMLHttpRequest,
    body?: Document | XMLHttpRequestBodyInit | null,
  ): void {
    const kind = getResponseKind(requestUrls.get(this) ?? '')
    if (kind) {
      this.addEventListener('loadend', () => {
        if (this.responseType === 'json') {
          const responseBody = JSON.stringify(this.response)
          if (responseBody !== undefined)
            emitResponse(kind, { body: responseBody, status: this.status }, handlers)
          return
        }

        if (!this.responseType || this.responseType === 'text')
          emitResponse(kind, { body: this.responseText, status: this.status }, handlers)
      }, { once: true })
    }

    originalSend.call(this, body ?? null)
  }
}

export function installApiInterceptor(handlers: ApiResponseHandlers): void {
  interceptFetch(handlers)
  interceptXmlHttpRequest(handlers)
}
