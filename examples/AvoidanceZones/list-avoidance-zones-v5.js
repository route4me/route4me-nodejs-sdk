"use strict"

// Pass a configured client and optional filters. Importing this file sends no request.
function listAvoidanceZonesV5(client, options, callback) {
	return client.AvoidanceZonesV5.list(options, callback)
}

module.exports = listAvoidanceZonesV5
