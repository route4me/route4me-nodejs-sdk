"use strict"

const common = require("./history-common")

async function main(environment = process.env) {
	const routeId = common.required(environment, "ROUTE4ME_ROUTE_ID")
	const period = common.period(environment)
	return common.client(environment, true).Tracking.getRouteTrackingHistory(routeId, period)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
