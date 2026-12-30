"use strict"

// Importing this example does not send a request. Supply a configured client.
module.exports = function lookupForNewDestination(client, data, callback) {
	return client.Routes.lookupForNewDestination(data, callback)
}
