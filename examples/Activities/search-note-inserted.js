"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/search-note-inserted.js ROUTE_ID
// Read note-insert events for the selected existing route.
async function searchNoteInserted(client, [routeId, ...extra] = []) {
	if (extra.length) throw new RangeError("Supply exactly one existing route ID.")
	if (typeof routeId !== "string" || !routeId.trim()) throw new RangeError("Supply an existing route ID.")
	return client.ActivityFeed.getactivities_example({ activity_type: "note-insert", route_id: routeId.trim() })
}

if (require.main === module) run(searchNoteInserted)
module.exports = searchNoteInserted
