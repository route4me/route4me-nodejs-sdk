"use strict"

const { run, requireRouteId } = require("./route-example")

async function reoptimizeRemainingStops(client, [routeId, ...extra]) {
	const id = requireRouteId(routeId)
	if (extra.length) throw new RangeError("Supply only the route ID.")
	return client.Routes.reoptimizationRemainigStop(id)
}

if (require.main === module) run(reoptimizeRemainingStops)
module.exports = reoptimizeRemainingStops
