"use strict"

/**
 * Authentication history API configuration.
 *
 * @category AuthHistory
 */
class AuthHistory {
	/**
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Get the sortable and filterable fields and preferences of the authentication history API.
	 * This operation retrieves configuration metadata, not authentication records.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback] - Receives the configuration response
	 */
	getApiConfig(callback) {
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/auth-history/apiconf",
			bearerAuth: true,
			omitBody: true,
			validationContext: null,
		}, callback)
	}
}

module.exports = AuthHistory
