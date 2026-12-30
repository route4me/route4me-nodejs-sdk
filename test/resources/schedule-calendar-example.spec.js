"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getScheduleCalendar = require("../../examples/RouteExamples/get-schedule-calendar")

describe("Standalone schedule calendar example", () => {
	const calendar = {
		address_book: { "2024-02-29": 2 }, orders: { "2024-02-29": 0 },
		routes: { "2024-03-01": 1 }, extra: { missing: null, enabled: false },
	}
	const args = Object.freeze(["2024-02-29", "2024-03-01", "-240"])
	const filters = {
		date_from_string: "2024-02-29", date_to_string: "2024-03-01",
		timezone_offset_minutes: -240, orders: true, ab: true, routes_count: true,
	}
	let captured
	let requests
	let reply

	function makeClient(options) {
		return new Route4Me("offline-calendar-key", Object.assign({ promise: true }, options))
	}

	beforeEach(() => {
		captured = undefined
		requests = 0
		reply = { body: calendar }
		saMock.clearRoutes()
		saMock.get("*", req => {
			captured = req
			captured.method = "GET"
			requests += 1
			return Object.assign({ statusCode: 200, request: { url: req.url } }, reply)
		})
		for (const method of ["post", "put", "del"]) {
			saMock[method]("*", () => assert.fail("Reading the calendar must not send a write request"))
		}
	})

	afterEach(() => saMock.clearRoutes())

	for (const offset of ["-240", "0", "+330"]) {
		it("sends flat calendar query fields with timezone offset " + offset, async () => {
			const client = makeClient()
			const inputs = Object.freeze([args[0], args[1], offset])
			assert.deepStrictEqual(await getScheduleCalendar(client, inputs), calendar)
			helper.expectRequest(captured, "GET", client.baseUrl() + "/api/schedule_calendar_data.php", {
				date_from_string: args[0], date_to_string: args[1],
				timezone_offset_minutes: String(Number(offset)), orders: "true", ab: "true", routes_count: "true",
			}, null)
			assert.deepStrictEqual(inputs, [args[0], args[1], offset])
			assert.strictEqual(requests, 1)
		})
	}

	it("preserves the existing validator context and its full return value", async () => {
		const transformed = { accepted: calendar, extra: ["unchanged"] }
		let validations = 0
		const client = makeClient({ validate: (body, context) => {
			validations += 1
			assert.deepStrictEqual(body, calendar)
			assert.strictEqual(context, "Routes.get_schedule_calendar")
			return transformed
		} })
		assert.strictEqual(await getScheduleCalendar(client, args), transformed)
		assert.strictEqual(validations, 1)
		assert.strictEqual(requests, 1)
	})

	it("waits for the selected calendar response", async () => {
		let complete
		let settled = false
		const client = { Routes: { get_schedule_calendar: actual => {
			assert.deepStrictEqual(actual, filters)
			return new Promise(resolve => { complete = resolve })
		} } }
		const pending = getScheduleCalendar(client, args).then(result => { settled = true; return result })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		complete(calendar)
		assert.strictEqual(await pending, calendar)
	})

	it("preserves a delayed request rejection", async () => {
		const failure = new Error("The synthetic calendar request failed")
		let fail
		const client = { Routes: { get_schedule_calendar: () => new Promise((resolve, reject) => { fail = reject }) } }
		const rejected = assert.rejects(getScheduleCalendar(client, args), error => error === failure)
		await Promise.resolve()
		fail(failure)
		await rejected
	})

	it("propagates the SDK HTTP error instead of reporting completion", async () => {
		reply = { status: 503, statusCode: 503, body: { error: "Synthetic calendar failure" } }
		await assert.rejects(getScheduleCalendar(makeClient(), args), error => error instanceof Route4Me.Route4MeApiError)
		assert.strictEqual(requests, 1)
	})

	it("rejects missing, invalid or reversed arguments before accessing the SDK", async () => {
		for (const inputs of [undefined, [], ["2024-02-29"], ["2024-02-29", "2024-03-01"],
			["2023-02-29", "2024-03-01", "0"], ["2024-02-29", "2024-02-30", "0"],
			["2024-03-02", "2024-03-01", "0"], ["2024-2-29", "2024-03-01", "0"],
			["2024-02-29", "2024-03-01", "1.5"], ["2024-02-29", "2024-03-01", "1e2"],
			["2024-02-29", "2024-03-01", "9007199254740992"], ["2024-02-29", "2024-03-01", 0],
			["2024-02-29", "2024-03-01", " "], ["2024-02-29", "2024-03-01", "0", "extra"]]) {
			await assert.rejects(getScheduleCalendar({}, inputs), RangeError)
		}
		assert.strictEqual(requests, 0)
	})
})
