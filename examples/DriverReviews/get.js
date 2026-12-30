"use strict"

module.exports = function getDriverReview(client, ratingId, callback) {
	return client.DriverReviews.get(ratingId, callback)
}
