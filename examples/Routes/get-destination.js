"use strict"

const { run, requireRouteId, requireDestinationId } = require("./route-example")

async function getDestination(client, [routeId, destinationId]) {
	const address = await client.Addresses.get(requireDestinationId(destinationId), requireRouteId(routeId))
	return { id: address.route_destination_id, address: address.address }
}

if (require.main === module) run(getDestination)
module.exports = getDestination
