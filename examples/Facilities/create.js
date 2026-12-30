"use strict"

// POST creates one facility from the supplied JSON body; importing sends no request.
module.exports = function createFacility(client, data, callback) {
	return client.Facilities.create(data, callback)
}
