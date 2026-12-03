"use strict"

const common = require("./history-common")

async function main(environment = process.env) {
	const vehicleIds = common.required(environment, "ROUTE4ME_VEHICLE_IDS").split(",").map(id => id.trim())
	if (vehicleIds.some(id => !id)) {
		throw new Error("ROUTE4ME_VEHICLE_IDS must be a comma-separated list without empty IDs")
	}
	return common.client(environment).VehiclesV5.location(vehicleIds)
}

if (require.main === module) {
	common.run(main)
}

module.exports = main
