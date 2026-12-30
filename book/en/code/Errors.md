<a id="Route4MeError" name="Route4MeError"></a>

## Route4MeError ℗

Base type for SDK errors. Input checks and application validators may also return
ordinary JavaScript Error objects. No universal numeric code is assigned.

See [Handling SDK errors](../tutorials/error-handling.md) for callback/promise
examples, available fields and validation limits.

**Category**: Errors  
**Access**: private  
<a id="new_Route4MeError_new" name="new_Route4MeError_new"></a>

### new Route4MeError(msg, innerError)

Create Route4MeError

**Returns**: [<code>Route4MeError</code>](#Route4MeError) - SDK error with message and innerError  

| Param | Type | Description |
| --- | --- | --- |
| msg | <code>string</code> | Human-readable description |
| [innerError] | <code>Error</code> | Original cause; stored unchanged or null when omitted |

<a id="Route4MeApiError" name="Route4MeApiError"></a>

## Route4MeApiError ℗

HTTP/transport failure or an API failure detected by a resource validator.
`statusCode` and `apiPath` are copied from a supplied response. Without a response,
those properties are absent. Transport codes remain on `innerError` when supplied.

**Category**: Errors  
**Access**: private  
<a id="new_Route4MeApiError_new" name="new_Route4MeApiError_new"></a>

### new Route4MeApiError(msg, res, innerError)

Create Route4MeApiError

**Returns**: [<code>Route4MeApiError</code>](#Route4MeApiError) - API error with any available response metadata  

| Param | Type | Description |
| --- | --- | --- |
| msg | <code>string</code> | Error description, normally the transport error's message |
| [res] | <code>Object</code> | HTTP response with statusCode and request.url |
| [innerError] | <code>Error</code> | Original HTTP/transport error, retained unchanged |

<a id="Route4MeValidationError" name="Route4MeValidationError"></a>

## Route4MeValidationError ℗

Validation failure with the original data under consideration.

**Category**: Errors  
**Access**: private  

* [Route4MeValidationError](#Route4MeValidationError) ℗
    * [new Route4MeValidationError(msg, data, innerError)](#new_Route4MeValidationError_new)
    * [.data](#Route4MeValidationError+data) : <code>\*</code>

<a id="new_Route4MeValidationError_new" name="new_Route4MeValidationError_new"></a>

### new Route4MeValidationError(msg, data, innerError)

Create Route4MeValidationError


| Param | Type | Description |
| --- | --- | --- |
| msg | <code>string</code> | Message |
| data | <code>\*</code> | Data under consideration |
| innerError | <code>Error</code> | Error, caused this error |

<a id="Route4MeValidationError+data" name="Route4MeValidationError+data"></a>

### route4MeValidationError.data : <code>\*</code>

Data under consideration

