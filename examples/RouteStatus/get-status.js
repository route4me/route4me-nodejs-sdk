"use strict"

const common = require("./common")

async function main(environment = process.env) {
	const routeId = common.routeId(environment)
	return common.client(environment).Routes.getStatus(routeId)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
