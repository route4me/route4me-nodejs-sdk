"use strict"

/**
 * Account metadata and member registration operations.
 *
 * Responses retain the API's JSON structure. Account profiles and user records
 * can contain credentials; select the fields needed before displaying them.
 *
 * @category Account
 */
class Account {
	/**
	 * Constructor
	 *
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 * @return {Account} Account facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Retrieve capabilities, features and licensed modules of the account.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getCapabilities(callback) {
		return this.r._makeRequest({
			method: "GET",
			path: "/api/member/capabilities.php",
			validationContext: null,
		}, callback)
	}

	/**
	 * List member users, optionally with pagination.
	 *
	 * @param {Object} [options] - Pagination parameters
	 * @param {number} [options.limit] - Maximum records
	 * @param {number} [options.offset] - Records to skip
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getUsers(options, callback) {
		const callbackOnly = "function" === typeof options
		const opt = callbackOnly ? {} : options || {}
		const qs = {}
		if (undefined !== opt.limit) { qs.limit = opt.limit }
		if (undefined !== opt.offset) { qs.offset = opt.offset }
		return this.r._makeRequest({
			method: "GET",
			path: "/api/member/view_users.php",
			qs,
			validationContext: null,
		}, callbackOnly ? options : callback)
	}

	/**
	 * Retrieve the profile of the member associated with the API key.
	 * The response includes preferred_units and may include the account API key.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getProfile(callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/profile-api",
			bearerAuth: true,
			validationContext: null,
		}, callback)
	}

	/**
	 * Record a user license purchased through a mobile application.
	 *
	 * @param {Object} data - Purchase record
	 * @param {number} data.member_id - Member ID
	 * @param {string} data.session_guid - Member session
	 * @param {string} data.device_id - Device ID, sent in the query and body
	 * @param {string} data.device_type - Device type
	 * @param {string} data.subscription_name - Subscription name
	 * @param {string} data.token - Purchase token
	 * @param {string} data.payload - Purchase receipt
	 * @param {string} data.format - Response format
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	purchaseUserLicense(data, callback) {
		const body = Object.assign({}, data)
		const qs = {}
		if (undefined !== body.device_id) { qs.device_id = body.device_id }
		return this.r._makeRequest({
			method: "POST",
			path: "/api/member/user_license.php",
			qs,
			body,
			validationContext: null,
		}, callback)
	}

	/**
	 * Register a member for a webinar using the JSON request contract.
	 *
	 * @param {Object} data - Webinar registration
	 * @param {string} data.email_address - Email address
	 * @param {string} data.first_name - First name
	 * @param {string} data.last_name - Last name
	 * @param {string} data.phone_number - Phone number
	 * @param {string} data.company_name - Company name
	 * @param {number} data.member_id - Member ID
	 * @param {string} data.webinar_date - Webinar date
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	registerForWebinar(data, callback) {
		return this.r._makeRequest({
			method: "POST",
			path: "/actions/webinar_register.php",
			body: Object.assign({}, data),
			validationContext: null,
		}, callback)
	}
}

module.exports = Account
