"use strict"

const run = require("../run-example")

function forwardAddress(client, [address, ...extra]) {
	if (typeof address !== "string" || !address.trim() || extra.length) {
		throw new RangeError("Supply one address. Quote a multiword address.")
	}
	return client.Geocoding.forward(address)
}

if (require.main === module) run(forwardAddress, { failureMessage: "Forward geocoding failed." })
module.exports = forwardAddress
