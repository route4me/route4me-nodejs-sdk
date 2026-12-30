"use strict"

const { run } = require("./route-example")

async function listRoutes(client) {
	const routes = await client.Routes.list({ limit: 10, offset: 0 })
	return routes.map(route => route.route_id)
}

if (require.main === module) run(listRoutes)
module.exports = listRoutes
