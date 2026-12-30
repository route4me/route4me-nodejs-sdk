"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const routeId = common.routeId(environment)
	const options = environment.ROUTE4ME_STATUS_HISTORY_JSON
		? common.objectFromJSON(environment.ROUTE4ME_STATUS_HISTORY_JSON, "ROUTE4ME_STATUS_HISTORY_JSON")
		: {}
	return common.client(environment).Routes.getHistoryStatus(routeId, options)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
