"use strict"

const errors = require("../errors")

/**
 * Route destination lookup and column configuration through API V5.
 *
 * @category RouteDestinations
 */
class RouteDestinations {
	/**
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Get a destination by its integer ID or UUID.
	 *
	 * @param {number|string} id - Destination ID
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the destination
	 */
	get(id, callback) {
		const validNumber = "number" === typeof id && Number.isSafeInteger(id) && 0 < id
		const validString = "string" === typeof id && id.trim()
		if (!validNumber && !validString) {
			return this.r._makeError(new errors.Route4MeValidationError("destination id is required", id), callback)
		}
		return this.r._makeRequest5({
			method: "GET",
			path: `/api/v5.0/route-destinations/${encodeURIComponent(id)}`,
			validationContext: null,
		}, callback)
	}

	/**
	 * Look up a destination by its label code.
	 *
	 * @param {string} labelCode - Destination label code
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the lookup result
	 */
	getByLabelCode(labelCode, callback) {
		if ("string" !== typeof labelCode || !labelCode.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("labelCode is required", labelCode), callback)
		}
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/route-destinations/sorting",
			qs: { label_code: labelCode },
			validationContext: null,
		}, callback)
	}

	/**
	 * Get destination columns and their saved display order.
	 *
	 * @param {string} key - Column configurator key
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives column configuration
	 */
	getColumns(key, callback) {
		if ("string" !== typeof key || !key.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("column configurator key is required", key), callback)
		}
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/route-destinations/columns",
			qs: { columns_configurator_key: key },
			validationContext: null,
		}, callback)
	}

	/**
	 * Save the display order of destination columns.
	 *
	 * @param {string} key - Column configurator key
	 * @param {Array<string>} order - Ordered column identifiers
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the saved order
	 */
	updateColumns(key, order, callback) {
		if ("string" !== typeof key || !key.trim()) {
			return this.r._makeError(new errors.Route4MeValidationError("column configurator key is required", key), callback)
		}
		if (!Array.isArray(order) || order.some(column => "string" !== typeof column)) {
			return this.r._makeError(new errors.Route4MeValidationError("order must be an array of column identifiers", order), callback)
		}
		return this.r._makeRequest5({
			method: "PUT",
			path: "/api/v5.0/route-destinations/columns",
			body: { columns_configurator_key: key, order: order.slice() },
			validationContext: null,
		}, callback)
	}
}

module.exports = RouteDestinations
