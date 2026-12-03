"use strict"

module.exports = function getFacility(client, facilityId, callback) {
	return client.Facilities.get(facilityId, callback)
}
