"use strict"

// Explicit invocation updates the supplied type with the given JSON body.
module.exports = function updateLocationType(client, locationTypeId, data, callback) {
	return client.LocationTypes.update(locationTypeId, data, callback)
}
