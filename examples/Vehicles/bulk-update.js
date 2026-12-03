"use strict"

const { client, cli, vehicles } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const updates = vehicles(environment)
	return client(environment).VehiclesV5.bulkUpdate(updates)
}

if (require.main === module) cli(main)
module.exports = main
