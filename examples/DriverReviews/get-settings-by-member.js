"use strict"

module.exports = function getDriverReviewSettings(client, callback) {
	return client.DriverReviews.getSettingsByMember(callback)
}
