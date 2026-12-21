import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isPermanentPsiFailure } from '../src/utils/psi-error'

// PageSpeed Insights wraps Lighthouse runtime errors in its error envelope
const psiError = (code: number, message: string) =>
  JSON.stringify({ error: { code, message: `Lighthouse returned error: ${message}`, status: 'INTERNAL' } })

describe('isPermanentPsiFailure', () => {
  it('treats a page answering 404 or 410 as gone', () => {
    for (const status of ['404', '410', '403']) {
      const body = psiError(500, `ERRORED_DOCUMENT_REQUEST. Lighthouse was unable to reliably load the page you requested. (Status code: ${status})`)
      assert.equal(isPermanentPsiFailure(500, body), true, status)
    }
  })

  it('keeps retries for server errors, timeouts and rate limits on the site', () => {
    for (const status of ['500', '502', '503', '408', '429']) {
      const body = psiError(500, `ERRORED_DOCUMENT_REQUEST. Lighthouse was unable to reliably load the page you requested. (Status code: ${status})`)
      assert.equal(isPermanentPsiFailure(500, body), false, status)
    }
  })

  it('treats an unknown domain, an insecure page or a non-HTML document as permanent', () => {
    assert.equal(isPermanentPsiFailure(500, psiError(500, 'DNS_FAILURE. DNS servers could not resolve the provided domain.')), true)
    assert.equal(isPermanentPsiFailure(500, psiError(500, 'INSECURE_DOCUMENT_REQUEST. The URL you have provided does not have a valid security certificate.')), true)
    assert.equal(isPermanentPsiFailure(500, psiError(500, 'NOT_HTML. The page provided is not HTML (served as MIME type application/pdf).')), true)
    assert.equal(isPermanentPsiFailure(400, psiError(400, 'INVALID_URL. The URL you have provided is invalid.')), true)
  })

  it('reads the browser error behind a failed document request', () => {
    const failed = (detail: string) => psiError(500, `FAILED_DOCUMENT_REQUEST. Lighthouse was unable to reliably load the page you requested. (Details: net::${detail})`)
    assert.equal(isPermanentPsiFailure(500, failed('ERR_NAME_NOT_RESOLVED')), true)
    assert.equal(isPermanentPsiFailure(500, failed('ERR_CERT_DATE_INVALID')), true)
    assert.equal(isPermanentPsiFailure(500, failed('ERR_SSL_PROTOCOL_ERROR')), true)
    assert.equal(isPermanentPsiFailure(500, failed('ERR_CONNECTION_REFUSED')), false)
    assert.equal(isPermanentPsiFailure(500, failed('ERR_TIMED_OUT')), false)
  })

  it('never blames the page for our own quota or for an unexplained failure', () => {
    assert.equal(isPermanentPsiFailure(429, psiError(429, 'DNS_FAILURE.')), false)
    assert.equal(isPermanentPsiFailure(500, '{"error":{"code":500,"message":"Internal error encountered."}}'), false)
    assert.equal(isPermanentPsiFailure(500, psiError(500, 'NO_FCP. The page did not paint any content.')), false)
    assert.equal(isPermanentPsiFailure(503, ''), false)
  })
})
