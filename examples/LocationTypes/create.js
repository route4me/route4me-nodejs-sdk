"use strict"

module.exports = function createLocationType(client, data, callback) {
	return client.LocationTypes.create(data, callback)
}
