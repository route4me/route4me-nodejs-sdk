"use strict"

const utils           = require("./../utils")
const { Route4MeError } = require("../errors")

/**
 * Notes facility
 *
 * @category Notes
 */
class Notes {
	/**
	 * Constructor
	 *
	 * @see {@link https://route4me.io/docs/#tracking}
	 * @since 0.1.9
	 * @private
	 *
	 * @param  {RequestManager} requestManager - Request Manager
	 * @return {Notes}                         - Notes facility
	 */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Create a custom note type using the V4 API's JSON fields.
	 *
	 * @param {Object} data Custom note type fields.
	 * @param {String} data.type Type name.
	 * @param {String[]} [data.values] At least one choice is required only for select fields.
	 * @param {Number} [data.note_custom_field_type=1] 1 select, 2 text, 3 number, 4 integer.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	createCustomTypeV4(data, callback) {
		if (!data || "string" !== typeof data.type || "" === data.type.trim()
			|| (undefined !== data.values && !Array.isArray(data.values))) {
			throw new Route4MeError("Supply a type name and an array if values are provided")
		}
		if (![2, 3, 4].includes(data.note_custom_field_type) && (!data.values || !data.values.length)) {
			throw new Route4MeError("Select fields require at least one value")
		}
		return this.r._makeRequest({ method: "POST", path: "/api.v4/note_custom_types.php",
			body: data, validationContext: null }, callback)
	}

	/**
	 * List V4 custom note types, preserving either the array or data envelope returned by the API.
	 *
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listCustomTypesV4(callback) {
		return this.r._makeRequest({ method: "GET", path: "/api.v4/note_custom_types.php",
			validationContext: null }, callback)
	}

	/**
	 * Remove one V4 custom note type and preserve its result/affected response.
	 *
	 * @param {Number} id Positive custom note type ID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	removeCustomTypeV4(id, callback) {
		if (!Number.isSafeInteger(id) || id < 1) {
			throw new Route4MeError("A positive custom note type ID is required")
		}
		return this.r._makeRequest({ method: "DELETE", path: "/api.v4/note_custom_types.php",
			body: { id }, validationContext: null }, callback)
	}

	/**
	 * Add Route Notes
	 *
	 * * ADD Notes to a route.
	 * * ADD Notes to a route using file uploading.
	 *
	 * @see {@link https://route4me.io/docs/#add-route-notes}
	 * @see {@link https://route4me.io/docs/#add-a-note-file}
	 * @since 0.1.9
	 *
	 * @todo TODO: improve documentation about file attaching
	 * @todo TODO: parse response (it is the Note wrapped into an additional object)
	 *
	 * @param {Object}   data           - Note Data
	 * @param {string}   data.routeId   - Route ID
	 * @param {number}   data.addressId - Address ID
	 * @param {number}   data.deviceLatitude  - Device latitude
	 * @param {number}   data.deviceLongitude - Device longitude
	 * @param {string}   data.deviceType      - Device type
	 * @param {string}   data.note      - NOTE text
	 * @param {blob}     data.file      - FILE to use as a note
	 * @param {string}   data.type      - FILE/NOTE type. One of `DRIVER_IMG`,
	 * `VEHICLE_IMG`, `ADDRESS_IMG`, `CSV_FILE`, `XLS_FILE`, `ANY_FILE`
	 * @param {module:route4me-node~RequestCallback<jsonschema:Notes.NoteCreateResponse>} [callback]
	 */
	create(data, callback) {
		const qs = utils.mapObject(data, {
			"routeId": "route_id",
			"addressId": "address_id",
			"deviceLatitude": "dev_lat",
			"deviceLongitude": "dev_lng",
			"deviceType": "device_type",
		})

		qs["strUpdateType"] = data.type || "dropoff"

		if (data.note) {
			return this.r._makeRequest({
				method: "POST",
				path: "/actions/addRouteNotes.php",
				qs,
				form: { "strNoteContents": data.note },
				validationContext: "Notes.NoteCreateResponse",
			}, callback)
		}

		return this.r._makeRequest({
			method: "POST",
			path: "/actions/addRouteNotes.php",
			qs,
			body: data.file,
			validationContext: "Notes.NoteCreateResponse",
		}, callback)
	}
}

module.exports = Notes
