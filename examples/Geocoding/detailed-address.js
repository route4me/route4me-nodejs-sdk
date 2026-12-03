"use strict"

// Importing this example does not construct a client or send requests.
function detailedAddress(client, address) {
	return client.Geocoding.geocodeDetailed(address)
}

if (require.main === module) {
	const key = process.env.ROUTE4ME_API_KEY
	const address = process.argv.slice(2).join(" ")
	if (!key || !address.trim()) {
		console.error("Set ROUTE4ME_API_KEY and pass an address as an argument.")
		process.exitCode = 1
	} else {
		const client = require("../../src")(key, { promise: true })
		detailedAddress(client, address)
			.then(matches => console.log(JSON.stringify(matches, null, 2)))
			.catch(() => {
				console.error("The detailed address lookup failed.")
				process.exitCode = 1
			})
	}
}

module.exports = detailedAddress
