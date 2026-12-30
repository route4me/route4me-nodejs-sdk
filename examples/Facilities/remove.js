"use strict"

// Explicit invocation deletes the facility identified by facilityId.
module.exports = function removeFacility(client, facilityId, callback) {
	return client.Facilities.remove(facilityId, callback)
}
