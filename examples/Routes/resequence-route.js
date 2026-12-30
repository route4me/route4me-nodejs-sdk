"use strict"

const { run, requireRouteId, requireDestinationId } = require("./route-example")

async function resequenceRoute(client, [routeId, ...pairs]) {
	const id = requireRouteId(routeId)
	if (!pairs.length) throw new RangeError("Supply at least one DESTINATION_ID:POSITION pair.")
	const order = {}
	const positions = new Set()
	for (const pair of pairs) {
		const parts = typeof pair === "string" ? pair.split(":") : []
		if (parts.length !== 2) throw new RangeError("Use DESTINATION_ID:POSITION for each pair.")
		const destinationId = requireDestinationId(parts[0])
		const position = Number(parts[1])
		if (!/^\d+$/.test(parts[1]) || !Number.isSafeInteger(position) || position < 1) {
			throw new RangeError("Each position must be a positive integer.")
		}
		if (Object.prototype.hasOwnProperty.call(order, destinationId) || positions.has(position)) {
			throw new RangeError("Destination IDs and positions must each be unique.")
		}
		order[destinationId] = position
		positions.add(position)
	}
	return client.Routes.resequence(id, order)
}

if (require.main === module) run(resequenceRoute)
module.exports = resequenceRoute
