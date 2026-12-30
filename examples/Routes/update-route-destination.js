"use strict"

const { run, requireRouteId, requireDestinationId, requireJsonObject } = require("./route-example")

async function updateDestination(client, [routeId, destinationId, input, ...extra]) {
	if (extra.length) throw new RangeError("Supply a route ID, a destination ID and one JSON object.")
	const route = requireRouteId(routeId)
	const destination = requireDestinationId(destinationId)
	const attributes = requireJsonObject(input)
	return client.Addresses.updateCustomData(destination, route, attributes)
}

if (require.main === module) run(updateDestination)
module.exports = updateDestination
