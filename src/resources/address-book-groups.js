"use strict"

const errors = require("../errors")

const groupPath = "/api.v4/address_book_group.php"
const groupPathV5 = "/api/v5.0/address-book/groups"

function validateGroup(data) {
	if (!data || "string" !== typeof data.group_id) {
		return new errors.Route4MeValidationError("Invalid address book group response", data)
	}
	return data
}

function validateGroups(data) {
	if (!Array.isArray(data)) {
		return new errors.Route4MeValidationError("Invalid address book groups response", data)
	}
	return data
}

function validateRemoval(data, ctx, res) {
	if (!data || "boolean" !== typeof data.status) {
		return new errors.Route4MeValidationError("Invalid group removal response", data)
	}
	if (!data.status) {
		return new errors.Route4MeApiError("Could not remove address book group", res)
	}
	return data
}

/**
 * Address book groups and searches for their contacts.
 *
 * @category AddressBookGroups
 */
class AddressBookGroups {
	/**
	 * Constructor
	 *
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 * @return {AddressBookGroups} Address book groups facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Create an address book group.
	 *
	 * @param {Object} data - Group definition
	 * @param {string} data.group_name - Group name
	 * @param {string} [data.group_color] - Group color
	 * @param {string} [data.group_icon] - Group icon
	 * @param {Object} data.filter - Group filter with condition and rules
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(data, callback) {
		return this.r._makeRequest({
			method: "POST",
			path: groupPath,
			body: Object.assign({}, data),
			validationContext: validateGroup,
		}, callback)
	}

	/**
	 * Retrieve a group by ID.
	 *
	 * @param {string} id - Group ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(id, callback) {
		return this.r._makeRequest({
			method: "GET",
			path: groupPath,
			qs: { group_id: id },
			validationContext: validateGroup,
		}, callback)
	}

	/**
	 * List groups, optionally with pagination.
	 *
	 * @param {Object} [options] - Pagination
	 * @param {number} [options.offset] - Offset
	 * @param {number} [options.limit] - Limit
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	list(options, callback) {
		const callbackOnly = "function" === typeof options
		const opt = callbackOnly ? {} : options || {}
		const qs = {}
		if (undefined !== opt.offset) { qs.offset = opt.offset }
		if (undefined !== opt.limit) { qs.limit = opt.limit }
		return this.r._makeRequest({
			method: "GET",
			path: groupPath,
			qs,
			validationContext: validateGroups,
		}, callbackOnly ? options : callback)
	}

	/**
	 * List V5 group definitions. Returns the complete object containing results.
	 * Uses baseUrl5 and sends the API key as a bearer token, with no request body.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listV5(callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: groupPathV5,
			bearerAuth: true,
			omitBody: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Find V5 contacts matching group rules, not group definitions.
	 * Sends the supplied JSON body unchanged; returns the complete response
	 * including results, total and fields when present.
	 *
	 * @param {Object} data - Contact filter payload
	 * @param {Object} data.rules - Rule tree with condition and nested rules
	 * @param {Object} [data.bounding_box] - Rectangle with top, left, bottom and right
	 * @param {string[]} [data.fields] - Requested contact fields, in order
	 * @param {Array[]} [data.order_by] - Field and direction pairs
	 * @param {number} [data.offset] - Offset
	 * @param {number} [data.limit] - Maximum contacts to return
	 * @param {Object} [options] - Request options
	 * @param {string} [options.display] - all, routed or unrouted; omitted by default
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	filterContacts(data, options, callback) {
		const callbackOnly = "function" === typeof options
		const cb = callbackOnly ? options : callback
		const opt = callbackOnly ? {} : options || {}
		if (!data || "object" !== typeof data || Array.isArray(data) ||
			!data.rules || "object" !== typeof data.rules || Array.isArray(data.rules)) {
			return this.r._makeError(new errors.Route4MeValidationError(
				"A contact filter with a rules object is required", data), cb)
		}
		if ("object" !== typeof opt || Array.isArray(opt) ||
			(undefined !== opt.display && !["all", "routed", "unrouted"].includes(opt.display))) {
			return this.r._makeError(new errors.Route4MeValidationError(
				"display must be all, routed or unrouted when provided", options), cb)
		}
		const qs = {}
		if (undefined !== opt.display) { qs.display = opt.display }
		return this.r._makeRequest5({
			method: "POST",
			path: groupPathV5 + "/filter/all",
			bearerAuth: true,
			qs,
			body: Object.assign({}, data),
			validationContext: null,
		}, cb)
	}

	/**
	 * Update a group's properties.
	 *
	 * @param {string} id - Group ID
	 * @param {Object} data - Group properties, as accepted by create
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(id, data, callback) {
		return this.r._makeRequest({
			method: "PUT",
			path: groupPath,
			body: Object.assign({}, data, { group_id: id }),
			validationContext: validateGroup,
		}, callback)
	}

	/**
	 * Remove a group. The response retains the API's status field.
	 *
	 * @param {string} id - Group ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	remove(id, callback) {
		return this.r._makeRequest({
			method: "DELETE",
			path: groupPath,
			body: { group_id: id },
			validationContext: validateRemoval,
		}, callback)
	}

	/**
	 * Search address book contacts with a JSON filter.
	 *
	 * @param {Object} data - Search payload
	 * @param {string[]} [data.fields] - Fields to return
	 * @param {number} [data.offset] - Offset
	 * @param {number} [data.limit] - Limit
	 * @param {Object} [data.filter] - Query and display filter
	 * @param {Object} [options] - Request options
	 * @param {number|string} [options.app_version] - Optional application version
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	search(data, options, callback) {
		const callbackOnly = "function" === typeof options
		const opt = callbackOnly ? {} : options || {}
		const qs = {}
		if (undefined !== opt.app_version) { qs.app_version = opt.app_version }
		return this.r._makeRequest({
			method: "POST",
			path: "/api.v4/address_book.php",
			qs,
			body: Object.assign({}, data),
			validationContext: "AddressBook.AddressBookSearchResult",
		}, callbackOnly ? options : callback)
	}

	/**
	 * Retrieve the contacts selected by an address book group.
	 *
	 * @param {string} id - Group ID
	 * @param {Object} [options] - Contact projection
	 * @param {string[]} [options.fields] - Fields to return
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getContacts(id, options, callback) {
		const callbackOnly = "function" === typeof options
		const opt = callbackOnly ? {} : options || {}
		const body = { group_id: id }
		if (undefined !== opt.fields) { body.fields = opt.fields }
		return this.r._makeRequest({
			method: "POST",
			path: "/api/address_book/get_search_group_addresses.php",
			body,
			validationContext: "AddressBook.AddressBookSearchResult",
		}, callbackOnly ? options : callback)
	}
}

module.exports = AddressBookGroups
