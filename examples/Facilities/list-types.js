"use strict"

module.exports = function listFacilityTypes(client, callback) {
	return client.Facilities.listTypes(callback)
}
