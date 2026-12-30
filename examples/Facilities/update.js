"use strict"

// PUT updates the selected facility with the supplied complete JSON body.
module.exports = function updateFacility(client, facilityId, data, callback) {
	return client.Facilities.update(facilityId, data, callback)
}
