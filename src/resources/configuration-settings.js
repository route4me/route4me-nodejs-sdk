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
