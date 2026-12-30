"use strict"

const { run, requireRouteId, requireDestinationId } = require("./route-example")

// Removes the chosen destination from the route. Usage: ROUTE_ID DESTINATION_ID
async function unlinkAddress(client, [routeId, destinationId, ...extra]) {
	const id = requireRouteId(routeId)
	const addressId = requireDestinationId(destinationId)
	if (extra.length) throw new RangeError("Supply only the route ID and destination ID.")
	return client.Routes.unlinkAddress(id, addressId)
}

if (require.main === module) run(unlinkAddress)
module.exports = unlinkAddress
