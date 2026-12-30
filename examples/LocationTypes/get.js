"use strict"

module.exports = function getLocationType(client, locationTypeId, callback) {
	return client.LocationTypes.get(locationTypeId, callback)
}
