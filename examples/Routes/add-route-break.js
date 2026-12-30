"use strict"

const Route4Me = require("../..")

const types = new Map([
	["elapsed", "certain_number_of_total_elapsed_time"],
	["travel", "certain_number_of_travel_time"],
	["service", "certain_number_of_service_time"],
	["locations", "certain_number_of_locations"]
])

// From the repository root, set ROUTE4ME_API_KEY and run:
// node examples/Routes/add-route-break.js <route-id> elapsed 900 3600
// Durations and time intervals are in seconds. For locations, the interval is a stop count.
async function addRouteBreak(routes, args) {
	const [routeId, mode, duration, interval] = args
	if (args.length !== 4 || !routeId || !types.has(mode)
		|| ![duration, interval].every(value => /^[1-9]\d*$/.test(value) && Number.isSafeInteger(Number(value)))) {
		throw new TypeError("Supply a route ID, elapsed|travel|service|locations, a duration, and an interval.")
	}
	return routes.routeBreaks({
		route_id: [routeId],
		breaks: [{ type: types.get(mode), duration: Number(duration), params: [Number(interval)] }],
		replace_existing_breaks: false,
	})
}

async function main() {
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
		return
	}
	try {
		const client = Route4Me(apiKey, { promise: true })
		await addRouteBreak(client.Routes, process.argv.slice(2))
		console.log("The route-break request completed.")
	} catch (err) {
		console.error(err instanceof TypeError ? "Check the arguments shown in the example." : "The route-break request failed.")
		process.exitCode = 1
	}
}

module.exports = addRouteBreak
if (require.main === module) main()
