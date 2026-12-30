"use strict"

const { run, requireRouteId, requireDestinationId, requireJsonObject } = require("./route-example")

async function updateDestinationCustomFields(client, [routeId, destinationId, input, ...extra]) {
	if (extra.length) throw new RangeError("Supply a route ID, a destination ID and one JSON object.")
	const route = requireRouteId(routeId)
	const destination = requireDestinationId(destinationId)
	const customFields = requireJsonObject(input)
	return client.Addresses.updateCustomData(destination, route, { custom_fields: customFields })
}

if (require.main === module) run(updateDestinationCustomFields)
module.exports = updateDestinationCustomFields
