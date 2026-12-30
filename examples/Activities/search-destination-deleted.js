"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/search-destination-deleted.js ROUTE_ID
// Read destination-deletion events for the selected existing route.
async function searchDestinationDeleted(client, [routeId, ...extra] = []) {
	if (extra.length) throw new RangeError("Supply exactly one existing route ID.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply an existing route ID.")
	return client.ActivityFeed.getactivities_example({ activity_type: "delete-destination", route_id: routeId.trim() })
}

if (require.main === module) run(searchDestinationDeleted)
module.exports = searchDestinationDeleted
