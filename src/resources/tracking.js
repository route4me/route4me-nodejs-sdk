"use strict"

const debug           = require("debug")("route4me")

const utils           = require("./../utils")
const errors          = require("./../errors")

const historyPeriods = ["today", "yesterday", "thismonth", "7days", "14days", "30days", "60days", "90days", "all_time", "custom"]

function validateHistoryFile(data) {
	const message = "Invalid API Key"
	if (data && data.byteLength >= message.length && data.byteLength <= message.length + 2) {
		const bytes = ArrayBuffer.isView(data) ? data : new Uint8Array(data)
		if (String.fromCharCode(...bytes).trim() === message) {
			return new errors.Route4MeApiError(message)
		}
	}
	if (("undefined" !== typeof Buffer && Buffer.isBuffer(data))
		|| Object.prototype.toString.call(data) === "[object ArrayBuffer]") {
		return data
	}
	return new errors.Route4MeError("The export transport did not return binary data")
}

function _createRouteTrackingValidate(data, ctx, res) {
	if (!data || "boolean" !== typeof data.status) {
		return new errors.Route4MeValidationError("Invalid response", data)
	}

	if (true === data.status) {
		return true
	}

	// TODO: parse real error
	return new errors.Route4MeApiError("Failed", res)
}

/**
 * Tracking facility
 *
 * @category Tracking
 */
class Tracking {
	/**
	 * Constructor
	 *
	 * @see {@link https://route4me.io/docs/#tracking}
	 * @since 0.1.8
	 * @private
	 *
	 * @param  {RequestManager} requestManager - Request Manager
	 * @return {Tracking}                      - Tracking facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Get Asset Tracking Data
	 *
	 * @see {@link https://route4me.io/docs/#get-asset-tracking-data}
	 * @since 0.1.8
	 *
	 * @param {string}  tracking       - Tracking number
	 * @param {module:route4me-node~RequestCallback<jsonschema:Tracking.AssetTracking>} [callback]
	 */
	getAssetTracking(tracking, callback) {
		return this.r._makeRequest({
			method: "GET",
			path: "/api.v4/status.php",
			qs: {
				"tracking": tracking,
			},
			validationContext: "Tracking.AssetTracking",
		}, callback)
	}

	/**
	 * Get a device’s location history from a time range.
	 *
	 * **Be carefull:** custom dates are considered as in local timezone!
	 * Custom ranges require both dates; missing dates report an error through the callback or promise.
	 *
	 * @see {@link https://route4me.io/docs/#get-route-tracking-data}
	 * @since 0.1.8
	 *
	 * @param {string}  routeId           - Route ID
	 * @param {string|Object}  period     - Time period. Object with `from` and `trim` dates,
	 * or one of predefined strings:
	 * * `today`
	 * * `yesterday`
	 * * `thismonth`
	 * * `7days`
	 * * `14days`
	 * * `30days`
	 * * `60days`
	 * * `90days`
	 * * `all_time`
	 * @param {string} [period.span="custom"] - One of predefined strings (this is an another
	 * one way to determine it)
	 * @param {Date}   period.from   - Custom start date
	 * @param {Date}   period.trim   - Custom end date
	 * @param {module:route4me-node~RequestCallback<jsonschema:Tracking.TrackingHistory>} [callback]
	 */
	getRouteTrackingHistory(routeId, period, callback) {
		const qs = {
			"route_id": routeId,
		}

		if (utils.isObject(period)) {
			const span = period.span || "custom"

			if ("custom" === span) {
				const from = period.from || period.start || period.begin
				const trim = period.trim || period.finish || period.end
				if (undefined === from || null === from || undefined === trim || null === trim) {
					const err = new Error("Custom tracking periods require from and trim dates")
					return this.r._makeError(err, callback)
				}
				qs["start_date"]  = Math.floor(from.valueOf() / 1000)
				qs["end_date"]    = Math.floor(trim.valueOf() / 1000)
			}
			qs["time_period"] = span
		} else {
			qs["time_period"] = period.toString()
		}

		return this.r._makeRequest({
			method: "GET",
			path: "/get_device_location.php",
			// path: "/api/track/get_device_location.php",
			qs,
			validationContext: "Tracking.TrackingHistory",
		}, callback)
	}

