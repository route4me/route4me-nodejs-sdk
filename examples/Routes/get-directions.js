"use strict"

const { run, requireRouteId } = require("./route-example")

async function getDirections(client, [routeId]) {
	const route = await client.Routes.get(requireRouteId(routeId), { includeDirections: true })
	return route.directions || []
}

if (require.main === module) run(getDirections)
module.exports = getDirections
