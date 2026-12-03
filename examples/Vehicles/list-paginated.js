"use strict"

const { client, cli, options } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const query = options(environment)
	return client(environment).VehiclesV5.getVehiclesPaginated(query)
}

if (require.main === module) cli(main)
module.exports = main