	/**
	 * Read a route's device history in the requested file format.
	 * Returns a Buffer in Node.js or an ArrayBuffer in browsers, including for JSON.
	 * @param {string} routeId - 32 hexadecimal characters.
	 * @param {Object} options - Tracking history selectors.
	 * @param {string} options.format - json, xml or csv.
	 * @param {string} options.time_period - Named period or custom.
	 * @param {number} [options.start_date] - Start of a custom period in Unix seconds.
	 * @param {number} [options.end_date] - End of a custom period in Unix seconds.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	getFormattedRouteTrackingHistory(routeId, options, callback) {
		const cb = typeof options === "function" ? options : callback
		if (typeof routeId !== "string" || !/^[0-9a-f]{32}$/i.test(routeId) || !options
			|| !["json", "xml", "csv"].includes(options.format)
			|| !historyPeriods.includes(options.time_period)) {
			return this.r._makeError(new errors.Route4MeValidationError("Supply a route ID, format and time period"), cb)
		}
		const qs = { route_id: routeId, format: options.format, time_period: options.time_period }
		if (options.time_period === "custom") {
			if (!Number.isSafeInteger(options.start_date) || !Number.isSafeInteger(options.end_date)
				|| options.start_date > options.end_date) {
				return this.r._makeError(new errors.Route4MeValidationError("Supply ordered custom bounds in Unix seconds"), cb)
			}
			qs.start_date = options.start_date
			qs.end_date = options.end_date
		} else if (options.start_date !== undefined || options.end_date !== undefined) {
			return this.r._makeError(new errors.Route4MeValidationError("Date bounds require a custom time period"), cb)
		}
		return this.r._makeRequest({
			method: "GET",
			path: "/api/track/get_device_location.php",
			qs,
			binaryResponse: true,
			validationContext: validateHistoryFile,
		}, cb)
	}

	/**
	 * Export tracking history through API V5 using query filters.
	 * Supply member_id or route_id. Custom periods require both start_date and end_date.
	 * Returns exact file bytes as a Buffer in Node.js or an ArrayBuffer in browsers,
	 * including when format is json. JSON response validators do not process files.
	 *
	 * @param {Object} [options] Export filters in the API's spelling.
	 * @param {Number} [options.member_id] Member whose history to export.
	 * @param {String[]} [options.columns] Ordered column names for CSV exports only.
	 * @param {String} [options.route_id] Route whose history to export.
	 * @param {String} [options.format] File format: csv, json or xml.
	 * @param {String} [options.time_period] Time period, such as today or custom.
	 * @param {Number} [options.start_date] Start of a custom period, in Unix seconds.
	 * @param {Number} [options.end_date] End of a custom period, in Unix seconds.
	 * @param {Boolean} [options.last_position] Export only the last device position.
	 * @param {Boolean} [options.show_cd] Include custom data.
	 * @param {Boolean} [options.show_mmd] Value of the API's show_mmd flag.
	 * @param {Boolean} [options.download] Request a downloadable file.
	 * @param {String} [options.tz] Time zone.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	exportHistory(options, callback) {
		const cb = "function" === typeof options ? options : callback
		const input = "function" === typeof options ? {} : options || {}
		return this.r._makeRequest5({
			method: "GET",
			path: "/api/v5.0/tracking-history/export",
			indices: true,
			qs: Object.assign({}, input),
			bearerAuth: true,
			binaryResponse: true,
			validationContext: validateHistoryFile,
		}, cb)
	}

	/**
	 * Get All User Locations.
	 *
	 * @see {@link https://route4me.io/docs/#get-all-user-locations}
	 * @since 1.0.6
	 *
	 * @param {module:route4me-node~RequestCallback<jsonschema:Tracking.Response>} [callback]
	 */
	getAllUserLocations(callback) {
		return this.r._makeRequest({
			method: "GET",
			path: "/api/track/view_user_locations.php",
			validationContext: "Tracking.AssetTracking"
		}, callback)
	}

	/**
	 * Search User Locations.
	 *
	 * @see {@link https://route4me.io/docs/#search-user-locations}
	 * @since 1.0.6
	 *
	 * @param {string}   query - search the locations by query text (email, name, memebr ID, etc)
	 * @param {module:route4me-node~RequestCallback<jsonschema:Tracking.Response>} [callback]
	 */
	searchUserLocations(query, callback) {
		return this.r._makeRequest({
			method: "GET",
			path: "/api/track/view_user_locations.php",
			qs: { query },
			validationContext: "Tracking.AssetTracking"
		}, callback)
	}

	/**
	 * Insert Route Tracking Data
	 *
	 * Set GPS position of a device.
	 *
	 * @see {@link https://route4me.io/docs/#insert-route-tracking-data}
	 * @since 0.1.8
	 *
	 * @param {int}   trackingData - Route Tracking Data
	 * @param {number}   trackingData.memberId - Member ID
	 * @param {string}   trackingData.routeId - Route ID
	 * @param {number}   trackingData.course - Movement course
	 * @param {number}   trackingData.speed - Movement speed
	 * @param {number}   trackingData.latitude - Latitude
	 * @param {number}   trackingData.longitude - Longitude
	 * @param {string}   trackingData.deviceType - Device type
	 * @param {string}   trackingData.deviceGuid - Device GUID
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	createRouteTracking(trackingData, callback) {
		const qs = { "frm": "JSON" }
		qs["member_id"] = trackingData.memberId || trackingData.member_id
		qs["route_id"] = trackingData.routeId || trackingData.route_id
		qs["course"] = trackingData.course
		qs["speed"] = trackingData.speed
		qs["lat"] = trackingData.latitude || trackingData.lat
		qs["lng"] = trackingData.longitude || trackingData.lng
		qs["device_type"] = trackingData.deviceType || trackingData.device_type
		qs["device_guid"] = trackingData.deviceGuid || trackingData.device_guid

		debug(`createRouteTracking: parsed trackingData: ${qs}`)

		return this.r._makeRequest({
			method: "POST",
			path: "/track/set.php",
			qs,
			validationContext: _createRouteTrackingValidate,
		}, callback)
	}
}

module.exports = Tracking
