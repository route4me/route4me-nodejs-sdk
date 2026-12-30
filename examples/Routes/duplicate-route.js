"use strict"

const { run, requireRouteId } = require("./route-example")

async function duplicateRoute(client, [routeId, ...extra]) {
	const id = requireRouteId(routeId)
	if (extra.length) throw new RangeError("Supply exactly one route ID to duplicate.")
	return client.Routes.duplicate(id)
}

if (require.main === module) run(duplicateRoute)
module.exports = duplicateRoute
