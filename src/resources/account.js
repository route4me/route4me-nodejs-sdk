"use strict"

/**
 * Account metadata and user lookup operations.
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
	 * List member users with an optional text filter.
	 *
	 * @param {Object} [options] - User filters
	 * @param {string} [options.query] - Search text
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getUsers(options, callback) {
		const callbackOnly = "function" === typeof options
		const opt = callbackOnly ? {} : options || {}
		const qs = {}
		if (undefined !== opt.query) { qs.query = opt.query }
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

}

module.exports = Account
