"use strict"

const run = require("../run-example")

// Creates a user_message on an existing route and returns the full V4 response.
// Usage: node examples/Activities/log-custom-activity.js ROUTE_ID "MESSAGE"
async function logCustomActivity(client, [routeId, message, ...extra]) {
	if (typeof routeId !== "string" || !routeId.trim()
		|| typeof message !== "string" || !message.trim() || extra.length) {
		throw new RangeError("Supply a route ID and one message. Quote a message containing spaces.")
	}
	return client.ActivityFeed.logcustomactivity({
		activity_type: "user_message",
		activity_message: message,
		route_id: routeId.trim(),
	})
}

if (require.main === module) run(logCustomActivity, { failureMessage: "The custom activity request failed." })
module.exports = logCustomActivity
