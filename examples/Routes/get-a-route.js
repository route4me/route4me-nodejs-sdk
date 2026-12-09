"use strict"

const { run, requireRouteId } = require("./route-example")

async function getRoute(client, [routeId, mode, ...extra]) {
	const id = requireRouteId(routeId)
	if (id.startsWith("--") || extra.length || (mode !== undefined && mode !== "--compressed")) {
		throw new RangeError("Usage: node examples/Routes/get-a-route.js ROUTE_ID [--compressed]")
	}
	if (mode === "--compressed") {
		return client.Routes.get(id, { includeRoutePath: true, compressPathPoints: true })
	}
	return client.Routes.get(id)
}

if (require.main === module) run(getRoute)
module.exports = getRoute
