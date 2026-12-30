"use strict"

const errors = require("../errors")

function vendorQuery(filters) {
	const options = null === filters || undefined === filters ? {} : filters
	if ("object" !== typeof options || Array.isArray(options)) {
		throw new errors.Route4MeError("Vendor filters must be an object")
	}

	const query = {}
	const textFields = ["search", "country", "feature", "size"]
	textFields.forEach((field) => {
		const value = options[field]
		if (undefined === value || null === value) return
		if ("string" !== typeof value) {
			throw new errors.Route4MeError(`Vendor filter ${field} must be a string`)
		}
		query[field] = value
	})

	const flags = ["is_integrated", "display_hidden"]
	flags.forEach((field) => {
		const value = options[field]
		if (undefined === value || null === value) return
		if ("boolean" !== typeof value) {
			throw new errors.Route4MeError(`Vendor filter ${field} must be a boolean`)
		}
		query[field] = value ? 1 : 0
	})

	const pageFields = ["page", "per_page"]
	pageFields.forEach((field) => {
		const value = options[field]
		if (undefined === value || null === value) return
		if (!Number.isSafeInteger(value) || 1 > value || ("per_page" === field && 500 < value)) {
			throw new errors.Route4MeError(`Vendor filter ${field} must be a positive integer within its range`)
		}
		query[field] = value
	})

	if (undefined !== options.features && null !== options.features) {
		if (!Array.isArray(options.features) || options.features.some(value =>
			"string" === typeof value ? !/^[1-9][0-9]*$/.test(value) : !Number.isSafeInteger(value) || value < 1)) {
			throw new errors.Route4MeError("Vendor filter features must be an array of numeric feature IDs")
		}
		// Superagent repeats array keys; the explicit brackets preserve the API's features[] format.
		query["features[]"] = options.features.slice()
	}

	return query
}

/**
 * Current telematics vendor catalog API.
 *
 * @category TelematicsVendorsV5
 */
class TelematicsVendorsV5 {
	/**
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List telematics vendors, optionally filtering the catalog.
	 * The API returns a response object containing a data array.
	 *
	 * @param {Object} [options] - Vendor filters; null fields are omitted
	 * @param {string} [options.search] - Text in the vendor name
	 * @param {string} [options.country] - Country code
	 * @param {string} [options.feature] - One required feature
	 * @param {Array<number|string>} [options.features] - Match any of these numeric feature IDs
	 * @param {string} [options.size] - Vendor size, such as global
	 * @param {boolean} [options.is_integrated] - Filter by Route4Me integration status
	 * @param {boolean} [options.display_hidden] - Include hidden vendors
	 * @param {number} [options.page] - Page number, starting at 1
	 * @param {number} [options.per_page] - Page size from 1 to 500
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
			query = vendorQuery(filters)
		} catch (error) {
			return this.r._makeError(error, cb)
		}

		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/telematics/vendors/all",
			qs: query,
			bearerAuth: true,
			omitBody: true,
			validationContext: null,
		}, cb)
	}

	/**
	 * Get one vendor, including its supported connection credentials and entities.
	 *
	 * @param {number|string} id - Connection vendor_id, distinct from catalog IDs
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(id, callback) {
		if ("string" === typeof id ? !id.trim() : !Number.isSafeInteger(id) || id < 1) {
			return this.r._makeError(new errors.Route4MeError("A connection vendor_id is required"), callback)
		}
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/telematics/vendors",
			qs: { vendor_id: id },
			bearerAuth: true,
			omitBody: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Search the vendor catalog by text or by the filters accepted by list.
	 *
	 * @param {string|Object} criteria - Name text or vendor filters
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	search(criteria, callback) {
		return this.list("string" === typeof criteria ? { search: criteria } : criteria, callback)
	}
}

module.exports = TelematicsVendorsV5
