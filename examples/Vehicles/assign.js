"use strict"

const { client, cli, readObject } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const data = readObject(environment)
	return client(environment).VehiclesV5.assign(data)
}

if (require.main === module) cli(main)
module.exports = main
