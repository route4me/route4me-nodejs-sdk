"use strict"

const errors = require("../errors")
const endpoint = "/api/v5.0/driver-reviews"

function requireObject(value, name) {
	if (null === value || "object" !== typeof value || Array.isArray(value)) {
		throw new errors.Route4MeError(`${name} must be an object`)
	}
	return value
}

function reviewId(value) {
	if (("string" !== typeof value && !Number.isSafeInteger(value)) ||
		!String(value).trim() || "." === String(value) || ".." === String(value) || /[\/\\;]/.test(String(value))) {
		throw new errors.Route4MeError("A review ID must be a nonempty path segment")
	}
	return encodeURIComponent(String(value))
}

function listQuery(filters) {
	const options = null === filters || undefined === filters ? {} : requireObject(filters, "Review filters")
	const query = {}
	const fields = ["rating", "member_id", "start", "end", "page", "per_page"]
	fields.forEach((field) => {
		const value = options[field]
		if (undefined === value || null === value) return
		if ("start" === field || "end" === field) {
			if ("string" !== typeof value) throw new errors.Route4MeError(`${field} must be a date string`)
		} else if ("member_id" === field && "string" === typeof value && /^\d+$/.test(value)) {
			// Preserve large numeric member IDs without rounding them in JavaScript.
		} else if (!Number.isSafeInteger(value) || (("page" === field || "per_page" === field) && value < 1)) {
			throw new errors.Route4MeError(`${field} must be an integer${"page" === field || "per_page" === field ? " greater than zero" : ""}`)
		}
		query[field] = value
	})
	return query
}

/** Driver reviews through API V5. @category DriverReviews */
class DriverReviews {
	/** @private @param {RequestManager} requestManager */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Supply page with per_page and start with end. The API response, including pagination, is returned unchanged.
	 * @param {Object} [options] Query filters; null fields are omitted
	 * @param {number} [options.rating] Integer rating to match
	 * @param {number|string} [options.member_id] Driver member ID
	 * @param {string} [options.start] First date, such as 2026-01-01
	 * @param {string} [options.end] Last date, such as 2026-01-31
	 * @param {number} [options.page] Page number starting at 1
	 * @param {number} [options.per_page] Positive number of reviews per page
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
	 * Retrieve a review by its rating_id.
	 * @param {string|number} id Review ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(id, callback) {
		return this._send({ method: "GET", id }, callback)
	}

	/**
	 * Create a review from JSON fields tracking_number, rating from 0 to 4 and review text.
	 * @param {Object} data Review JSON body
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(data, callback) {
		return this._send({ method: "POST", body: data }, callback)
	}

	/**
	 * Update a review with PUT. Include tracking_number and rating from 0 to 4.
	 * @param {string|number} id Review ID
	 * @param {Object} data Review JSON body
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(id, data, callback) {
		return this._send({ method: "PUT", id, body: data }, callback)
	}

	/**
	 * PATCH requires tracking_number and rating from 0 to 4.
	 * @param {string|number} id Review ID
	 * @param {Object} data Review JSON body
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	patch(id, data, callback) {
		return this._send({ method: "PATCH", id, body: data }, callback)
	}

	/**
	 * Get review-page settings for the authenticated member's account.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getSettingsByMember(callback) {
		return this._send({ method: "GET", suffix: "/settings/get-by-member" }, callback)
	}

	/**
	 * Upload review-page settings as JSON. logo_picture is a data URL such as data:image/png;base64,...
	 * @param {Object} data Settings body (logo_picture, question, logo_background_color)
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	uploadSettings(data, callback) {
		return this._send({ method: "POST", suffix: "/settings/upload", body: data }, callback)
	}

	/** @private */
	_send(options, callback) {
		let path = endpoint + (options.suffix || "")
		let qs
		let body
		try {
			if (Object.prototype.hasOwnProperty.call(options, "id")) path += "/" + reviewId(options.id)
			if (Object.prototype.hasOwnProperty.call(options, "filters")) qs = listQuery(options.filters)
			if (Object.prototype.hasOwnProperty.call(options, "body")) {
				body = Object.assign({}, requireObject(options.body, "Review data"))
			}
		} catch (error) {
			return this.r._makeError(error, callback)
		}
		return this.r._makeRequest5({
			method: options.method, path, qs, body, bearerAuth: true, validationContext: null,
		}, callback)
	}
}

module.exports = DriverReviews
