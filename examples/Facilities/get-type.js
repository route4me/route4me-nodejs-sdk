"use strict"

module.exports = function getFacilityType(client, typeId, callback) {
	return client.Facilities.getType(typeId, callback)
}
