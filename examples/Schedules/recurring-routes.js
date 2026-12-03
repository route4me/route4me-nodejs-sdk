"use strict"

function required(environment, name) {
	const value = environment[name]
	if ("string" !== typeof value || !value.trim()) throw new Error(`Set ${name}`)
	return value
}

function identifier(environment, name) {
	const value = required(environment, name)
	if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error(`Supply a valid ${name}`)
	return value
}

function payload(environment) {
	const value = JSON.parse(required(environment, "ROUTE4ME_PAYLOAD_JSON"))
	if (!value || "object" !== typeof value || Array.isArray(value) || !Object.keys(value).length) {
		throw new Error("Supply a nonempty JSON object in ROUTE4ME_PAYLOAD_JSON")
	}
	return value
}

function date(environment, name) {
	const value = required(environment, name)
	if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`Use YYYY-MM-DD for ${name}`)
	return value
}

// Importing is inert. Each invocation performs only the selected operation.
async function main(operation, environment = process.env) {
	const apiKey = required(environment, "ROUTE4ME_API_KEY")
	let method
	let args = []
	switch (operation) {
	case "list-schedules":
		method = "getSchedules"
		break
	case "list-route-schedules":
		method = "getRouteSchedules"
		break
	case "get-schedule":
		method = "getSchedule"
		args = [identifier(environment, "ROUTE4ME_SCHEDULE_ID")]
		break
	case "delete-schedule": {
		method = "deleteSchedule"
		const withRoutes = environment.ROUTE4ME_WITH_ROUTES
		if (undefined !== withRoutes && !["true", "false"].includes(withRoutes)) {
			throw new Error("Set ROUTE4ME_WITH_ROUTES to true or false")
		}
		args = [identifier(environment, "ROUTE4ME_SCHEDULE_ID"), "true" === withRoutes]
		break
	}
	case "create-master-route":
		method = "addMasterRoute"
		args = [payload(environment)]
		break
	case "delete-route-schedule-items":
		method = "deleteRouteSchedule"
		args = [identifier(environment, "ROUTE4ME_ROUTE_ID")]
		break
	case "update-route-schedule":
		method = "updateRouteSchedule"
		args = [identifier(environment, "ROUTE4ME_ROUTE_ID"), payload(environment)]
		break
	case "is-scheduled-route-copy":
		method = "isScheduledRouteCopy"
		args = [identifier(environment, "ROUTE4ME_ROUTE_ID")]
		break
	case "get-route-schedule-preview": {
		method = "getRouteSchedulePreview"
		const start = date(environment, "ROUTE4ME_START_DATE")
		const end = date(environment, "ROUTE4ME_END_DATE")
		if (end < start) throw new Error("The end date must not precede the start date")
		args = [identifier(environment, "ROUTE4ME_ROUTE_ID"), start, end]
		break
	}
	case "get-scheduled-route-copies":
		method = "getScheduledRoutesCopies"
		args = [payload(environment)]
		break
	case "replace-route-schedule":
		method = "replaceRouteSchedule"
		args = [identifier(environment, "ROUTE4ME_ROUTE_ID"), payload(environment)]
		break
	default:
		throw new Error("Choose an operation from examples/Schedules/recurring-routes.md")
	}
	const { Route4Me } = require("../../dist")
	const client = new Route4Me(apiKey, { promise: true })
	return client.Schedules[method](...args)
}

if (require.main === module) {
	main(process.argv[2])
		.then(result => console.log(JSON.stringify(result, null, 2)))
		.catch(() => {
			console.error("Recurring route operation failed. Check the example inputs and account permissions.")
			process.exitCode = 1
		})
}

module.exports = main
