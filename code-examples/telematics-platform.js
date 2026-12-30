"use strict"

// Importing these examples makes no requests. Supply a configured Route4Me
// client and separate telematics tokens from your account. Do not use the
// client's Route4Me API key as apiToken. Callbacks or promises are supported.

function listConnections(client, apiToken, callback) {
	return client.TelematicsPlatform.listConnections(apiToken, callback)
}

function getConnectionVehicles(client, apiToken, connectionToken, callback) {
	return client.TelematicsPlatform.getConnectionVehicles(apiToken, connectionToken, callback)
}

function getVehicleLocations(client, apiToken, connectionToken, callback) {
	return client.TelematicsPlatform.getVehicleLocations(apiToken, connectionToken, callback)
}

// Invoke explicitly when you intend to request a platform resynchronization.
function resyncVehicles(client, apiToken, connectionToken, callback) {
	return client.TelematicsPlatform.resyncVehicles(apiToken, connectionToken, callback)
}

function listErrors(client, apiToken, callback) {
	return client.TelematicsPlatform.listErrors(apiToken, { page: 1, limit: 20 }, callback)
}

module.exports = { listConnections, getConnectionVehicles, getVehicleLocations, resyncVehicles, listErrors }
