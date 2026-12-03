"use strict"

const common = require("./common")

// This request changes the selected route's status.
async function main(environment = process.env) {
	const routeId = common.routeId(environment)
	const data = common.objectFromJSON(environment.ROUTE4ME_STATUS_JSON, "ROUTE4ME_STATUS_JSON")
	if (!data.status || "number" !== typeof data.lat || "number" !== typeof data.lng
		|| "number" !== typeof data.event_timestamp) {
		throw new Error("Supply status, lat, lng and event_timestamp in ROUTE4ME_STATUS_JSON")
	}
	return common.client(environment).Routes.updateStatus(routeId, data)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
