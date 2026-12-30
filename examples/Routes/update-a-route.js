"use strict"

const { run, requireRouteId, requireJsonObject } = require("./route-example")

async function updateRoute(client, [routeId, input, ...extra]) {
	const id = requireRouteId(routeId)
	if (typeof input !== "string" || extra.length) {
		throw new RangeError("Supply the route ID and one JSON object containing the route parameters to update.")
	}
	const parameters = requireJsonObject(input)
	return client.Routes.update(id, { parameters })
}

if (require.main === module) run(updateRoute)
module.exports = updateRoute
