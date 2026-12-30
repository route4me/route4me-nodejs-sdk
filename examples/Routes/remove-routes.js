"use strict"

const { run, requireRouteId } = require("./route-example")

async function removeRoutes(client, ids) {
	if (!ids.length) throw new RangeError("Supply one or more route IDs to delete.")
	const routeIds = ids.map(requireRouteId)
	await client.Routes.remove(routeIds)
	return "Route deletion request completed."
}

if (require.main === module) run(removeRoutes)
module.exports = removeRoutes
