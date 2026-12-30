"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/search-route-owner-changed.js ROUTE_ID
// Read owner-change events for the selected existing route.
async function searchRouteOwnerChanged(client, [routeId, ...extra] = []) {
	if (extra.length) throw new RangeError("Supply exactly one existing route ID.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply an existing route ID.")
	return client.ActivityFeed.getactivities_example({ activity_type: "route-owner-changed", route_id: routeId.trim() })
}

if (require.main === module) run(searchRouteOwnerChanged)
module.exports = searchRouteOwnerChanged
