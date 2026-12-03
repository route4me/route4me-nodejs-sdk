"use strict"

const Route4Me = require("../../src").Route4Me

async function main() {
	const operation = process.argv[2]
	const methods = { combined: "listCombined", list: "list", clustering: "getClustering",
		heatmap: "getHeatmap", territories: "getTerritories", columns: "getExportColumns", export: "export" }
	if (!Object.prototype.hasOwnProperty.call(methods, operation) || !process.env.ROUTE4ME_API_KEY
		|| !process.env.ROUTE4ME_LOCATIONS_JSON) {
		throw new Error("Choose an operation and set ROUTE4ME_API_KEY and ROUTE4ME_LOCATIONS_JSON")
	}
	const data = JSON.parse(process.env.ROUTE4ME_LOCATIONS_JSON)
	if (!data || "object" !== typeof data || Array.isArray(data)) {
		throw new Error("ROUTE4ME_LOCATIONS_JSON must be a JSON object")
	}
	const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
	const result = await client.Locations[methods[operation]](data)
	console.log(JSON.stringify(result, null, 2))
}

if (require.main === module) {
	main().catch(() => {
		console.error("Location request failed. Check the operation, request settings and account access.")
		process.exitCode = 1
	})
}
