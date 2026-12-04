"use strict"

const Bluebird = require("bluebird")
const Route4Me = require("../..")
const run = require("../run-example")
const forwardAddress = require("../Geocoding/forward-geocode-address")
const promiseOptions = { promise: Bluebird }

// Return the SDK's Bluebird promise unchanged.
function runWithBluebird(apiKey, argv) {
	const client = new Route4Me(apiKey, promiseOptions)
	return forwardAddress(client, argv)
}

if (require.main === module) {
	run(forwardAddress, Object.assign({}, promiseOptions, { failureMessage: "Forward geocoding failed." }))
}
module.exports = runWithBluebird
