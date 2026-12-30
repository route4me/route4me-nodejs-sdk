"use strict"

const { client, cli, id } = require("./common")

// Importing is inert; direct invocation performs this operation once.
async function main(environment = process.env) {
	const jobId = id(environment, "ROUTE4ME_JOB_ID")
	return client(environment).VehiclesV5.jobTrackerResult(jobId)
}

if (require.main === module) cli(main)
module.exports = main
