"use strict"

// Pass a configured client and optional filters. Importing sends no request.
module.exports = function listFacilities(client, options, callback) {
	return client.Facilities.list(options, callback)
}
