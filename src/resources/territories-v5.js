"use strict"

const errors = require("../errors")

function territoryQuery(filters) {
	const options = null === filters || undefined === filters ? {} : filters
	if ("object" !== typeof options || Array.isArray(options)) {
		throw new errors.Route4MeError("Territory filters must be an object")
	}
	const query = {}
	const coordinates = ["lat", "lng"]
	coordinates.forEach((field) => {
		if (null === options[field] || undefined === options[field]) return
		if (!Number.isFinite(options[field])) throw new errors.Route4MeError(`${field} must be a finite number`)
		query[field] = options[field]
	})
	if ((undefined === query.lat) !== (undefined === query.lng)) {
		throw new errors.Route4MeError("lat and lng must be supplied together")
	}
	const textFields = ["date", "scheduled_start", "scheduled_end", "search_query"]
	textFields.forEach((field) => {
		if (null === options[field] || undefined === options[field]) return
		if ("string" !== typeof options[field]) throw new errors.Route4MeError(`${field} must be a string`)
		query[field] = options[field]
	})
	if (undefined !== query.search_query && !query.search_query.trim()) delete query.search_query
	if ((undefined === query.scheduled_start) !== (undefined === query.scheduled_end) ||
		(undefined !== query.scheduled_start && (!query.scheduled_start.trim() || !query.scheduled_end.trim()))) {
		throw new errors.Route4MeError("scheduled_start and scheduled_end must be supplied together")
	}
	const flags = ["addresses", "orders", "addresses_count", "orders_count"]
	flags.forEach((field) => {
		if (null === options[field] || undefined === options[field]) return
		if ("boolean" !== typeof options[field]) throw new errors.Route4MeError(`${field} must be a boolean`)
		query[field] = options[field] ? 1 : 0
	})
	return query
}

/** Territory listing through API V5. @category TerritoriesV5 */
class TerritoriesV5 {
	/** @private @param {RequestManager} requestManager */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List territories with optional point, order-date and address/order filters.
	 * Dates filter orders and orders_count only. Supply both range endpoints or neither.
	 * The API response, including its results array, is returned unchanged.
	 * @param {Object} [options] Query filters; null fields are omitted
	 * @param {number} [options.lat] Latitude, supplied with lng
	 * @param {number} [options.lng] Longitude, supplied with lat
	 * @param {string} [options.date] Order date as YYYY-MM-DD
	 * @param {string} [options.scheduled_start] First scheduled order date as YYYY-MM-DD
	 * @param {string} [options.scheduled_end] Last scheduled order date as YYYY-MM-DD
	 * @param {string} [options.search_query] Territory search text
	 * @param {boolean} [options.addresses] Include address IDs
	 * @param {boolean} [options.orders] Include order IDs
	 * @param {boolean} [options.addresses_count] Include address counts
	 * @param {boolean} [options.orders_count] Include order counts
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	list(options, callback) {
		let filters = options
		let cb = callback
		if (undefined === cb && "function" === typeof filters) {
			cb = filters
			filters = undefined
		}
		let query
		try {
			query = territoryQuery(filters)
		} catch (error) {
			return this.r._makeError(error, cb)
		}
		return this.r._makeRequest5({
			method: "GET", path: "/api/v5.0/territories", qs: query,
			bearerAuth: true, validationContext: null,
		}, cb)
	}
}

module.exports = TerritoriesV5
