"use strict"

// Explicit invocation deletes only the identified location type.
module.exports = function removeLocationType(client, locationTypeId, callback) {
	return client.LocationTypes.remove(locationTypeId, callback)
}
