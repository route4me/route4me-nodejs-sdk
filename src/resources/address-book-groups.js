"use strict"

const errors = require("../errors")

const groupPath = "/api.v4/address_book_group.php"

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
