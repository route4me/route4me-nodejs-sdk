"use strict"

const run = require("../run-example")

// Creates one automatic territory job from the 200 bundled sample addresses.
// Set ROUTE4ME_API_KEY, then run: node examples/AutomaticTerritories/create-job.js
async function createJob(client, args = []) {
	if (args.length) throw new RangeError("This example takes no arguments.")
	const addresses = require("./data/addresses_200.json")
	return client.AutomaticTerritories.createJob(addresses, 0, [])
}

if (require.main === module) run(createJob, { failureMessage: "The automatic territory job creation request failed." })
module.exports = createJob
