"use strict"

const connectionsPath = "/api.v4/telematics/connections.php"

/**
 * Telematics gateway registration, connections and vendor connection metadata.
 * Methods preserve the gateway's complete JSON response.
 *
 * @category Telematics
 */
class Telematics {
	/**
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Register a member with the telematics gateway.
	 *
	 * @param {number} memberId - Member ID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	registerMember(memberId, callback) {
		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/telematics/register.php",
			qs: { member_id: memberId },
			validationContext: null,
		}, callback)
	}

	/**
	 * List the connections accessible to a gateway API token.
	 *
	 * @param {string} apiToken - Telematics gateway API token
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listConnections(apiToken, callback) {
		return this.r._makeRequest({
			method: "GET", path: connectionsPath,
			qs: { api_token: apiToken }, validationContext: null,
		}, callback)
	}

	/**
	 * Retrieve one gateway connection.
	 *
	 * @param {string} apiToken - Telematics gateway API token
	 * @param {string} connectionToken - Connection token
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getConnection(apiToken, connectionToken, callback) {
		return this.r._makeRequest({
			method: "GET", path: connectionsPath,
			qs: { api_token: apiToken, connection_token: connectionToken },
			validationContext: null,
		}, callback)
	}

	/**
	 * Create a gateway connection using the vendor-specific credentials payload.
	 *
	 * @param {string} apiToken - Telematics gateway API token
	 * @param {Object} data - Connection payload, including vendor_id and vendor credentials
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	createConnection(apiToken, data, callback) {
		return this.r._makeRequest({
			method: "POST", path: connectionsPath,
			qs: { api_token: apiToken }, body: data, validationContext: null,
		}, callback)
	}

	/**
	 * Update a gateway connection using the vendor-specific credentials payload.
	 *
	 * @param {string} apiToken - Telematics gateway API token
	 * @param {string} connectionToken - Connection token
	 * @param {Object} data - Updated connection payload
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	updateConnection(apiToken, connectionToken, data, callback) {
		return this.r._makeRequest({
			method: "PUT", path: connectionsPath,
			qs: { api_token: apiToken, connection_token: connectionToken },
			body: data, validationContext: null,
		}, callback)
	}

	/**
	 * Delete one gateway connection.
	 *
	 * @param {string} apiToken - Telematics gateway API token
	 * @param {string} connectionToken - Connection token
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	removeConnection(apiToken, connectionToken, callback) {
		return this.r._makeRequest({
			method: "DELETE", path: connectionsPath,
			qs: { api_token: apiToken, connection_token: connectionToken },
			validationContext: null,
		}, callback)
	}

	/**
	 * Retrieve vendor connection metadata accessible to a gateway API token.
	 *
	 * @param {string} apiToken - Telematics gateway API token
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getVendorsInfo(apiToken, callback) {
		return this.r._makeRequest({
			method: "GET", path: "/api.v4/telematics/vendors.php",
			qs: { api_token: apiToken }, validationContext: null,
		}, callback)
	}
}

module.exports = Telematics
