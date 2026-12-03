"use strict"

const { client, cli, vehicleIds } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const ids = vehicleIds(environment)
	return client(environment).VehiclesV5.bulkRestore(ids)
}

if (require.main === module) cli(main)
module.exports = main
