"use strict"

// Deletes only destination IDs explicitly supplied by the caller.
// Importing this module does not construct a client or make requests.
function deleteDestinations(client, destinationIds, callback) {
	return client.Routes.deleteDestinations(destinationIds, callback)
}

if (require.main === module) {
	const key = process.env.ROUTE4ME_API_KEY
	const ids = process.argv.slice(2)
	if (!key || 0 === ids.length) {
		console.error("Set ROUTE4ME_API_KEY and pass the destination IDs to delete as arguments.")
		process.exitCode = 1
	} else {
		const client = require("../../src")(key, { promise: true })
		deleteDestinations(client, ids).then(result => console.log(JSON.stringify(result, null, 2)))
			.catch(() => {
				console.error("Destination deletion failed. Check the supplied IDs and account permissions.")
				process.exitCode = 1
			})
	}
}

module.exports = deleteDestinations
