"use strict"

const { client, cli, id, readObject } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const vehicleId = id(environment, "ROUTE4ME_VEHICLE_ID")
	const data = readObject(environment)
	return client(environment).VehiclesV5.update(vehicleId, data)
}

if (require.main === module) cli(main)
module.exports = main
