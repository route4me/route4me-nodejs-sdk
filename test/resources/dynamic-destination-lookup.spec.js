"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")
const example = require("../../examples/Routes/lookup-for-new-destination")

describe("Dynamic destination lookup", () => {
	const key = "example-key"
	const path = "/api/v5.0/routes/lookup-for-new-destination"
	let calls
	let status
	let response

	beforeEach(() => {
		calls = []
		status = 200
		response = [
			{ route_id: "route-b", recommended_insertion_stop_number: 0, new_distance: 13.1 },
			{ route_id: "route-a", time_window_violations: { count: 0 }, extra_field: false },
		]
		for (const method of ["get", "post"]) {
			mock[method]("*", req => {
				calls.push({ method, req })
				return { status, body: response }
			})
		}
	})
	afterEach(() => mock.clearRoutes())

	function expectLookup(baseUrl, body) {
		assert.strictEqual(calls.length, 1)
		const { method, req } = calls[0]
		assert.strictEqual(method, "post")
		assert.strictEqual(req.url, baseUrl + path)
		assert.deepStrictEqual(req.query, {})
		assert.strictEqual(req.headers.authorization, "Bearer " + key)
		assert.strictEqual(req.headers["content-type"], "application/json")
		assert.deepStrictEqual(req.body, body)
	}

	it("uses the production endpoint, JSON fields and bearer header with a callback", done => {
		const data = Object.freeze({
			scheduled_for: "2026-12-04", lat: 40.5, lng: -74.5,
			insert_mode: "optimal_anywhere", recommend_by: "distance", lookup_results_limit: 3,
		})
		example(route4me(key), data, (err, matches) => {
			if (err) return done(err)
			assert.deepStrictEqual(matches, response)
			expectLookup("https://wh.route4me.com/modules", Object.assign({ route_info_server: "v5" }, data))
			assert.strictEqual(Object.prototype.hasOwnProperty.call(data, "route_info_server"), false)
			done()
		})
	})

	it("preserves frozen nested inputs, zero values and full results in promise mode", async () => {
		const data = Object.freeze({
			route_ids: Object.freeze(["route-b", "route-a"]), lat: 0, lng: 0,
			insert_mode: "optimal_after_last_visited", recommend_by: "duration",
			max_increase_percent_allowed: 0, time_window_start: 0, time_window_end: 60,
			time_window_start_2: 120, time_window_end_2: 180,
			facility_ids: Object.freeze(["empty"]),
			filters: Object.freeze({ route_name: Object.freeze(["Morning"]) }), query: "",
		})
		const before = JSON.stringify(data)
		const baseUrl5 = "https://lookup.example/modules"
		const client = route4me(key, {
			promise: true, baseUrl5,
			validate: (value, context) => {
				assert.strictEqual(context, null)
				return value
			},
		})
		assert.deepStrictEqual(await example(client, data), response)
		expectLookup(baseUrl5, Object.assign({ route_info_server: "v5" }, data))
		assert.strictEqual(JSON.stringify(data), before)
	})

	it("leaves optional lookup settings absent and preserves an empty result", async () => {
		response = []
		const data = { scheduled_for: "2026-12-04", lat: 0, lng: 0 }
		assert.deepStrictEqual(await route4me(key, { promise: true }).Routes.lookupForNewDestination(data), [])
		expectLookup("https://wh.route4me.com/modules", {
			route_info_server: "v5", scheduled_for: "2026-12-04", lat: 0, lng: 0,
		})
	})

	const invalid = [undefined, null, [], {}, { lat: 0 }, { lat: "0", lng: 0 }, { lat: NaN, lng: 0 }, { lat: 0, lng: Infinity }]
	invalid.forEach((data, index) => {
		it("rejects an invalid lookup without a request, case " + (index + 1), async () => {
			await assert.rejects(route4me(key, { promise: true }).Routes.lookupForNewDestination(data), TypeError)
			assert.strictEqual(calls.length, 0)
		})
	})

	it("reports invalid coordinates asynchronously through the callback", done => {
		let returned = false
		route4me(key).Routes.lookupForNewDestination({ lat: 0, lng: null }, err => {
			assert(err instanceof TypeError)
			assert.strictEqual(returned, true)
			assert.strictEqual(calls.length, 0)
			done()
		})
		returned = true
	})

	const modes = [false, true]
	modes.forEach(promise => {
		it("propagates HTTP errors in " + (promise ? "promise" : "callback") + " mode", done => {
			status = 422
			response = { message: "No candidate route selector" }
			const routes = route4me(key, { promise }).Routes
			const data = { lat: 0, lng: 0 }
			const check = err => {
				assert.strictEqual(err.name, "Route4MeApiError")
				assert.strictEqual(calls.length, 1)
				done()
			}
			if (promise) {
				routes.lookupForNewDestination(data)
					.then(() => done(new Error("Expected HTTP error")), check).catch(done)
			} else {
				routes.lookupForNewDestination(data, check)
			}
		})
	})

	it("leaves existing V4 and V5 route authentication unchanged", async () => {
		const routes = route4me(key, { promise: true }).Routes
		await routes.get("route-1")
		await routes.routeStopStatus([1], "Completed")
		assert.strictEqual(calls.length, 2)
		for (const { req } of calls) {
			assert.strictEqual(req.query.api_key, key)
			assert.strictEqual(req.headers.authorization, undefined)
		}
	})

	it("copies a bearer query before removing an existing API key option", async () => {
		const qs = Object.freeze({ api_key: "unused", page: 1 })
		await route4me(key, { promise: true }).Routes.r._makeRequest5({
			method: "POST", path, qs, body: { lat: 0, lng: 0 },
			bearerAuth: true, validationContext: null,
		})
		assert.deepStrictEqual(qs, { api_key: "unused", page: 1 })
		assert.deepStrictEqual(calls[0].req.query, { page: "1" })
		assert.strictEqual(calls[0].req.headers.authorization, "Bearer " + key)
	})
})
