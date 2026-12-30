# Handling SDK errors

The SDK exports `Route4MeError`, `Route4MeApiError`, and
`Route4MeValidationError` from `require("route4me-nodejs-sdk")`. They extend
JavaScript's `Error`. Some input checks and application validators return plain
`Error` objects, so handle errors that are not an instance of an SDK class too.

## Receiving an error

In the default callback mode, a failed request calls `callback(error)` with no
result. The method returns `undefined`. In promise mode (`{ promise: true }` or
an explicit Promise constructor), the promise rejects with the error. A callback
supplied in promise mode is ignored; choose one mode per client.

```javascript
const route4me = require("route4me-nodejs-sdk")
const client = route4me(process.env.ROUTE4ME_API_KEY, { promise: true })

async function geocode(address) {
    try {
        return await client.Geocoding.forward(address)
    } catch (error) {
        if (error instanceof route4me.Route4MeApiError) {
            // HTTP status, when a response was available:
            const status = error.statusCode
            // Transport/library code, only if the original error supplied one:
            const transportCode = error.innerError && error.innerError.code
            // Apply your application's handling for status and transportCode.
        }
        throw error
    }
}
```

Callback mode delivers the same error objects:

```javascript
const client = route4me(process.env.ROUTE4ME_API_KEY)
client.Geocoding.forward(address, (error, result) => {
    if (error) {
        handleFailure(error)
        return
    }
    handleResult(result)
})
```

## Available fields

| Field | Meaning and availability |
| --- | --- |
| `name` | `Route4MeError`, `Route4MeApiError`, or `Route4MeValidationError` for SDK errors. A plain or application-defined error retains its own name. |
| `message` | Human-readable description. HTTP/transport failures keep the underlying error's message. Resource validation uses its own message, such as `Invalid response` or `Not authenticated`. Messages are not stable machine-readable codes. |
| `statusCode` | On `Route4MeApiError`, copied from the HTTP response when one is supplied. Absent when there is no response. A resource can reject a body received with HTTP 200, so an API error does not necessarily have a 4xx/5xx status. |
| `apiPath` | On `Route4MeApiError`, copied from `response.request.url` when a response is supplied. It is a URL, not necessarily just a path, and may contain query parameters. Absent when there is no response. |
| `innerError` | Original HTTP/transport error, retained without copying. It can expose library/platform fields such as `code`, `timeout`, or `response`, when supplied. SDK errors created without a cause have `innerError: null`. |
| `data` | On `Route4MeValidationError`, the value that failed validation. It is retained without copying. |

There is **no universal top-level `error.code`** and no SDK provider-code catalog.
Use `statusCode` for an available HTTP status and inspect `innerError.code` only
when the underlying library supplies it. For example, an `ECONNRESET` transport
code remains on `innerError`; it is not promoted to the wrapper. A response body
is not copied onto `error.response`; it may be available through
`error.innerError.response` for a transport error with a response.

Select the fields your application needs before recording errors. URLs,
responses, validation data and nested error objects can contain request or
account information.

## Validation and limits

- HTTP/transport failures become `Route4MeApiError` and bypass successful-response
  validation. Network failures without a response have no HTTP status or URL
  metadata on the wrapper.
- A resource's built-in validator can return an SDK error even after HTTP 200.
  For example, `Members.validateSession` returns `Route4MeApiError` with
  `Not authenticated` for a valid response whose `authenticated` value is false,
  and `Route4MeValidationError` for a malformed response.
- For resources that use the client `validate` option, return an `Error` to fail
  the request; the same object is passed to the callback or used to reject the
  promise. Return the validated data to succeed. A thrown exception is not
  caught and converted by the response handler. Resource-specific validators
  take precedence over the client validator.
- Without an applicable validator, a successful JSON response is returned as
  data. An arbitrary `errors` property does not automatically trigger rejection.
  There is no common parser for every endpoint's error body.
- Some input failures are delivered asynchronously before a request is sent;
  others, including a missing API key in the constructor, throw synchronously.
  Do not assume every programming or configuration error becomes a promise
  rejection.

The offline regression suite checks these request-handler contracts using
synthetic HTTP responses and transport failures. It does not establish all live
provider responses, platform-specific transport codes, or endpoint error formats.
