"use strict"

const { run, requireRouteId } = require("./route-example")

async function optimizeRoute(client, [routeId, criteria, ...extra]) {
	const id = requireRouteId(routeId)
	if (extra.length || !["Distance", "Time", "TimeWithTraffic", "NoneOptimize"].includes(criteria)) {
		throw new RangeError("Supply one criterion: Distance, Time, TimeWithTraffic or NoneOptimize.")
	}
	return client.Routes.optimize(id, criteria)
}

if (require.main === module) run(optimizeRoute)
module.exports = optimizeRoute
