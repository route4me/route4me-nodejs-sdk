"use strict"

const { run, requireRouteId } = require("../Routes/route-example")

async function getRouteTrackingData(client, [routeId]) {
	const route = await client.Routes.get(requireRouteId(routeId), { includeTracking: true })
	return route.tracking_history || []
}

if (require.main === module) run(getRouteTrackingData)
module.exports = getRouteTrackingData
