"use strict"

module.exports = function patchDriverReview(client, ratingId, changes, callback) {
	return client.DriverReviews.patch(ratingId, changes, callback)
}
