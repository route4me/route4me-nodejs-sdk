"use strict"

const Route4Me = require("../../src").Route4Me

function client(environment) {
	if (!environment.ROUTE4ME_API_KEY) {
		throw new Error("Set ROUTE4ME_API_KEY")
	}
	return new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
}

function routeId(environment) {
	if (!environment.ROUTE4ME_ROUTE_ID) {
		throw new Error("Set ROUTE4ME_ROUTE_ID")
	}
	return environment.ROUTE4ME_ROUTE_ID
}

function objectFromJSON(value, name) {
	const data = JSON.parse(value || "null")
	if (!data || "object" !== typeof data || Array.isArray(data)) {
		throw new Error(`Set ${name} to a JSON object`)
	}
	return data
}

function run(main) {
	main().then((response) => {
		console.log(JSON.stringify(response, null, 2))
	}).catch(() => {
		console.error("Route status request failed. Check the documented settings and account access.")
		process.exitCode = 1
	})
}

module.exports = { client, routeId, objectFromJSON, run }
