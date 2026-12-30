"use strict"

const { run, requireRouteId } = require("./route-example")

async function getPathPoints(client, [routeId]) {
	const route = await client.Routes.get(requireRouteId(routeId), { includeRoutePath: true })
	return (route.addresses || []).map(address => ({
		destinationId: address.route_destination_id,
		points: address.path_to_next || [],
	}))
}

if (require.main === module) run(getPathPoints)
module.exports = getPathPoints
