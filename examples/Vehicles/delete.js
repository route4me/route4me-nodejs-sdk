"use strict"

const { client, cli, id } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const vehicleId = id(environment, "ROUTE4ME_VEHICLE_ID")
	return client(environment).VehiclesV5.delete(vehicleId)
}

if (require.main === module) cli(main)
module.exports = main
