"use strict"

const common = require("./common")

// This request changes all of the selected routes to planned.
async function main(environment = process.env) {
	const routeIds = JSON.parse(environment.ROUTE4ME_ROUTE_IDS_JSON || "null")
	if (!Array.isArray(routeIds) || !routeIds.length
		|| routeIds.some(id => "string" !== typeof id || !id.trim())) {
		throw new Error("Set ROUTE4ME_ROUTE_IDS_JSON to a nonempty JSON array of route IDs")
	}
	return common.client(environment).Routes.setPlannedStatus(routeIds)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
