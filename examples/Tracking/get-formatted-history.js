"use strict"

async function main(environment = process.env) {
	const { Route4Me } = require("../../dist")
	const options = {
		format: environment.ROUTE4ME_FORMAT || "csv",
		time_period: environment.ROUTE4ME_TIME_PERIOD || "today",
	}
	for (const [field, name] of [["start_date", "ROUTE4ME_START_SECONDS"], ["end_date", "ROUTE4ME_END_SECONDS"]]) {
		if (environment[name] !== undefined) {
			if (!/^-?\d+$/.test(environment[name])) throw new Error(`Expected Unix seconds in ${name}`)
			options[field] = Number(environment[name])
		}
	}
	const client = new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
	return client.Tracking.getFormattedRouteTrackingHistory(environment.ROUTE4ME_ROUTE_ID, options)
}

if (require.main === module) {
	main().then(bytes => process.stdout.write(bytes)).catch(() => {
		console.error("Tracking history request failed. Check the route, format, time period and account access.")
		process.exitCode = 1
	})
}

module.exports = main
