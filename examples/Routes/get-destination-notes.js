"use strict"

const { run, requireRouteId, requireDestinationId } = require("./route-example")

async function getDestinationNotes(client, [routeId, destinationId]) {
	const address = await client.Addresses.get(requireDestinationId(destinationId), requireRouteId(routeId), { includeNotes: true })
	return (address.notes || []).map(note => ({ contents: note.contents, activity_type: note.activity_type }))
}

if (require.main === module) run(getDestinationNotes)
module.exports = getDestinationNotes
