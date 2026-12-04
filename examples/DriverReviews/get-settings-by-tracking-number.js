"use strict"

// Use an existing configured client. This public lookup sends no account key.
module.exports = function getSettingsByTrackingNumber(client, trackingNumber, callback) {
	return client.DriverReviews.getSettingsByTrackingNumber(trackingNumber, callback)
}
