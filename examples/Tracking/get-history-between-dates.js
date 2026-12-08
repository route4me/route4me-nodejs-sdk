"use strict"

const common = require("./history-common")

async function main(environment = process.env) {
	const routeId = common.required(environment, "ROUTE4ME_ROUTE_ID")
	const from = common.date(environment, "ROUTE4ME_START_DATE")
	const trim = common.date(environment, "ROUTE4ME_END_DATE")
	if (from > trim) {
		throw new Error("ROUTE4ME_START_DATE must not follow ROUTE4ME_END_DATE")
	}
	return common.client(environment, true).Tracking.getRouteTrackingHistory(routeId, { from, trim })
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
