"use strict"

// Create a client with your own API key before invoking this example:
// const { Route4Me } = require("route4me-nodejs-sdk")
// const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
// Importing this file does not make API calls.

module.exports = function getAccountActivities(client, previousPage) {
	// total counts this page only. Stop when next_page_cursor is absent.
	const options = { limit: 40 }
	if (previousPage) {
		if (!previousPage.next_page_cursor) return Promise.resolve(null)
		options.start_cursor = previousPage.next_page_cursor
	}
	return client.ActivityFeed.getFeedV5(options)
}
