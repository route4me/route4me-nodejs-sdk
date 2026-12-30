"use strict"

const errors = require("../errors")

function avoidanceQuery(filters) {
	const options = null === filters || undefined === filters ? {} : filters
	if ("object" !== typeof options || Array.isArray(options)) {
		throw new errors.Route4MeError("Avoidance zone filters must be an object")
	}

	const query = {}
	const numberFields = ["position_lat", "position_lng", "distance"]
	numberFields.forEach((field) => {
		const value = options[field]
		if (undefined === value || null === value) return
		if (!Number.isFinite(value)) {
			throw new errors.Route4MeError(`Avoidance zone filter ${field} must be a finite number`)
		}
		query[field] = value
	})

	if ((undefined === query.position_lat) !== (undefined === query.position_lng)) {
		throw new errors.Route4MeError("position_lat and position_lng must be supplied together")
	}
	if (undefined !== options.search_query && null !== options.search_query) {
		if ("string" !== typeof options.search_query) {
			throw new errors.Route4MeError("Avoidance zone filter search_query must be a string")
		}
		query.search_query = options.search_query
	}
	return query
}

/**
 * Avoidance zone listing through API V5.
 *
 * @category AvoidanceZonesV5
 */
class AvoidanceZonesV5 {
	/**
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List avoidance zones, optionally filtering by a point or search text.
	 * The response contains the matching zones under results.
	 *
	 * @param {Object} [options] - Query filters; null fields are omitted
	 * @param {number} [options.position_lat] - Latitude, supplied with position_lng
	 * @param {number} [options.position_lng] - Longitude, supplied with position_lat
	 * @param {number} [options.distance] - Radius around the point
	 * @param {string} [options.search_query] - Text to search for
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
			query = avoidanceQuery(filters)
		} catch (error) {
			return this.r._makeError(error, cb)
		}

		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/avoidance",
			qs: query,
			bearerAuth: true,
			omitBody: true,
			validationContext: null,
		}, cb)
	}
}

module.exports = AvoidanceZonesV5
