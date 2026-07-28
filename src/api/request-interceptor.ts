import type { ApiResponseSnapshot } from '../types'
import { POSITIONS_RESPONSE_EVENT } from '../constants'
import { isPositionsRequest } from './positions'

type PositionsResponseHandler = (snapshot: ApiResponseSnapshot) => void

function getFetchUrl(input: RequestInfo | URL): string {
  if (input instanceof Request)
    return input.url

  return input.toString()
}

function emitResponse(snapshot: ApiResponseSnapshot, handler: PositionsResponseHandler): void {
  window.dispatchEvent(new CustomEvent(POSITIONS_RESPONSE_EVENT, {
    detail: snapshot,
  }))
  handler(snapshot)
}

function interceptFetch(handler: PositionsResponseHandler): void {
  const originalFetch = window.fetch.bind(window)

  window.fetch = async (...args: Parameters<typeof window.fetch>): Promise<Response> => {
    const response = await originalFetch(...args)

    if (isPositionsRequest(getFetchUrl(args[0]))) {
      void response.clone().text().then((body) => {
        emitResponse({ body, status: response.status }, handler)
      }).catch(() => {})
    }

    return response
  }
}

function interceptXmlHttpRequest(handler: PositionsResponseHandler): void {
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
    if (isPositionsRequest(requestUrls.get(this) ?? '')) {
      this.addEventListener('loadend', () => {
        if (this.responseType === 'json') {
          const responseBody = JSON.stringify(this.response)
          if (responseBody !== undefined)
            emitResponse({ body: responseBody, status: this.status }, handler)
          return
        }

        if (!this.responseType || this.responseType === 'text')
          emitResponse({ body: this.responseText, status: this.status }, handler)
      }, { once: true })
    }

    originalSend.call(this, body ?? null)
  }
}

export function installPositionsInterceptor(handler: PositionsResponseHandler): void {
  interceptFetch(handler)
  interceptXmlHttpRequest(handler)
}
