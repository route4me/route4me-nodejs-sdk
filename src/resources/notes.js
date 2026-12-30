"use strict"

const errors = require("../errors")

const utils           = require("./../utils")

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
	 * Add Route Notes
	 *
	 * * ADD Notes to a route.
	 * * ADD Notes to a route using file uploading.
	 *
	 * @see {@link https://route4me.io/docs/#add-route-notes}
	 * @see {@link https://route4me.io/docs/#add-a-note-file}
	 * @since 0.1.9
	 *
	 * @todo TODO: parse response (it is the Note wrapped into an additional object)
	 *
	 * @param {Object}   data           - Note Data
	 * @param {string}   data.routeId   - Route ID
	 * @param {number}   data.addressId - Address ID
	 * @param {number}   data.deviceLatitude  - Device latitude
	 * @param {number}   data.deviceLongitude - Device longitude
	 * @param {string}   data.deviceType      - Device type
	 * @param {string}   data.note      - NOTE text
	 * @param {string|Buffer|Blob|ReadableStream} [data.file] - File path, buffer, browser file,
	 * or readable stream to attach. May be combined with `data.note`.
	 * @param {string}   [data.fileName] - Attachment filename. Unnamed buffers and blobs
	 * require a fileName with a supported extension. Paths and named files retain their names.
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

		const options = {
			method: "POST",
			path: "/actions/addRouteNotes.php",
			qs,
			form: data.note ? { "strNoteContents": data.note } : null,
			validationContext: "Notes.NoteCreateResponse",
		}

		if (data.file) {
			const hasFileName = "string" === typeof data.file || data.file.name || data.file.path
			if (!hasFileName && ("string" !== typeof data.fileName || !data.fileName.trim())) {
				return this.r._makeError(new errors.Route4MeError("Supply fileName with a supported extension for unnamed attachments"), callback)
			}
			options.attachments = [{
				name: "strFilename",
				file: data.file,
				filename: data.fileName || undefined,
			}]
		}

		return this.r._makeRequest(options, callback)
	}
}

module.exports = Notes
