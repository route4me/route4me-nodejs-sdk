"use strict"

// Importing these functions makes no requests. Pass a configured Route4Me client
// and IDs from your account. Every function supports callbacks or promises.

function create(client, routeId, text, callback) {
	return client.NotesV5.create({ route_id: routeId, strNoteContents: text }, callback)
}

function get(client, noteId, callback) {
	return client.NotesV5.get(noteId, callback)
}

function update(client, noteId, text, callback) {
	function changes(result) {
		const note = result.data || result
		const body = { strNoteContents: text }
		if (note.activity_type) body.strUpdateType = note.activity_type
		if (note.device_type) body.device_type = note.device_type
		return body
	}
	if (typeof callback === "function") {
		return client.NotesV5.get(noteId, (err, result) => {
			if (err) return callback(err)
			if (!result) return callback(new Error("Unable to read current note"))
			return client.NotesV5.update(noteId, changes(result), callback)
		})
	}
	return client.NotesV5.get(noteId).then(result => client.NotesV5.update(noteId, changes(result)))
}

function remove(client, noteId, callback) {
	return client.NotesV5.remove(noteId, callback)
}

function listByRoute(client, routeId, callback) {
	return client.NotesV5.listByRoute(routeId, { page: 1, per_page: 20 }, callback)
}

function listByDestination(client, destinationId, callback) {
	return client.NotesV5.listByDestination(destinationId, { page: 1, per_page: 20 }, callback)
}

function bulkCreate(client, notes, callback) {
	return client.NotesV5.bulkCreate({ notes }, callback)
}

module.exports = { create, get, update, remove, listByRoute, listByDestination, bulkCreate }
