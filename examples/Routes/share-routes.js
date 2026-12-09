"use strict"

const { run, requireRouteId } = require("./route-example")

async function shareRoute(client, [routeId, email, ...extra]) {
	const id = requireRouteId(routeId)
	if (typeof email !== "string" || !email.trim() || extra.length) {
		throw new RangeError("Supply one route ID and the recipient email address.")
	}
	return client.Routes.share(id, email.trim())
}

if (require.main === module) run(shareRoute)
module.exports = shareRoute
