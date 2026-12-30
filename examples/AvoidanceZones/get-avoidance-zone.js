"use strict"

// Pass the territory_id of an avoidance zone in your account.
function getAvoidanceZone(client, territoryId, callback) {
	return client.AvoidanceZones.get(territoryId, callback)
}

module.exports = getAvoidanceZone
