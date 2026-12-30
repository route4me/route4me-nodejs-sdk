"use strict"

const Route4Me = require("../../src").Route4Me

// Replaces all depots and deletes current routes. Without a target date this affects today.
// Set ROUTE4ME_API_KEY and ROUTE4ME_HYBRID_DEPOTS_JSON, then run this file explicitly.
async function main() {
	if (!process.env.ROUTE4ME_API_KEY || !process.env.ROUTE4ME_HYBRID_DEPOTS_JSON) {
		throw new Error("Set ROUTE4ME_API_KEY and ROUTE4ME_HYBRID_DEPOTS_JSON")
	}
	const data = JSON.parse(process.env.ROUTE4ME_HYBRID_DEPOTS_JSON)
	if (!data || !data.optimization_problem_id || !Array.isArray(data.new_depots)) {
		throw new Error("Supply optimization_problem_id and new_depots in the JSON payload")
	}
	const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
	const response = await client.Optimizations.addDepotsToHybrid(data)
	console.log(JSON.stringify({ status: response.status }))
}

if (require.main === module) {
	main().catch(() => {
		console.error("Unable to update hybrid depots. Check the request settings and account access.")
		process.exitCode = 1
	})
}
