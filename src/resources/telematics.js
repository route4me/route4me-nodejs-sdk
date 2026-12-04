"use strict"

const { Route4MeValidationError } = require("../errors")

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
	 * List or filter V5 connections belonging to the authenticated member.
	 * Uses the client's V5 base URL and Route4Me API key. Returns the complete
	 * decoded response without selecting one connection or fetching more pages.
	 * Omitted filters and pagination values are left to the API.
	 *
	 * @param {Object} [options] Connection filters
	 * @param {string} [options.connection_token] Connection token, sent unchanged
	 * @param {number} [options.page] Integer page number, at least 1
	 * @param {number} [options.per_page] Integer page size, from 1 to 100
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
			for (const name of ["page", "per_page"]) {
				if (options[name] === undefined) continue
				if (!Number.isSafeInteger(options[name]) || options[name] < 1
					|| (name === "per_page" && options[name] > 100)) {
					return this.r._makeError(new Route4MeValidationError(
						"page must be a positive integer and per_page must be an integer from 1 to 100", options), callback)
				}
				qs[name] = options[name]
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
