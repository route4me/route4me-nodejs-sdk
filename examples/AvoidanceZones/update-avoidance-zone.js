"use strict"

// Replaces the specified zone's name, color and shape with this 5 km circle.
// Change the sample values and pass an avoidance-zone territory_id before calling.
function updateAvoidanceZone(client, territoryId, callback) {
	const zone = {
		territory_name: "Circle avoidance zone",
		territory_color: "ff0000",
		territory: {
			type: "circle",
			data: ["37.569752822786455,-77.47833251953125", "5000"],
		},
	}
	return client.AvoidanceZones.update(territoryId, zone, callback)
}

module.exports = updateAvoidanceZone
