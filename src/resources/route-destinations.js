"use strict"

const errors = require("../errors")

function isObject(value) {
	return null !== value && "object" === typeof value && !Array.isArray(value)
}

/**
 * Route destination lookup, listing, sequencing and column configuration through API V5.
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
	 * Get the fields available for filtering and sorting destination lists.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the fields response
	 */
	getFields(callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/route-destinations/list/fields",
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * List destinations using filters, sorting, field selection and pagination.
	 * The full response, including items and pagination metadata, is returned.
	 *
	 * @param {Object} data - JSON list request, passed through without changing its fields
	 * @param {Object} data.filters - Destination filters; use {} for no filter
	 * @param {Array<Array<string>>} [data.order_by] - Field/direction pairs
	 * @param {number} [data.page] - Requested page
	 * @param {number} [data.per_page] - Items per page
	 * @param {Array<string>} [data.fields] - Fields to return
	 * @param {string} [data.timezone] - IANA time zone
	 * @param {Object} [data.not_filters] - Negated destination filters
	 * @param {Object} [data.route] - Route-level filtering options
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the full list response
	 */
	list(data, callback) {
		if (!isObject(data) || !isObject(data.filters)) {
			return this.r._makeError(new errors.Route4MeValidationError("a request with a filters object is required", data), callback)
		}
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/route-destinations/list",
			body: data,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Compute a visit order for coordinates without changing an existing route.
	 *
	 * @param {Object} data - Sequence request
	 * @param {Array<{lat:number,lng:number}>} data.coordinates - Nonempty coordinate list
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives optimized_sequence
	 */
	getSequence(data, callback) {
		if (!isObject(data) || !Array.isArray(data.coordinates) || !data.coordinates.length
			|| !Array.from(data.coordinates).every(point => isObject(point)
				&& Number.isFinite(point.lat) && -90 <= point.lat && 90 >= point.lat
				&& Number.isFinite(point.lng) && -180 <= point.lng && 180 >= point.lng)) {
			return this.r._makeError(new errors.Route4MeValidationError("coordinates must be a nonempty array of valid lat/lng objects", data), callback)
		}
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/route-destinations/sequence",
			body: data,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Get all route destinations associated with an order UUID.
	 *
	 * @param {string} orderUuid - Order UUID
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the full items response
	 */
	getByOrder(orderUuid, callback) {
		if ("string" !== typeof orderUuid || !orderUuid.trim()
			|| "." === orderUuid || ".." === orderUuid || /[/\\;]/.test(orderUuid)) {
			return this.r._makeError(new errors.Route4MeValidationError("an order UUID without path separators is required", orderUuid), callback)
		}
		return this.r._makeRequest5({
			method: "GET",
			path: `/api/v5.0/route-destinations/order/${encodeURIComponent(orderUuid)}`,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Delete one route destination by its integer ID.
	 *
	 * @param {number|string} id - Positive integer ID; use a decimal string for large IDs
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the API response
	 */
	remove(id, callback) {
		const validNumber = "number" === typeof id && Number.isSafeInteger(id) && 0 < id
		const validString = "string" === typeof id && /^[1-9][0-9]*$/.test(id)
		if (!validNumber && !validString) {
			return this.r._makeError(new errors.Route4MeValidationError("a positive integer destination id is required", id), callback)
		}
		return this.r._makeRequest5({
			method: "DELETE",
			path: `/api/v5.0/route-destinations/${id}`,
			bearerAuth: true,
			validationContext: null,
		}, callback)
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
