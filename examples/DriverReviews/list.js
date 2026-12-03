"use strict"

// Importing this example sends no request. Pass a configured client and optional filters.
module.exports = function listDriverReviews(client, options, callback) {
	return client.DriverReviews.list(options, callback)
}
