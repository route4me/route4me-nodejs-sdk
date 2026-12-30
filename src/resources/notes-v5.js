"use strict"

const { Route4MeError } = require("../errors")
const notesPath = "/api/v5.0/notes"

function idSegment(id) {
	if (("string" !== typeof id && "number" !== typeof id) || "" === String(id).trim()
		|| "." === id || ".." === id || ("number" === typeof id && !Number.isFinite(id))) {
		throw new Route4MeError("A note, route or destination ID is required")
	}
	return encodeURIComponent(id)
}

function requireBody(data) {
	if (!data || "object" !== typeof data || Array.isArray(data)) {
		throw new Route4MeError("Note data is required")
	}
}

function requireNewNote(data) {
	requireBody(data)
	if ("string" !== typeof data.route_id || "" === data.route_id.trim()
		|| "string" !== typeof data.strNoteContents || "" === data.strNoteContents.trim()) {
		throw new Route4MeError("A note requires route_id and strNoteContents")
	}
}

function pagination(options, callback) {
	const cb = "function" === typeof options ? options : callback
	const input = "function" === typeof options ? {} : options || {}
	const qs = {}
	;["page", "per_page"].forEach((key) => {
		if (undefined !== input[key] && null !== input[key]) {
			if (!Number.isInteger(input[key]) || input[key] < 1) {
				throw new Route4MeError("Note pagination must use positive integers")
			}
			qs[key] = input[key]
		}
	})
	return { cb, qs }
}

/**
 * JSON route and destination notes in API V5, using bearer authentication.
 * Methods return the complete response, including pagination and async status.
 *
 * @category NotesV5
 */
class NotesV5 {
	/** @private */
	constructor(requestManager) {
		this.r = requestManager
	}

	/**
	 * Create a route note, optionally identifying a destination in the JSON body.
	 *
	 * @param {Object} data Note fields in the API's spelling.
	 * @param {String} data.route_id Route ID.
	 * @param {String} data.strNoteContents Note text.
	 * @param {Number} [data.address_id] Destination address ID.
	 * @param {String} [data.destination_uuid] Destination UUID.
	 * @param {Object} [data.custom_note_type] Values keyed by type ID, e.g. {"12": "value"}.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	create(data, callback) {
		requireNewNote(data)
		return this.r._makeRequest5({ method: "POST", path: notesPath, body: data,
			bearerAuth: true, validationContext: null }, callback)
	}

	/**
	 * Get one note, preserving its complete response.
	 *
	 * @param {String|Number} noteId Note ID or UUID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	get(noteId, callback) {
		return this.r._makeRequest5({ method: "GET", path: notesPath + "/" + idSegment(noteId),
			bearerAuth: true, validationContext: null }, callback)
	}

	/**
	 * Update a note using the API's POST method and JSON field names.
	 *
	 * @param {String|Number} noteId Note ID or UUID.
	 * @param {Object} data Updated note fields. Omission clears strUpdateType and device_type.
	 * @param {String} data.strNoteContents Required note text.
	 * @param {String} [data.strUpdateType] Send the existing activity_type to retain it.
	 * @param {String} [data.device_type] Send the existing device_type to retain it.
	 * @param {Object} [data.custom_note_type] Values keyed by type ID, e.g. {"12": "value"}.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	update(noteId, data, callback) {
		requireBody(data)
		if ("string" !== typeof data.strNoteContents || !data.strNoteContents.trim()) {
			throw new Route4MeError("A note update requires strNoteContents")
		}
		return this.r._makeRequest5({ method: "POST", path: notesPath + "/" + idSegment(noteId), body: data,
			bearerAuth: true, validationContext: null }, callback)
	}

	/**
	 * Delete a note and return its status and note_id response.
	 *
	 * @param {String|Number} noteId Note ID or UUID.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	remove(noteId, callback) {
		return this.r._makeRequest5({ method: "DELETE", path: notesPath + "/" + idSegment(noteId),
			bearerAuth: true, validationContext: null }, callback)
	}

	/**
	 * List notes on a route, preserving the data and pagination fields.
	 *
	 * @param {String} routeId Route ID.
	 * @param {Object} [options] Pagination using page and per_page, both positive integers.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listByRoute(routeId, options, callback) {
		const { cb, qs } = pagination(options, callback)
		return this.r._makeRequest5({ method: "GET", path: notesPath + "/route/" + idSegment(routeId), qs,
			bearerAuth: true, validationContext: null }, cb)
	}

	/**
	 * List notes on a destination, preserving the data and pagination fields.
	 *
	 * @param {String|Number} destinationId Destination ID or UUID.
	 * @param {Object} [options] Pagination using page and per_page, both positive integers.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	listByDestination(destinationId, options, callback) {
		const { cb, qs } = pagination(options, callback)
		return this.r._makeRequest5({ method: "GET", path: notesPath + "/destination/" + idSegment(destinationId), qs,
			bearerAuth: true, validationContext: null }, cb)
	}

	/**
	 * Create several notes and return the API's status and async fields.
	 *
	 * @param {Object} data Bulk note request.
	 * @param {Object[]} data.notes Notes with route_id and strNoteContents.
	 * @param {String} [data.device_type] Device type for the bulk request.
	 * @param {module:route4me-node~RequestCallback} [callback]
	 */
	bulkCreate(data, callback) {
		requireBody(data)
		if (!Array.isArray(data.notes) || 0 === data.notes.length) {
			throw new Route4MeError("Bulk note creation requires at least one note")
		}
		for (const note of data.notes) requireNewNote(note)
		return this.r._makeRequest5({ method: "POST", path: notesPath + "/bulk-create", body: data,
			bearerAuth: true, validationContext: null }, callback)
	}
}

module.exports = NotesV5
