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
