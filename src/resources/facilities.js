"use strict"

const errors = require("../errors")
const endpoint = "/api/v5.0/facilities"

function requireObject(value, name) {
	if (null === value || "object" !== typeof value || Array.isArray(value)) {
		throw new errors.Route4MeError(`${name} must be an object`)
	}
	return value
}

function facilityId(value) {
	if (("string" !== typeof value && !Number.isSafeInteger(value)) || !String(value).trim() ||
		"." === String(value) || ".." === String(value) || /[\/\\;]/.test(String(value))) {
		throw new errors.Route4MeError("A facility ID must be a nonempty path segment")
	}
	return encodeURIComponent(String(value))
}

function listQuery(filters) {
	const options = null === filters || undefined === filters ? {} : requireObject(filters, "Facility filters")
	const query = {}
	const fields = ["page", "per_page", "status", "search_query"]
	fields.forEach((field) => {
		const value = options[field]
		if (undefined === value || null === value) return
		if ("search_query" === field) {
			if ("string" !== typeof value) throw new errors.Route4MeError("search_query must be a string")
		} else if (!Number.isSafeInteger(value)) {
			throw new errors.Route4MeError(`${field} must be an integer`)
		} else if (("page" === field || "per_page" === field) && value < 1) {
			throw new errors.Route4MeError(`${field} must be greater than zero`)
		}
		query["status" === field ? "filters[status][]" : field] = value
	})
	return query
}

function facilityBody(data, method) {
	requireObject(data, "Facility data")
	const fields = ["facility_alias", "address", "coordinates", "facility_types"]
	if ("PUT" === method) fields.push("status")
	fields.forEach((field) => {
		if (undefined === data[field] || null === data[field]) {
			throw new errors.Route4MeError(`Facility data requires ${field}`)
		}
	})
	return Object.assign({}, data)
}

/** Facilities through API V5. @category Facilities */
class Facilities {
	/** @private @param {RequestManager} requestManager */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Create a facility with a JSON body; return the API response unchanged.
	 * @param {Object} data Facility creation payload
	 * @param {string} data.facility_alias Facility name
	 * @param {string} data.address Facility address
	 * @param {Object} data.coordinates Numeric lat and lng coordinates
	 * @param {Object[]} data.facility_types Facility type assignments
	 * @param {number} data.facility_types[].facility_type_id Integer facility type ID
	 * @param {boolean} data.facility_types[].is_default Required on each type. Exactly one must be true.
	 * @param {number} [data.status] 1 active, 2 archived, 3 in review
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(data, callback) {
		return this._send({ method: "POST", body: data }, callback)
	}

	/**
	 * List facilities, returning the API pagination response unchanged.
	 * @param {Object} [options] Query filters; null fields are omitted
	 * @param {number} [options.page] Page number starting at 1
	 * @param {number} [options.per_page] Positive number of facilities per page
	 * @param {number} [options.status] 1 active, 2 archived, 3 in review
	 * @param {string} [options.search_query] Search text
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	list(options, callback) {
		let filters = options
		let cb = callback
		if (undefined === cb && "function" === typeof filters) {
			cb = filters
			filters = undefined
		}
		return this._send({ method: "GET", filters }, cb)
	}

	/**
	 * Retrieve one facility.
	 * @param {string|number} id Facility ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(id, callback) {
		return this._send({ method: "GET", id }, callback)
	}

	/**
	 * Update a facility with a JSON body containing facility_alias, address,
	 * coordinates ({lat, lng}), facility_types ([{facility_type_id, is_default}])
	 * and status are required. PUT clears accountable_person_id if omitted.
	 * Include the current accountable_person_id to preserve it.
	 * @param {string|number} id Facility ID
	 * @param {Object} data Facility JSON body
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(id, data, callback) {
		return this._send({ method: "PUT", id, body: data }, callback)
	}

	/**
	 * Archive the facility (status 2). Returns an empty array.
	 * @param {string|number} id Facility ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	remove(id, callback) {
		return this._send({ method: "DELETE", id }, callback)
	}

	/**
	 * List all facility types.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listTypes(callback) {
		return this._send({ method: "GET", types: true }, callback)
	}

	/**
	 * Retrieve one facility type.
	 * @param {number} id Integer facility type ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getType(id, callback) {
		return this._send({ method: "GET", types: true, id }, callback)
	}

	/** @private */
	_send(options, callback) {
		let path = endpoint + (options.types ? "/types" : "")
		let qs
		let body
		try {
			if (Object.prototype.hasOwnProperty.call(options, "id")) {
				if (options.types && !Number.isSafeInteger(options.id)) {
					throw new errors.Route4MeError("A facility type ID must be an integer")
				}
				path += "/" + facilityId(options.id)
			}
			if (Object.prototype.hasOwnProperty.call(options, "filters")) qs = listQuery(options.filters)
			if (Object.prototype.hasOwnProperty.call(options, "body")) body = facilityBody(options.body, options.method)
		} catch (error) {
			return this.r._makeError(error, callback)
		}
		return this.r._makeRequest5({
			method: options.method, path, qs, body, bearerAuth: true, validationContext: null,
		}, callback)
	}
}

module.exports = Facilities
