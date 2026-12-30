"use strict"

const { run } = require("./route-example")

async function searchRoutes(client, [query, ...extra]) {
	if (typeof query !== "string" || !query.trim() || extra.length) {
		throw new RangeError("Supply one search phrase. Put a multiword phrase in quotes.")
	}
	return client.Routes.search(query)
}

if (require.main === module) run(searchRoutes)
module.exports = searchRoutes
