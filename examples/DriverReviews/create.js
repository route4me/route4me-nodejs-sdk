"use strict"

// Creates a review for the supplied tracking number when explicitly invoked.
module.exports = function createDriverReview(client, review, callback) {
	return client.DriverReviews.create(review, callback)
}
