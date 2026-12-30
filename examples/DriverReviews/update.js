"use strict"

module.exports = function updateDriverReview(client, ratingId, review, callback) {
	return client.DriverReviews.update(ratingId, review, callback)
}
