"use strict"

const { Route4Me } = require("../../dist")

// After building the SDK, set ROUTE4ME_API_KEY and run:
// node examples/Geocoding/batch-geocode-addresses.js
if (require.main === module) {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY to run this example.")
		process.exitCode = 1
	} else {
		const client = new Route4Me(apiKey)
		const addresses = [
			"1 Market Street, San Francisco, CA",
			"400 Broad Street, Seattle, WA",
		]
		client.Geocoding.batch(addresses.join("\n"), (err, results) => {
			if (err) {
				console.error("Batch geocoding failed.")
				process.exitCode = 1
				return
			}
			console.log(JSON.stringify(results, null, 2))
		})
	}
}
