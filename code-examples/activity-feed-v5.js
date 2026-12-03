"use strict"

// Create a client with your own API key before invoking this example:
// const { Route4Me } = require("route4me-nodejs-sdk")
// const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
// Importing this file does not make API calls.

module.exports = function getAccountActivities(client) {
	// The response contains results and a total count. Increase offset to page.
	return client.ActivityFeed.getFeedV5({ offset: 0, limit: 40 })
}
