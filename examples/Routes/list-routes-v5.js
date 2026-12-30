"use strict"

const { Route4Me } = require("../../src")

function integer(environment, name, fallback, maximum) {
	const value = undefined === environment[name] ? fallback : Number(environment[name])
	if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
		throw new Error(`${name} must be an integer between 1 and ${maximum}`)
	}
	return value
}

async function main(environment = process.env) {
	if (!environment.ROUTE4ME_API_KEY) throw new Error("Set ROUTE4ME_API_KEY")
	const data = {
		query: environment.ROUTE4ME_ROUTE_QUERY || "",
		fields: ["route_id", "route_name", "destination_count"],
		page: integer(environment, "ROUTE4ME_PAGE", 1, Number.MAX_SAFE_INTEGER),
		per_page: integer(environment, "ROUTE4ME_PER_PAGE", 10, 500),
	}
	if (environment.ROUTE4ME_ROUTE_ID) data.filters = { route_id: environment.ROUTE4ME_ROUTE_ID }
	const client = new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
	return client.Routes.listV5(data)
}

if (require.main === module) {
	main().then((page) => {
		console.log(JSON.stringify(page, null, 2))
	}).catch(() => {
		console.error("Route listing failed. Check the documented settings and account access.")
		process.exitCode = 1
	})
}

module.exports = main

