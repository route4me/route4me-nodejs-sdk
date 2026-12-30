"use strict"

const { Route4Me } = require("../../src")

function date(environment, name) {
	const value = environment[name]
	if ("string" !== typeof value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
		throw new Error(`Set ${name} to a YYYY-MM-DD date`)
	}
	const parsed = new Date(value + "T00:00:00Z")
	if (Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
		throw new Error(`${name} must be a valid calendar date`)
	}
	return value
}

function integer(environment, name, fallback, maximum) {
	const value = undefined === environment[name] ? fallback : Number(environment[name])
	if (!Number.isSafeInteger(value) || value < 1 || value > maximum) {
		throw new Error(`${name} must be an integer between 1 and ${maximum}`)
	}
	return value
}

async function main(environment = process.env) {
	if (!environment.ROUTE4ME_API_KEY) throw new Error("Set ROUTE4ME_API_KEY")
	const start = date(environment, "ROUTE4ME_SCHEDULE_START")
	const end = date(environment, "ROUTE4ME_SCHEDULE_END")
	if (start > end) throw new Error("The schedule end must not precede the start")
	const data = {
		filters: { schedule_date: [start, end] },
		order_by: [["route_created_unix", "desc"]],
		timezone: environment.ROUTE4ME_TIMEZONE || "UTC",
		page: integer(environment, "ROUTE4ME_PAGE", 1, Number.MAX_SAFE_INTEGER),
		per_page: integer(environment, "ROUTE4ME_PER_PAGE", 10, 500),
	}
	const client = new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true })
	return client.Routes.searchV51(data)
}

if (require.main === module) {
	main().then((page) => {
		console.log(JSON.stringify(page, null, 2))
	}).catch(() => {
		console.error("Route search failed. Check the documented settings and account access.")
		process.exitCode = 1
	})
}

module.exports = main

