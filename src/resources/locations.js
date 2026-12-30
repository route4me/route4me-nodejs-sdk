"use strict"

/**
 * V5 address-book locations and map views.
 *
 * @category Locations
 */
class Locations {
	/**
	 * Constructor
	 * @private
	 * @param {RequestManager} requestManager - Request manager
	 * @return {Locations} Locations facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * List locations with their column configuration.
	 * @param {Object} [options] - JSON filters, order_by, page, per_page and selected_fields
	 * @param {module:route4me-node~RequestCallback<Object>} [callback]
	 * @return {Promise|undefined} Complete JSON response in promise mode
	 */
	listCombined(options, callback) {
		return this._post("/list/combined", options, callback)
	}

	/**
	 * List locations with their pagination metadata.
	 * @param {Object} [options] - JSON filters, order_by, page, per_page and selected_fields
	 * @param {module:route4me-node~RequestCallback<Object>} [callback]
	 * @return {Promise|undefined} Complete JSON response in promise mode
	 */
	list(options, callback) {
		return this._post("/list", options, callback)
	}

	/**
	 * Group locations into map clusters.
	 * @param {Object} [options] - Location filters, clustering.zoom and with_clusters
	 * @param {module:route4me-node~RequestCallback<Object>} [callback]
	 * @return {Promise|undefined} Complete JSON response in promise mode
	 */
	getClustering(options, callback) {
		return this._post("/clustering", options, callback)
	}

	/**
	 * Retrieve location heatmap points.
	 * @param {Object} [options] - Location filters and zoom
	 * @param {module:route4me-node~RequestCallback<Object>} [callback]
	 * @return {Promise|undefined} Complete JSON response in promise mode
	 */
	getHeatmap(options, callback) {
		return this._post("/heatmap", options, callback)
	}

	/**
	 * List territories with their location counts.
	 * @param {Object} [options] - Location filters and territories pagination, search and ordering
	 * @param {module:route4me-node~RequestCallback<Object>} [callback]
	 * @return {Promise|undefined} Complete JSON response in promise mode
	 */
	getTerritories(options, callback) {
		return this._post("/territories", options, callback)
	}

	/**
	 * Retrieve the columns available for location exports.
	 * @param {Object} [options] - Location filters, address_ids and excluded_ids
	 * @param {module:route4me-node~RequestCallback<Object[]>} [callback]
	 * @return {Promise|undefined} Complete JSON response in promise mode
	 */
	getExportColumns(options, callback) {
		return this._post("/export/columns", options, callback)
	}

	/**
	 * Start a background location export.
	 * The result contains data, HTTP status, X-Job-Id and Location header values.
	 * @param {Object} options - Location filters, columns, address_ids, filename, format and tz
	 * @param {module:route4me-node~RequestCallback<Object>} [callback]
	 * @return {Promise|undefined} Export acceptance envelope in promise mode
	 */
	export(options, callback) {
		return this._post("/export", options, callback, { status: true, jobId: true, location: true })
	}

	/**
	 * Send a location request.
	 * @private
	 * @param {string} suffix - Location endpoint suffix
	 * @param {Object|function} options - Request JSON or callback
	 * @param {function} callback - Response callback
	 * @param {Object} [returns] - Response envelope fields
	 * @return {Promise|undefined} Request result
	 */
	_post(suffix, options, callback, returns) {
		const callbackOnly = "function" === typeof options
		return this.r._makeRequest5({
			method: "POST",
			path: `/api/v5.0/address-book/locations${suffix}`,
			body: callbackOnly ? {} : options || {},
			bearerAuth: true,
			returns,
			validationContext: null,
		}, callbackOnly ? options : callback)
	}
}

module.exports = Locations
