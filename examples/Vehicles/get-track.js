"use strict"

const { client, cli, id, options } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const vehicleId = id(environment, "ROUTE4ME_VEHICLE_ID")
	const query = options(environment)
	return client(environment).VehiclesV5.getTrack(vehicleId, query)
}

if (require.main === module) cli(main)
module.exports = main
