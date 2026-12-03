"use strict"

const errors = require("../errors")
const endpoint = "/api/v5.0/address-book/locations/types"

function requireObject(value, name) {
	if (null === value || "object" !== typeof value || Array.isArray(value)) {
		throw new errors.Route4MeError(`${name} must be an object`)
	}
	return value
}

function locationTypeId(value) {
	if (("string" !== typeof value && !Number.isSafeInteger(value)) || !String(value).trim() ||
		"." === String(value) || ".." === String(value) || /[\/\\;]/.test(String(value))) {
		throw new errors.Route4MeError("A location type ID must be a nonempty path segment")
	}
	return encodeURIComponent(String(value))
}

function listQuery(value) {
	const options = null === value || undefined === value ? {} : requireObject(value, "List options")
	const filters = null === options.filters || undefined === options.filters ? {} : requireObject(options.filters, "Filters")
	const query = {}
	const flags = ["is_parent_type", "is_child_type", "only_custom_types"]
	flags.forEach((flag) => {
		if (null === filters[flag] || undefined === filters[flag]) return
		if ("boolean" !== typeof filters[flag]) throw new errors.Route4MeError(`${flag} must be a boolean`)
		query[`filters[${flag}]`] = filters[flag] ? 1 : 0
	})
	if (null !== filters.search_query && undefined !== filters.search_query) {
		if ("string" !== typeof filters.search_query) throw new errors.Route4MeError("search_query must be a string")
		query["filters[search_query]"] = filters.search_query
	}
	const pagination = ["page", "per_page"]
	pagination.forEach((field) => {
		if (null === options[field] || undefined === options[field]) return
		if (!Number.isSafeInteger(options[field]) || options[field] < 1) {
			throw new errors.Route4MeError(`${field} must be a positive integer`)
		}
		query[field] = options[field]
	})
	return query
}

function locationTypeBody(data) {
	requireObject(data, "Location type data")
	if ("string" !== typeof data.name || !data.name.length) throw new errors.Route4MeError("name is required")
	if ("boolean" !== typeof data.is_parent_type || "boolean" !== typeof data.is_child_type) {
		throw new errors.Route4MeError("is_parent_type and is_child_type must be supplied as booleans")
	}
	return Object.assign({}, data)
}

/** Address-book location types through API V5. @category LocationTypes */
class LocationTypes {
	/** @private @param {RequestManager} requestManager */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List location types, preserving the API pagination response.
	 * @param {Object} [options] Optional pagination and filters
	 * @param {number} [options.page] Page number starting at 1
	 * @param {number} [options.per_page] Positive number of types per page
	 * @param {Object} [options.filters] Filters sent as bracketed query parameters
	 * @param {boolean} [options.filters.is_parent_type] Match parent types
	 * @param {boolean} [options.filters.is_child_type] Match child types
	 * @param {boolean} [options.filters.only_custom_types] Only account-created types
	 * @param {string} [options.filters.search_query] Type-name search text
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
	 * Retrieve a location type by ID.
	 * @param {string|number} id Location type ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(id, callback) {
		return this._send({ method: "GET", id }, callback)
	}

	/**
	 * Create a location type in the address book.
	 * @param {Object} data JSON body with name, is_parent_type and is_child_type
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(data, callback) {
		return this._send({ method: "POST", body: data }, callback)
	}

	/**
	 * Update the type's name, optional description and parent/child flags with PUT.
	 * @param {string|number} id Location type ID
	 * @param {Object} data JSON body requiring name, is_parent_type and is_child_type
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(id, data, callback) {
		return this._send({ method: "PUT", id, body: data }, callback)
	}

	/**
	 * Delete the specified location type, returning the API response unchanged.
	 * @param {string|number} id Location type ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	remove(id, callback) {
		return this._send({ method: "DELETE", id }, callback)
	}

	/** @private */
	_send(options, callback) {
		let path = endpoint
		let qs
		let body
		try {
			if (Object.prototype.hasOwnProperty.call(options, "id")) path += "/" + locationTypeId(options.id)
			if (Object.prototype.hasOwnProperty.call(options, "filters")) qs = listQuery(options.filters)
			if (Object.prototype.hasOwnProperty.call(options, "body")) body = locationTypeBody(options.body)
		} catch (error) {
			return this.r._makeError(error, callback)
		}
		return this.r._makeRequest5({
			method: options.method, path, qs, body, bearerAuth: true, validationContext: null,
		}, callback)
	}
}

module.exports = LocationTypes
