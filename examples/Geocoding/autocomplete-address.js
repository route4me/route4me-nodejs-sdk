"use strict"

const route4me = require("../../dist")
function main() {
	const key = process.env.ROUTE4ME_API_KEY
	const address = process.argv.slice(2).join(" ")
	if (!key || !address) {
		console.error("Set ROUTE4ME_API_KEY and pass a partial address as an argument.")
		process.exitCode = 1
		return
	}
	const client = route4me(key, { promise: true })
	client.Geocoding.autocomplete(address, { includeAddressBook: true, includeOrders: false })
		.then(result => console.log(JSON.stringify(result, null, 2)))
		.catch(() => {
			console.error("The address lookup failed.")
			process.exitCode = 1
		})
}

if (require.main === module) main()
