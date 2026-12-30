"use strict"

// logo_picture is a Base64 image string in the JSON body.
module.exports = function uploadDriverReviewSettings(client, settings, callback) {
	return client.DriverReviews.uploadSettings(settings, callback)
}
