"use strict"

// Importing these examples makes no requests. Supply a configured Route4Me
// client, a separate telematics API token and vehicle IDs from that platform.

function listVehicles(client, apiToken, callback) {
	return client.TelematicsPlatform.listVehicles(apiToken, callback)
}

function getVehicle(client, apiToken, vehicleId, callback) {
	return client.TelematicsPlatform.getVehicle(apiToken, vehicleId, callback)
}

function getVehicleTracking(client, apiToken, vehicleId, callback) {
	return client.TelematicsPlatform.getVehicleTracking(apiToken, vehicleId, callback)
}

module.exports = { listVehicles, getVehicle, getVehicleTracking }
