"use strict"

// These examples make no requests when imported. Pass a configured client and
// explicitly select the type name, values or ID to create, read or remove.

// Field type 1 (select) is the default and requires choices. For 2 (text),
// 3 (number) or 4 (integer), call createCustomTypeV4 with note_custom_field_type
// and omit values or pass an empty array.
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
