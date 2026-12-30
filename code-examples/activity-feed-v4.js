"use strict"

// Create a client with your own API key before invoking these examples:
// const { Route4Me } = require("route4me-nodejs-sdk")
// const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
// Importing this file does not make API calls.

exports.getFeed = function getFeed(client) {
	return client.ActivityFeed.getFeed({ limit: 40, offset: 0 })
}

exports.getRouteFeed = function getRouteFeed(client, routeId) {
	return client.ActivityFeed.getFeed({
		route_id: routeId,
		activity_type: "insert-destination",
		limit: 40,
	})
}

exports.getFeedByType = function getFeedByType(client, activityType) {
	return client.ActivityFeed.getFeed({ activity_type: activityType, limit: 40 })
}
