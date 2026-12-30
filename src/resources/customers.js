"use strict"

const { Route4MeError } = require("../errors")

function customerPath(customerId) {
	if (("string" !== typeof customerId && "number" !== typeof customerId)
		|| "" === String(customerId).trim()
		|| ("number" === typeof customerId && !Number.isFinite(customerId))) {
		throw new Route4MeError("Customer ID is required")
	}
	return `/api/v5.0/customers/${encodeURIComponent(customerId)}`
}

/**
 * Customer profiles in API V5. Requests use the client's API key as a bearer token.
 *
 * @category Customers
 */
class Customers {
	/** @private */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List customer profiles with filters, sorting and pagination. Returns the complete
	 * API response, including its items array. Empty parameters request the first page.
	 *
	 * @param {Object} [parameters] API list parameters, sent as a JSON body.
	 * @param {Object} [parameters.filters] Customer filters.
	 * @param {String} [parameters.filters.search_query] Search text.
	 * @param {String} [parameters.filters.view_mode] List view mode.
	 * @param {String[]} [parameters.filters.customer_id] Customer IDs.
	 * @param {String[]} [parameters.filters.name] Customer names.
	 * @param {String[]} [parameters.filters.external_id] External customer IDs.
	 * @param {Number[]} [parameters.filters.status] Customer statuses (1 active, 0 inactive).
	 * @param {String[]} [parameters.filters.currency] Currency codes.
	 * @param {String[]} [parameters.filters.facility_ids] Linked facility IDs.
	 * @param {Array<String[]>} [parameters.order_by] Field/direction pairs, such as [["name", "asc"]].
	 * @param {Number} [parameters.page] Page number, starting at 1.
	 * @param {Number} [parameters.per_page] Customers per page.
	 * @param {String[]} [parameters.fields] Customer fields to return.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	list(parameters, callback) {
		let data = parameters
		let cb = callback
		if (undefined === cb && "function" === typeof data) {
			cb = data
			data = undefined
		}
		if (null == data) {
			data = {}
		}
		if ("object" !== typeof data || Array.isArray(data)) {
			throw new Route4MeError("Customer list parameters must be an object")
		}
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/customers/list",
			body: Object.assign({}, data),
			bearerAuth: true,
			validationContext: null,
		}, cb)
	}

	/**
	 * Create a customer using API field names. Returns the complete API response.
	 *
	 * @param {Object} customer Customer properties.
	 * @param {String} customer.name Customer name.
	 * @param {String} customer.external_id External customer identifier.
	 * @param {Number} customer.status Customer status.
	 * @param {Number} customer.accountable_person_id Responsible team member ID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(customer, callback) {
		return this.r._makeRequest5({
			method: "POST",
			path: "/api/v5.0/customers",
			body: customer,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Get one customer by ID. Returns the complete API response.
	 *
	 * @param {String|Number} customerId Customer ID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(customerId, callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: customerPath(customerId),
			omitBody: true,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Update a customer using API field names. Returns the complete API response.
	 *
	 * @param {String|Number} customerId Customer ID.
	 * @param {Object} customer Customer properties to update.
	 * @param {Array} customer.facility_ids Include the current IDs to retain facility links.
	 * Omitting this field removes all links.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(customerId, customer, callback) {
		return this.r._makeRequest5({
			method: "PUT",
			path: customerPath(customerId),
			body: customer,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Delete one customer. A successful 204 response may have no response body.
	 *
	 * @param {String|Number} customerId Customer ID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	remove(customerId, callback) {
		return this.r._makeRequest5({
			method: "DELETE",
			path: customerPath(customerId),
			omitBody: true,
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}
}

module.exports = Customers
