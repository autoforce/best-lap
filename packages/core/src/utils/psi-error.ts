/**
 * Lighthouse errors that PageSpeed Insights reports when the page itself cannot be measured.
 * The answer is the same minutes later, so retrying only spends quota and queue time.
 */
const PERMANENT_LIGHTHOUSE_ERRORS = ['DNS_FAILURE', 'INVALID_URL', 'NOT_HTML', 'INSECURE_DOCUMENT_REQUEST']

/** Browser errors behind FAILED_DOCUMENT_REQUEST that mean the domain or its certificate is broken */
const PERMANENT_NETWORK_ERRORS = /net::(ERR_NAME_NOT_RESOLVED|ERR_CERT_[A-Z_]+|ERR_SSL_[A-Z_]+)/

/** Client errors that usually pass: timeout and rate limit */
const TRANSIENT_CLIENT_STATUSES = new Set(['408', '429'])

/**
 * True when a failed PageSpeed Insights response means the page is gone or unreachable for good,
 * false when the same request may work on a retry (quota, timeouts, server errors on the site).
 */
export function isPermanentPsiFailure(status: number, body: string): boolean {
  // Our own quota or rate limit: never the page's fault
  if (status === 429) return false

  const text = body ?? ''

  if (PERMANENT_LIGHTHOUSE_ERRORS.some((code) => text.includes(code))) return true

  if (text.includes('FAILED_DOCUMENT_REQUEST')) return PERMANENT_NETWORK_ERRORS.test(text)

  // The site answered with an error status: a client error (404, 410, 403...) will not fix itself,
  // a server error (5xx) may be a bad moment, so it keeps its retries
  if (text.includes('ERRORED_DOCUMENT_REQUEST')) {
    const siteStatus = text.match(/Status code:\s*(\d{3})/i)?.[1]
    return siteStatus !== undefined && siteStatus.startsWith('4') && !TRANSIENT_CLIENT_STATUSES.has(siteStatus)
  }

  return false
}
