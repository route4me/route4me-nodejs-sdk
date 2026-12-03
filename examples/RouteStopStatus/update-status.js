"use strict"

// Importing sends no request. Direct invocation updates only the supplied stop IDs.
async function main(environment = process.env) {
	const apiKey = environment.ROUTE4ME_API_KEY
	if ("string" !== typeof apiKey || !apiKey) {
		throw new Error("Set ROUTE4ME_API_KEY")
	}
	let destinationIds
	try {
		destinationIds = JSON.parse(environment.ROUTE4ME_DESTINATION_IDS_JSON)
	} catch (error) {
		throw new Error("Set ROUTE4ME_DESTINATION_IDS_JSON to a JSON array of numeric stop IDs")
	}
	if (!Array.isArray(destinationIds) || !destinationIds.length || !destinationIds.every(Number.isSafeInteger)) {
		throw new Error("Supply a nonempty array of safe integer destination IDs")
	}
	const status = environment.ROUTE4ME_STOP_STATUS
	if (!["Skipped", "Completed", "Failed", "Empty"].includes(status)) {
		throw new Error("Set ROUTE4ME_STOP_STATUS to Skipped, Completed, Failed or Empty")
	}
	const { Route4Me } = require("../../dist")
	const client = new Route4Me(apiKey, { promise: true })
	return client.Routes.routeStopStatus(destinationIds, status)
}

if (require.main === module) {
	main()
		.then(result => console.log(JSON.stringify(result, null, 2)))
		.catch(() => {
			console.error("Route stop status update failed. Check the required settings and account permissions.")
			process.exitCode = 1
		})
}

module.exports = main
