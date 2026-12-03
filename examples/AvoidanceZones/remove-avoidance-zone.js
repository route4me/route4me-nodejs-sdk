"use strict"

// Deletes only the avoidance zone identified by the supplied territory_id.
// Importing this file does not delete anything or send a request.
function removeAvoidanceZone(client, territoryId, callback) {
	return client.AvoidanceZones.remove(territoryId, callback)
}

module.exports = removeAvoidanceZone
