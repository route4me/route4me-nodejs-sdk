"use strict"

const { Route4MeValidationError, Route4MeError } = require("../errors")
const connectionsPath = "/api.v4/telematics/connections.php"
const writePath = "/api/v5.0/telematics/connections"

/**
 * Telematics gateway registration and connection management.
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
	 * List all enabled connections in one request. With connection_token,
	 * return one connection object or report HTTP 404. Pagination is ignored.
	 *
	 * @param {Object} [options] Connection filters
	 * @param {string} [options.connection_token] Connection token, sent unchanged
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listConnectionsV5(options, callback) {
		if ("function" === typeof options) {
			callback = options
			options = undefined
		}
		const qs = {}
		if (options != null) {
			if ("object" !== typeof options || Array.isArray(options)) {
				return this.r._makeError(new Route4MeValidationError("Connection filters must be an object", options), callback)
			}
			if (options.connection_token !== undefined) {
				if ("string" !== typeof options.connection_token) {
					return this.r._makeError(new Route4MeValidationError("connection_token must be a string", options), callback)
				}
				qs.connection_token = options.connection_token
			}

		}
		return this.r._makeRequest5({
			method: "GET", path: "/api/v5.0/telematics/connections",
			qs, omitBody: true, validationContext: null,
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
		if ("string" !== typeof connectionToken || !connectionToken.trim()) {
			return this.r._makeError(new Route4MeError("Connection token is required"), callback)
		}
		return this.r._makeRequest({
			method: "GET", path: connectionsPath,
			qs: { api_token: apiToken, connection_token: connectionToken },
			validationContext: null,
		}, callback)
	}

	/**
	 * Create a connection with vendor-specific credentials.
	 * @param {Object} data - Connection fields including vendor_id
	 * @param {string} data.name - Connection name
	 * @param {number} data.vehicle_position_refresh_rate - Refresh interval from 60 to 999
	 * @param {string} [data.vendor_api_key] - Vendor key if required
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	createConnection(data, callback) {
		return this.r._makeRequest5({
			method: "POST", path: writePath, bearerAuth: true,
			body: data, validationContext: null,
		}, callback)
	}

	/**
	 * Update a gateway connection.
	 * @param {string} connectionToken - Connection token
	 * @param {Object} data - Updated fields, using vendor_api_key for a vendor key
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	updateConnection(connectionToken, data, callback) {
		if ("string" !== typeof connectionToken || !connectionToken.trim()) {
			return this.r._makeError(new Route4MeError("Connection token is required"), callback)
		}
		return this.r._makeRequest5({
			method: "PUT", path: writePath, bearerAuth: true,
			qs: { connection_token: connectionToken },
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
		if ("string" !== typeof connectionToken || !connectionToken.trim()) {
			return this.r._makeError(new Route4MeError("Connection token is required"), callback)
		}
		return this.r._makeRequest({
			method: "DELETE", path: connectionsPath,
			qs: { api_token: apiToken, connection_token: connectionToken },
			validationContext: null,
		}, callback)
	}

}

module.exports = Telematics
