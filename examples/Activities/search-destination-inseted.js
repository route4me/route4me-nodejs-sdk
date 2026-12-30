"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/search-destination-inseted.js ROUTE_ID
// Read destination-insertion events for the selected existing route.
async function searchDestinationInserted(client, [routeId, ...extra] = []) {
	if (extra.length) throw new RangeError("Supply exactly one existing route ID.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply an existing route ID.")
	return client.ActivityFeed.getactivities_example({ activity_type: "insert-destination", route_id: routeId.trim() })
}

if (require.main === module) run(searchDestinationInserted)
module.exports = searchDestinationInserted
