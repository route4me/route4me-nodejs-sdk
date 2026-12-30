"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const createOptimization = require("../../examples/Optimizations/create-an-optimization")
const createAdvancedOptimization = require("../../examples/Optimizations/create-an-optimization-advanced-constraints")

describe("Standalone optimization creation examples", () => {
	const basicPayload = {
		addresses: [
			{ lng: -85.786514, lat: 38.202496, is_depot: false, time: 300, sequence_no: 2,
				address: "1407 MCCOY, Louisville, KY, 40215" },
			{ lng: -85.774864, lat: 38.178844, is_depot: false, time: 300, sequence_no: 3,
				address: "4805 BELLEVUE AVE, Louisville, KY, 40215" },
			{ lng: -85.821121, lat: 38.248684, is_depot: false, time: 300, sequence_no: 4,
				address: "730 CECIL AVENUE, Louisville, KY, 40211" },
			{ lng: -85.800034, lat: 38.251923, is_depot: false, time: 300, sequence_no: 5,
				address: "650 SOUTH 29TH ST UNIT 315, Louisville, KY, 40211" },
			{ lng: -85.824638, lat: 38.176067, is_depot: false, time: 300, sequence_no: 6,
				address: "4629 HILLSIDE DRIVE, Louisville, KY, 40216" },
			{ lng: -85.775558, lat: 38.179806, is_depot: false, time: 300, sequence_no: 7,
				address: "4738 BELLEVUE AVE, Louisville, KY, 40215" },
		],
		parameters: {
			algorithm_type: 1, device_type: "web", distance_unit: "mi", optimize: "Distance",
			route_max_duration: 86400, route_time: 0, store_route: "true", travel_mode: "Driving",
			vehicle_capacity: 1, vehicle_max_distance_mi: 10000,
		},
	}
	const advancedPayload = {
		parameters: {
			algorithm_type: 9, store_route: false, rt: true, parts: 3, route_name: "Driver Shift Example",
			route_time: 0, optimize: "Distance", distance_unit: "mi", device_type: "web", travel_mode: "Driving",
			vehicle_capacity: 100, vehicle_max_distance_mi: 10000, route_max_duration: 86400,
			advanced_constraints: [
				{ max_cargo_volume: 0, max_capacity: 200, members_count: 2,
					available_time_windows: [[25200, 75000]], tags: ["TAG001", "TAG002"] },
				{ max_cargo_volume: 0, max_capacity: 500, members_count: 3,
					available_time_windows: [[45200, 55000], [62000, 85000]], tags: ["TAG003"] },
			],
		},
		addresses: [
			{ address: "1407 MCCOY, Louisville, KY, 40215", lat: 38.202496, lng: -85.786514,
				time: 300, tags: ["TAG001", "TAG002"] },
			{ address: "730 CECIL AVENUE, Louisville, KY, 40211", lat: 38.248684, lng: -85.821121,
				time: 300, tags: ["TAG001", "TAG002"] },
			{ address: "4629 HILLSIDE DRIVE, Louisville, KY, 40216", lat: 38.176067, lng: -85.824638,
				time: 300, tags: ["TAG003"], time_window_start: 41348, time_window_end: 42261 },
		],
		depots: [{ address: "1604 PARKRIDGE PKWY, Louisville, KY, 40214", is_depot: true,
			lat: 38.141598, lng: -85.793846, time: 300 }],
	}
	const response = {
		optimization_problem_id: "synthetic-optimization", state: 4,
		routes: [{ route_id: "synthetic-route", addresses: [] }],
		metadata: { pending: false, count: 0, missing: null },
	}
	const operations = [
		{ operation: createOptimization, method: "create", expected: [basicPayload, false], payload: basicPayload },
		{ operation: createAdvancedOptimization, method: "createWithAdvancedConstraints",
			expected: [advancedPayload], payload: advancedPayload },
	]
	let captured
	let requests
	let reply

	beforeEach(() => {
		captured = undefined
		requests = 0
		reply = { body: response }
		saMock.clearRoutes()
		saMock.post("*", req => {
			captured = req
			captured.method = "POST"
			requests += 1
			return Object.assign({ statusCode: 200, request: { url: req.url } }, reply)
		})
	})
	afterEach(() => saMock.clearRoutes())

	for (const { operation, method, expected, payload } of operations) {
		it(operation.name + " sends its complete sample payload and returns the full SDK response", async () => {
			let validations = 0
			const client = new Route4Me("offline-create-optimization-key", {
				promise: true,
				validate: (body, context) => {
					validations += 1
					assert.strictEqual(context, "Optimizations.Response")
					return body
				},
			})
			assert.deepStrictEqual(await operation(client, Object.freeze([])), response)
			helper.expectRequest(captured, "POST", client.baseUrl() + "/api.v4/optimization_problem.php",
				{ redirect: "0" }, payload)
			assert.strictEqual(requests, 1)
			assert.strictEqual(validations, 1)
		})

		it(operation.name + " remains pending until its SDK request completes", async () => {
			let complete
			let settled = false
			const client = { Optimizations: { [method]: (...actual) => {
				assert.deepStrictEqual(actual, expected)
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = operation(client).then(result => { settled = true; return result })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(response)
			assert.strictEqual(await pending, response)
		})

		it(operation.name + " propagates the original SDK rejection", async () => {
			const failure = new Error("Synthetic optimization request failure")
			const client = { Optimizations: { [method]: () => Promise.reject(failure) } }
			await assert.rejects(operation(client), error => error === failure)
		})

		it(operation.name + " propagates a failed mocked HTTP request", async () => {
			reply = { status: 503, statusCode: 503, body: { error: "Synthetic unavailable response" } }
			const client = new Route4Me("offline-create-optimization-key", { promise: true })
			await assert.rejects(operation(client), error => error instanceof Route4Me.Route4MeApiError)
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " rejects unexpected arguments before accessing the SDK", async () => {
			await assert.rejects(operation({}, ["extra"]), RangeError)
			assert.strictEqual(requests, 0)
		})
	}
})
