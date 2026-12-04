"use strict"

const { run, requireRouteId } = require("./route-example")

async function reoptimizeRoute(client, [routeId, ...extra]) {
	const id = requireRouteId(routeId)
	if (extra.length) throw new RangeError("Supply only the route ID.")
	return client.Routes.reoptimization(id)
}

if (require.main === module) run(reoptimizeRoute)
module.exports = reoptimizeRoute
