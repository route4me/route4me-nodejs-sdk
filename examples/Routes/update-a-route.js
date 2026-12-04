"use strict"

const { run, requireRouteId } = require("./route-example")

async function updateRoute(client, [routeId, input, ...extra]) {
	const id = requireRouteId(routeId)
	if (typeof input !== "string" || extra.length) {
		throw new RangeError("Supply the route ID and one JSON object containing the route parameters to update.")
	}
	let parameters
	try {
		parameters = JSON.parse(input)
	} catch (error) {
		throw new RangeError("The route parameters must be valid JSON.")
	}
	if (!parameters || typeof parameters !== "object" || Array.isArray(parameters) || !Object.keys(parameters).length) {
		throw new RangeError("Supply at least one route parameter as a JSON object.")
	}
	return client.Routes.update(id, { parameters })
}

if (require.main === module) run(updateRoute)
module.exports = updateRoute
