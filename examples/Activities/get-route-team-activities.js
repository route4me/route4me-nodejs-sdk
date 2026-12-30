"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/get-route-team-activities.js ROUTE_ID
// Read team activities for the selected existing route.
async function getRouteTeamActivities(client, [routeId, ...extra]) {
	if (extra.length) throw new RangeError("Supply exactly one existing route ID.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply an existing route ID.")
	return client.ActivityFeed.getactivities_example({ route_id: routeId.trim(), team: "true", limit: 10, offset: 0 })
}

if (require.main === module) run(getRouteTeamActivities)
module.exports = getRouteTeamActivities
