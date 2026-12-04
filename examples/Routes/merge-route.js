"use strict"

const { run, requireRouteId } = require("./route-example")

async function mergeRoutes(client, routeIds) {
	if (routeIds.length < 2) throw new RangeError("Supply at least two route IDs as separate arguments to merge.")
	const ids = routeIds.map(requireRouteId)
	return client.Routes.merge(ids)
}

if (require.main === module) run(mergeRoutes)
module.exports = mergeRoutes
