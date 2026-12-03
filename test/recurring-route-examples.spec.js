"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("./helper")
const main = require("../examples/Schedules/recurring-routes")

const apiKey = "11111111111111111111111111111111"
const routeId = "66C2AC4A323053FF0A40FEB6918ACF5E"
const scheduleId = "1515E9A65DD2DEF79CAD7A7E68D91515"
const base = "https://wh.route4me.com/modules/api/v5.0/recurring-routes"
const schedule = {
	name: "Recurring deliveries",
	schedule_blacklist: [],
	advance_interval: 1,
	advance_schedule_interval_days: 0,
	schedule: JSON.stringify({ enabled: true, mode: "daily", daily: { every: 1 }, from: "2027-01-01" }),
	timezone: "America/New_York",
}
const assignment = { schedule_uid: scheduleId, member_id: 12345, vehicle_id: "vehicle-123" }
const master = Object.assign({ route_id: routeId, route_name: "Deliveries", sync: false }, schedule, assignment)
const replacement = Object.assign({}, schedule, assignment)
const copies = { route_id: routeId, schedule_id: scheduleId, route_date: "2027-01-01" }
const environment = Object.freeze({
	ROUTE4ME_API_KEY: apiKey,
	ROUTE4ME_ROUTE_ID: routeId,
	ROUTE4ME_SCHEDULE_ID: scheduleId,
	ROUTE4ME_START_DATE: "2027-01-01",
	ROUTE4ME_END_DATE: "2027-01-31",
})

describe(helper.toSuiteName(__filename), () => {
	let requests
	let response
	let status
	beforeEach(() => {
		requests = []
		response = { data: [{ route_id: routeId, schedule_uid: scheduleId }] }
		status = 200
		const methods = { get: "GET", post: "POST", put: "PUT", del: "DELETE" }
		Object.keys(methods).forEach((verb) => {
			saMock[verb]("*", (r) => {
				r.method = methods[verb]
				requests.push(r)
				return { status, body: response }
			})
		})
	})
	afterEach(() => saMock.clearRoutes())

	const cases = [
		{ command: "delete-schedule", method: "DELETE", path: `/schedules/${scheduleId}`, query: { with_routes: "false" } },
		{ command: "list-schedules", method: "GET", path: "/schedules" },
		{ command: "create-master-route", method: "POST", path: "/master-routes", body: master },
		{ command: "delete-route-schedule-items", method: "DELETE", path: `/route-schedules/${routeId}/items` },
		{ command: "list-route-schedules", method: "GET", path: "/route-schedules" },
		{ command: "update-route-schedule", method: "PUT", path: `/route-schedules/${routeId}`, body: assignment },
		{ command: "is-scheduled-route-copy", method: "GET", path: `/scheduled-routes/is-copy/${routeId}` },
		{ command: "get-route-schedule-preview", method: "GET", path: `/route-schedules/${routeId}/preview`, query: { start: "2027-01-01", end: "2027-01-31" } },
		{ command: "get-schedule", method: "GET", path: `/schedules/${scheduleId}` },
		{ command: "get-scheduled-route-copies", method: "POST", path: "/scheduled-routes/get-copies", body: copies },
		{ command: "replace-route-schedule", method: "PUT", path: `/route-schedules/replace/${routeId}`, body: replacement },
	]
	cases.forEach((example) => {
		it(`runs ${example.command} as one request with the documented inputs`, async () => {
			const env = Object.freeze(Object.assign({}, environment, {
				ROUTE4ME_PAYLOAD_JSON: example.body && JSON.stringify(example.body),
			}))
			const original = Object.assign({}, env)
			const result = await main(example.command, env)
			expect(result).to.deep.equal(response)
			expect(requests).to.have.length(1)
			helper.expectRequest(requests[0], example.method, base + example.path, example.query || {}, example.body)
			expect(requests[0].query.api_key).to.equal(apiKey)
			expect(env).to.deep.equal(original)
		})
	})

	it("requests associated-route deletion only when explicitly true", async () => {
		await main("delete-schedule", Object.freeze(Object.assign({}, environment, { ROUTE4ME_WITH_ROUTES: "true" })))
		expect(requests).to.have.length(1)
		helper.expectRequest(requests[0], "DELETE", `${base}/schedules/${scheduleId}`, { with_routes: "true" })
	})

	it("preserves false when associated-route deletion is explicitly disabled", async () => {
		await main("delete-schedule", Object.freeze(Object.assign({}, environment, { ROUTE4ME_WITH_ROUTES: "false" })))
		helper.expectRequest(requests[0], "DELETE", `${base}/schedules/${scheduleId}`, { with_routes: "false" })
	})

	it("keeps a boolean copy-status response intact", async () => {
		response = false
		expect(await main("is-scheduled-route-copy", environment)).to.equal(false)
		expect(requests).to.have.length(1)
	})

	const invalid = [
		{ name: "missing API key", command: "list-schedules", values: { ROUTE4ME_API_KEY: undefined } },
		{ name: "an unknown operation", command: "getRouteSchedule" },
		{ name: "missing schedule ID", command: "get-schedule", values: { ROUTE4ME_SCHEDULE_ID: undefined } },
		{ name: "missing deletion ID", command: "delete-schedule", values: { ROUTE4ME_SCHEDULE_ID: undefined } },
		{ name: "a path in the schedule ID", command: "get-schedule", values: { ROUTE4ME_SCHEDULE_ID: "../other" } },
		{ name: "missing route ID", command: "delete-route-schedule-items", values: { ROUTE4ME_ROUTE_ID: undefined } },
		{ name: "a query in the route ID", command: "is-scheduled-route-copy", values: { ROUTE4ME_ROUTE_ID: "route?other=1" } },
		{ name: "ambiguous delete options", command: "delete-schedule", values: { ROUTE4ME_WITH_ROUTES: "0" } },
		{ name: "missing JSON", command: "create-master-route" },
		{ name: "malformed JSON", command: "update-route-schedule", values: { ROUTE4ME_PAYLOAD_JSON: "{" } },
		{ name: "a JSON array", command: "replace-route-schedule", values: { ROUTE4ME_PAYLOAD_JSON: "[]" } },
		{ name: "JSON null", command: "get-scheduled-route-copies", values: { ROUTE4ME_PAYLOAD_JSON: "null" } },
		{ name: "an empty JSON object", command: "create-master-route", values: { ROUTE4ME_PAYLOAD_JSON: "{}" } },
		{ name: "missing preview dates", command: "get-route-schedule-preview", values: { ROUTE4ME_START_DATE: undefined } },
		{ name: "an invalid date format", command: "get-route-schedule-preview", values: { ROUTE4ME_END_DATE: "01/31/2027" } },
		{ name: "a reversed preview range", command: "get-route-schedule-preview", values: { ROUTE4ME_END_DATE: "2026-12-31" } },
	]
	invalid.forEach((example) => {
		it(`rejects ${example.name} without sending a request`, async () => {
			let error
			try {
				await main(example.command, Object.freeze(Object.assign({}, environment, example.values)))
			} catch (err) {
				error = err
			}
			expect(error).to.be.an.instanceof(Error)
			expect(requests).to.have.length(0)
		})
	})

	it("propagates a provider failure without starting another operation", async () => {
		status = 403
		response = { message: "Forbidden" }
		let error
		try {
			await main("get-schedule", environment)
		} catch (err) {
			error = err
		}
		expect(error.name).to.equal("Route4MeApiError")
		expect(requests).to.have.length(1)
	})
})
