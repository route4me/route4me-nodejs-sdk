"use strict"

const { run, requireRouteId, requireDestinationId } = require("./route-example")

// Moves a destination into the target route; no source route ID is needed.
// Usage: TARGET_ROUTE_ID DESTINATION_ID [AFTER_DESTINATION_ID]
// The optional predecessor is a destination in the target route.
async function pullAddress(client, [targetRouteId, destinationId, afterDestinationId, ...extra]) {
	const id = requireRouteId(targetRouteId)
	const addressId = requireDestinationId(destinationId)
	if (extra.length) throw new RangeError("Usage: TARGET_ROUTE_ID DESTINATION_ID [AFTER_DESTINATION_ID]")
	if (afterDestinationId !== undefined) {
		return client.Routes.pullAddress(id, addressId, requireDestinationId(afterDestinationId))
	}
	return client.Routes.pullAddress(id, addressId)
}

if (require.main === module) run(pullAddress)
module.exports = pullAddress
