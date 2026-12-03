"use strict"

// Pass a configured Route4Me client. Importing this file sends no request.
function listAvoidanceZones(client, callback) {
	return client.AvoidanceZones.list(callback)
}

module.exports = listAvoidanceZones
