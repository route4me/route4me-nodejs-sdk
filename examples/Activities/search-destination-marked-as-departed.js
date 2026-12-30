"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/search-destination-marked-as-departed.js ROUTE_ID
// Read destination-departure events for the selected existing route.
async function searchDestinationMarkedAsDeparted(client, [routeId, ...extra] = []) {
	if (extra.length) throw new RangeError("Supply exactly one existing route ID.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply an existing route ID.")
	return client.ActivityFeed.getactivities_example({ activity_type: "mark-destination-departed", route_id: routeId.trim() })
}

if (require.main === module) run(searchDestinationMarkedAsDeparted)
module.exports = searchDestinationMarkedAsDeparted
