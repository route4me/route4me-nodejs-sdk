"use strict"

const { Route4MeError } = require("../errors")

function vehiclesPath(connectionToken) {
	if ("string" !== typeof connectionToken || "" === connectionToken.trim()
		|| "." === connectionToken || ".." === connectionToken) {
		throw new Route4MeError("Telematics connection token is required")
	}
	return `/connections/${encodeURIComponent(connectionToken)}/vehicles`
}

function vehicleInfoPath(vehicleId) {
	if ("string" !== typeof vehicleId || "" === vehicleId.trim()
		|| "." === vehicleId || ".." === vehicleId) {
		throw new Route4MeError("Telematics vehicle ID is required")
	}
	return `/info/vehicle/${encodeURIComponent(vehicleId)}`
}

/**
 * Connections and errors on production-api-telematics.route4me.com.
 * Each request requires a telematics API token, separate from the SDK API key.
 * Methods preserve the complete platform response and do not follow redirects.
 *
 * @category TelematicsPlatform
 */
class TelematicsPlatform {
	/** @private */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List the accounts connected to the telematics platform.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listConnections(apiToken, callback) {
		return this.r._makeTelematicsRequest({ path: "/connections", apiToken }, callback)
	}

	/**
	 * Get vehicles for one telematics connection.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {String} connectionToken Connection token.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getConnectionVehicles(apiToken, connectionToken, callback) {
		return this.r._makeTelematicsRequest({ path: vehiclesPath(connectionToken), apiToken }, callback)
	}

	/**
	 * Get vehicle locations for one telematics connection.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {String} connectionToken Connection token.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getVehicleLocations(apiToken, connectionToken, callback) {
		return this.r._makeTelematicsRequest({ path: vehiclesPath(connectionToken) + "/locations", apiToken }, callback)
	}

	/**
	 * Request a vehicle resynchronization for one connection. This operation changes
	 * platform state even though the documented HTTP method is GET.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {String} connectionToken Connection token.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	resyncVehicles(apiToken, connectionToken, callback) {
		return this.r._makeTelematicsRequest({ path: vehiclesPath(connectionToken) + "/resync", apiToken }, callback)
	}

	/**
	 * List telematics connection errors with optional pagination.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {Object} [options] Pagination options.
	 * @param {Number} [options.page] Page number.
	 * @param {Number} [options.limit] Page size.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listErrors(apiToken, options, callback) {
		const cb = "function" === typeof options ? options : callback
		const pagination = "function" === typeof options ? {} : options || {}
		const qs = {}
		if (undefined !== pagination.page) qs.page = pagination.page
		if (undefined !== pagination.limit) qs.limit = pagination.limit
		return this.r._makeTelematicsRequest({ path: "/errors", apiToken, qs }, cb)
	}

	/**
	 * Get information for all vehicles available to the telematics token.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listVehicles(apiToken, callback) {
		return this.r._makeTelematicsRequest({ path: "/info/vehicles", apiToken }, callback)
	}

	/**
	 * Get information for one telematics vehicle.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {String} vehicleId Telematics vehicle ID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getVehicle(apiToken, vehicleId, callback) {
		return this.r._makeTelematicsRequest({ path: vehicleInfoPath(vehicleId), apiToken }, callback)
	}

	/**
	 * Get the tracking information for one telematics vehicle.
	 *
	 * @param {String} apiToken Telematics API token.
	 * @param {String} vehicleId Telematics vehicle ID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getVehicleTracking(apiToken, vehicleId, callback) {
		return this.r._makeTelematicsRequest({ path: vehicleInfoPath(vehicleId) + "/track", apiToken }, callback)
	}
}

module.exports = TelematicsPlatform
