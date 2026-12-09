"use strict"

const run = require("../run-example")

// Creates one automatic territory job from the six sample addresses below.
// Set ROUTE4ME_API_KEY, then run: node examples/AutomaticTerritories/create-job.js
async function createJob(client, args = []) {
	if (args.length) throw new RangeError("This example takes no arguments.")
	const addresses = [
		{ id: "1", lat: 39.86374, lng: -86.199121 },
		{ id: "2", lat: 39.792024, lng: -86.221094 },
		{ id: "3", lat: 39.728683, lng: -86.210107 },
		{ id: "4", lat: 39.787803, lng: -84.254541 },
		{ id: "5", lat: 39.728683, lng: -84.254541 },
		{ id: "6", lat: 39.762472, lng: -84.117212 },
	]
	return client.AutomaticTerritories.createJob(addresses, 0, [])
}

if (require.main === module) run(createJob, { failureMessage: "The automatic territory job creation request failed." })
module.exports = createJob
