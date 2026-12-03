"use strict"

/**
 * Base type for SDK errors. Input checks and application validators may also
 * return ordinary JavaScript Error objects. No universal numeric code is assigned.
 *
 * @category Errors
 */
class Route4MeError extends Error {
	/**
	 * Create Route4MeError
	 * @param  {string} msg - Human-readable description
	 * @param  {Error} [innerError] - Original cause; stored unchanged or null when omitted
	 * @return {Route4MeError} SDK error with message and innerError
	 * @private
	 * @inner
	 */
	constructor(msg, innerError) {
		super(msg)

		this.innerError = innerError || null
		this.name = "Route4MeError"

		// // TODO: use this code!!
		// Object.defineProperty(this, 'name', {
		// 	configurable: true,
		// 	enumerable : false,
		// 	value : this.constructor.name,
		// 	writable : true,
		// });
	}
}

/**
 * HTTP/transport failure or an API failure detected by a resource validator.
 * statusCode and apiPath are copied from a supplied response. Without a response,
 * those properties are absent. Transport codes remain on innerError when supplied.
 *
 * @category Errors
 */
class Route4MeApiError extends Route4MeError {
	/**
	 * Create Route4MeApiError
	 * @param  {string} msg - Error description, normally the transport error's message
	 * @param  {Object} [res] - HTTP response with statusCode and request.url
	 * @param  {Error} [innerError] - Original HTTP/transport error, retained unchanged
	 * @return {Route4MeApiError} API error with any available response metadata
	 * @private
	 * @inner
	 */
	constructor(msg, res, innerError) {
		super(msg, innerError)

		// TODO: remove this line:
		this.name = "Route4MeApiError"

		if (res) {
			this.statusCode = res.statusCode
			this.apiPath = res.request.url
		}
	}
}

/**
 * Validation failure with the original data under consideration.
 *
 * @category Errors
 */
class Route4MeValidationError extends Route4MeError {
	/**
	 * Create Route4MeValidationError
	 * @param  {string} msg         - Message
	 * @param  {*}      data        - Data under consideration
	 * @param  {Error}  innerError  - Error, caused this error
	 * @return {Route4MeValidationError}
	 * @private
	 * @inner
	 */
	constructor(msg, data, innerError) {
		super(msg, innerError)

		// TODO: remove this line:
		this.name = "Route4MeValidationError"

		/**
		 * Data under consideration
		 * @type {*}
		 */
		this.data = data
	}
}

exports.Route4MeError = Route4MeError
exports.Route4MeApiError = Route4MeApiError
exports.Route4MeValidationError = Route4MeValidationError
