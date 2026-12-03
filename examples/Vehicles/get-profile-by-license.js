"use strict"

const { client, cli, text } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const licensePlate = text(environment, "ROUTE4ME_LICENSE_PLATE")
	return client(environment).VehiclesV5.getVehicleProfileByLicense(licensePlate)
}

if (require.main === module) cli(main)
module.exports = main
