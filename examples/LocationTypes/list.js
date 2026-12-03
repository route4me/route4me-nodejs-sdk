"use strict"

// Importing sends no request. Pass a configured client and optional filters.
module.exports = function listLocationTypes(client, options, callback) {
	return client.LocationTypes.list(options, callback)
}
