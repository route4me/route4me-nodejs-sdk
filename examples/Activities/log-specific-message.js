"use strict"

/**
 * Log a message against an existing route using a promise-enabled client.
 * Importing this example does not create a client or make API calls.
 *
 * To run directly, set ROUTE4ME_API_KEY, ROUTE4ME_ROUTE_ID and
 * ROUTE4ME_ACTIVITY_MESSAGE, then run:
 * node examples/Activities/log-specific-message.js
 *
 * @param {Route4Me} client - Promise-enabled Route4Me client
 * @param {string} routeId - Existing route ID
 * @param {string} message - Message to store in the activity feed
 * @return {Promise<boolean>} Whether the API accepted the message
 */
function logSpecificMessage(client, routeId, message) {
	return client.ActivityFeed.create({ routeId, message })
}

module.exports = logSpecificMessage

if (require.main === module) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	const routeId = process.env.ROUTE4ME_ROUTE_ID
	const message = process.env.ROUTE4ME_ACTIVITY_MESSAGE
	if (!apiKey || !routeId || !message) {
		console.error("Set ROUTE4ME_API_KEY, ROUTE4ME_ROUTE_ID and ROUTE4ME_ACTIVITY_MESSAGE to run this example.")
		process.exitCode = 1
	} else {
		const { Route4Me } = require("../..")
		const client = new Route4Me(apiKey, { promise: true })
		logSpecificMessage(client, routeId, message).then((accepted) => {
			console.log(accepted ? "Activity message stored." : "Activity message was not stored.")
		}).catch(() => {
			console.error("The activity message could not be stored.")
			process.exitCode = 1
		})
	}
}
