"use strict"

const errors = require("../errors")

const path = "/api.v4/configuration-settings.php"

function validateResponse(data, ctx, res) {
	if (!data || "string" !== typeof data.result) {
		return new errors.Route4MeValidationError("Invalid configuration response", data)
	}
	if ("OK" !== data.result) {
		return new errors.Route4MeApiError(data.result, res)
	}
	return data
}

/**
 * Member configuration key-value settings.
 *
 * Responses retain the API's `result`, `affected`, and, for reads, `data` fields.
 *
 * @category ConfigurationSettings
 */
class ConfigurationSettings {
	/**
	 * Constructor
	 *
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 * @return {ConfigurationSettings} Configuration settings facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Read the current member's V5 configuration settings.
	 * @param {Object} [options] - Optional mcs and config_key string filters
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listMemberSettings(options, callback) {
		const callbackOnly = typeof options === "function"
		const cb = callbackOnly ? options : callback
		const filters = callbackOnly || options == null ? {} : options
		if (typeof filters !== "object" || Array.isArray(filters)) {
			return this.r._makeError(new TypeError("Expected an object of member settings filters."), cb)
		}
		const qs = {}
		for (const key of Object.keys(filters)) {
			if (key !== "mcs" && key !== "config_key") {
				return this.r._makeError(new TypeError("Use mcs or config_key to filter member settings."), cb)
			}
			if (filters[key] != null) {
				if (typeof filters[key] !== "string") {
					return this.r._makeError(new TypeError("Member settings filters must be strings."), cb)
				}
				qs[key] = filters[key]
			}
		}
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/member-configuration-settings",
			qs, bearerAuth: true, validationContext: null,
		}, cb)
	}

	/**
	 * Create a member configuration key-value pair.
	 *
	 * @param {string} key - Configuration key
	 * @param {string} value - Configuration value
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(key, value, callback) {
		return this.r._makeRequest({
			method: "POST",
			path,
			body: { config_key: key, config_value: value },
			validationContext: validateResponse,
		}, callback)
	}

	/**
	 * Retrieve a specific member configuration key.
	 *
	 * @param {string} key - Configuration key
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(key, callback) {
		return this.r._makeRequest({
			method: "GET",
			path,
			qs: { config_key: key },
			validationContext: validateResponse,
		}, callback)
	}

	/**
	 * Retrieve all member configuration settings.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	list(callback) {
		return this.r._makeRequest({
			method: "GET",
			path,
			validationContext: validateResponse,
		}, callback)
	}

	/**
	 * Update an existing member configuration value.
	 *
	 * @param {string} key - Configuration key
	 * @param {string} value - Configuration value
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(key, value, callback) {
		return this.r._makeRequest({
			method: "PUT",
			path,
			body: { config_key: key, config_value: value },
			validationContext: validateResponse,
		}, callback)
	}

	/**
	 * Delete a member configuration key.
	 *
	 * @param {string} key - Configuration key
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	remove(key, callback) {
		return this.r._makeRequest({
			method: "DELETE",
			path,
			body: { config_key: key },
			validationContext: validateResponse,
		}, callback)
	}
}

module.exports = ConfigurationSettings
