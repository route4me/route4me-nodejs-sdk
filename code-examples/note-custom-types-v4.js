"use strict"

// These examples make no requests when imported. Pass a configured client and
// explicitly select the type name, values or ID to create, read or remove.

function create(client, type, values, callback) {
	return client.Notes.createCustomTypeV4({ type, values }, callback)
}

function list(client, callback) {
	return client.Notes.listCustomTypesV4(callback)
}

function remove(client, id, callback) {
	return client.Notes.removeCustomTypeV4(id, callback)
}

module.exports = { create, list, remove }
