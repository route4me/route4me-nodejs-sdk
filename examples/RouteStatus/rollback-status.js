"use strict"

const common = require("./common")

// This GET request changes the route's status to its previous state.
async function main(environment = process.env) {
	const routeId = common.routeId(environment)
	return common.client(environment).Routes.rollbackStatus(routeId)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
