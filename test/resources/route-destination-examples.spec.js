"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getRoute = require("../../examples/Routes/get-a-route")
const getRoutesFromDateRange = require("../../examples/Routes/get-routes-from-date-range")
const searchRoutes = require("../../examples/Routes/search-routes-for-text")
const updateRoute = require("../../examples/Routes/update-a-route")
const updateDestination = require("../../examples/Routes/update-route-destination")
const updateDestinationCustomFields = require("../../examples/Routes/update-route-custom-data")
const destination = require("../../examples/Routes/get-destination")
const notes = require("../../examples/Routes/get-destination-notes")
const tracking = require("../../examples/Tracking/get-route-tracking-data")
const points = require("../../examples/Routes/get-path-points")
const directions = require("../../examples/Routes/get-directions")
const list = require("../../examples/Routes/list-routes")
const remove = require("../../examples/Routes/remove-routes")

describe("Route and destination examples", () => {
	it("encodes multiple deletion IDs as a single comma-separated URL parameter", async () => {
		const https = require("https")
		const { EventEmitter } = require("events")
		const sinon = require("sinon")
		const { Route4Me } = require("../../dist")
		const client = new Route4Me("offline-example", { promise: true })
		const stopped = new Error("Stop before sending the request")
		let target
		const transport = sinon.stub(https, "request").callsFake(options => {
			target = options
			const request = new EventEmitter()
			const headers = {}
			request.setNoDelay = () => request
			request.setHeader = (key, value) => { headers[key.toLowerCase()] = value }
			request.getHeader = key => headers[key.toLowerCase()]
			request.abort = () => request
			request.end = () => process.nextTick(() => request.emit("error", stopped))
			return request
		})
		try {
			await assert.rejects(remove(client, ["one", "two"]), err => err.innerError === stopped)
			assert.strictEqual(target.method, "DELETE")
			const url = new URL(target.path, client.baseUrl())
			assert.strictEqual(url.pathname, "/api.v4/route.php")
			assert.deepStrictEqual(url.searchParams.getAll("route_id"), ["one,two"])
		} finally {
			transport.restore()
		}
	})

	const address = { route_destination_id: 42, address: "Office", notes: [{ contents: "Lobby", activity_type: "dropoff" }] }
	const route = { addresses: [address], tracking_history: [{ lat: 0 }], directions: ["Turn left"] }
	describe("standalone route read", () => {
		const fullRoute = {
			route_id: "synthetic-route",
			parameters: { route_name: "Synthetic route", route_time: 0 },
			path: "_p~iF~ps|U_ulLnnqC_mqNvxq`@",
			addresses: [{ route_destination_id: 17, path_to_next: "encoded-next-path", is_visited: false }],
			custom_data: { missing: null, code: "0001" },
		}
		afterEach(() => saMock.clearRoutes())

		for (const compressed of [false, true]) {
			const args = Object.freeze(compressed ? ["synthetic-route", "--compressed"] : ["synthetic-route"])
			const mode = compressed ? "compressed" : "ordinary"
			it("requests and preserves the full " + mode + " route", async () => {
				const client = new Route4Me("offline-route-example-key", { promise: true })
				let captured
				saMock.get("*", req => {
					captured = req
					captured.method = "GET"
					return { body: fullRoute }
				})
				assert.deepStrictEqual(await getRoute(client, args), fullRoute)
				const query = { route_id: "synthetic-route" }
				if (compressed) {
					query.route_path_output = "Points"
					query.compress_path_points = "1"
				}
				helper.expectRequest(captured, "GET", client.baseUrl() + "/api.v4/route.php", query, null)
			})

			it("waits for the " + mode + " read to complete", async () => {
				let complete
				let settled = false
				const client = { Routes: { get: () => new Promise(resolve => { complete = resolve }) } }
				const pending = getRoute(client, args).then(result => { settled = true; return result })
				await Promise.resolve()
				assert.strictEqual(settled, false)
				complete(fullRoute)
				assert.strictEqual(await pending, fullRoute)
			})

			it("preserves " + mode + " read failures", async () => {
				const failure = new Error("Offline route read failed")
				const client = { Routes: { get: () => Promise.reject(failure) } }
				await assert.rejects(getRoute(client, args), error => error === failure)
			})
		}

		it("rejects missing IDs, unknown flags and extra arguments before requesting", async () => {
			const client = { Routes: { get: () => { throw new Error("Unexpected request") } } }
			for (const args of [[], ["  "], ["--compressed"], ["--unknown"], ["synthetic-route", "--unknown"],
				["synthetic-route", "--compressed", "extra"]]) {
				await assert.rejects(getRoute(client, args), RangeError)
			}
		})
	})

	describe("route date and text filters", () => {
		const cases = [
			{
				name: "sends both date bounds, including a leap day",
				example: getRoutesFromDateRange, args: ["2024-02-29", "2024-03-01"],
				query: { start_date: "2024-02-29", end_date: "2024-03-01", offset: "0", limit: "10" },
			},
			{
				name: "sends the complete search phrase",
				example: searchRoutes, args: ["Depot & Main"], query: { query: "Depot & Main" },
			},
		]
		afterEach(() => saMock.clearRoutes())
		for (const { name, example, args, query } of cases) {
			it(name, async () => {
				const client = new Route4Me("offline-route-example-key", { promise: true })
				const routes = [{ route_id: "0001", other_field: false }]
				let captured
				saMock.get("*", req => {
					captured = req
					captured.method = "GET"
					return { body: routes }
				})
				assert.deepStrictEqual(await example(client, args), routes)
				helper.expectRequest(captured, "GET", client.baseUrl() + "/api.v4/route.php", query, null)
			})
		}

		it("rejects invalid dates and search arguments before sending a request", async () => {
			const client = {}
			for (const args of [[], ["2024-01-01"], ["2023-02-29", "2023-03-01"],
				["2024-02-01", "2024-01-31"], ["2024-01-01", "2024-01-02", "extra"]]) {
				await assert.rejects(getRoutesFromDateRange(client, args), RangeError)
			}
			for (const args of [[], ["  "], ["two", "words"]]) {
				await assert.rejects(searchRoutes(client, args), RangeError)
			}
		})

		it("propagates failures from both filtered reads", async () => {
			const failure = new Error("Reading the routes failed")
			const reject = async () => { throw failure }
			const client = { Routes: { list: reject, search: reject } }
			await assert.rejects(getRoutesFromDateRange(client, ["2024-01-01", "2024-01-31"]), err => err === failure)
			await assert.rejects(searchRoutes(client, ["Main"]), err => err === failure)
		})
	})

	describe("updating route parameters", () => {
		afterEach(() => saMock.clearRoutes())

		it("renames the route with only the supplied parameters and returns the route", async () => {
			const client = new Route4Me("offline-route-example-key", { promise: true })
			const route = { route_id: "my-route", parameters: { route_name: "Afternoon deliveries" } }
			let captured
			saMock.put("*", req => {
				captured = req
				captured.method = "PUT"
				return { body: route }
			})
			assert.deepStrictEqual(await updateRoute(client, ["my-route", JSON.stringify(route.parameters)]), route)
			helper.expectRequest(captured, "PUT", client.baseUrl() + "/api.v4/route.php",
				{ route_id: "my-route" }, { parameters: route.parameters })
		})

		it("passes all explicitly supplied parameters through and propagates update failures", async () => {
			const failure = new Error("The route update failed")
			const parameters = { route_name: "Afternoon deliveries", optimize: "Distance", route_max_duration: "82400" }
			const client = { Routes: { update: async (id, body) => {
				assert.strictEqual(id, "my-route")
				assert.deepStrictEqual(body, { parameters })
				throw failure
			} } }
			await assert.rejects(updateRoute(client, ["my-route", JSON.stringify(parameters)]), err => err === failure)
		})

		it("rejects missing IDs and invalid parameter objects before an update", async () => {
			const client = {}
			for (const args of [[], ["", "{}"], ["my-route"], ["my-route", "{"], ["my-route", "null"],
				["my-route", "[]"], ["my-route", "{}"], ["my-route", '{"route_name":"Name"}', "extra"]]) {
				await assert.rejects(updateRoute(client, args), RangeError)
			}
		})
	})

	describe("updating a route destination", () => {
		const id = "my-route"
		const destinationId = "42"
		const fields = { gate_code: "0012" }
		const attributes = { alias: "Rear gate", is_departed: false, custom_fields: fields }
		const updatedAddress = { route_destination_id: 42, alias: "Rear gate", is_departed: false, custom_fields: fields }
		const examples = [
			{ example: updateDestination, input: attributes, body: attributes },
			{ example: updateDestinationCustomFields, input: fields, body: { custom_fields: fields } },
		]
		afterEach(() => saMock.clearRoutes())

		for (const { example, input, body } of examples) {
			it(example.name + " targets the address and returns the updated destination", async () => {
				const client = new Route4Me("offline-route-example-key", { promise: true })
				let captured
				saMock.put("*", req => {
					captured = req
					captured.method = "PUT"
					return { body: updatedAddress }
				})
				assert.deepStrictEqual(await example(client, [id, destinationId, JSON.stringify(input)]), updatedAddress)
				helper.expectRequest(captured, "PUT", client.baseUrl() + "/api.v4/address.php",
					{ route_id: id, route_destination_id: destinationId }, body)
			})

			it(example.name + " propagates a failed update", async () => {
				const failure = new Error("Updating the destination failed")
				const client = { Addresses: { updateCustomData: async () => { throw failure } } }
				await assert.rejects(example(client, [id, destinationId, JSON.stringify(input)]), err => err === failure)
			})

			it(example.name + " rejects invalid identifiers and input before the request", async () => {
				for (const args of [["", destinationId, "{}"], [id, "not-a-destination", '{"a":1}'],
					[id, destinationId], [id, destinationId, "{"], [id, destinationId, "[]"],
					[id, destinationId, "{}"], [id, destinationId, '{"a":1}', "extra"]]) {
					await assert.rejects(example({}, args), RangeError)
				}
			})
		}
	})

	const tests = [
		[destination, ["route", "42"], "Addresses", "get", [42, "route"], address, { id: 42, address: "Office" }],
		[notes, ["route", "42"], "Addresses", "get", [42, "route", { includeNotes: true }], address, address.notes],
		[tracking, ["route"], "Routes", "get", ["route", { includeTracking: true }], route, route.tracking_history],
		[points, ["route"], "Routes", "get", ["route", { includeRoutePath: true }],
			{ addresses: [{ route_destination_id: 1, path_to_next: [{ lat: 0, lng: 0 }] }, address] },
			[{ destinationId: 1, points: [{ lat: 0, lng: 0 }] }, { destinationId: 42, points: [] }]],
		[directions, ["route"], "Routes", "get", ["route", { includeDirections: true }], route, route.directions],
		[list, [], "Routes", "list", [{ limit: 10, offset: 0 }], [{ route_id: "route" }], ["route"]],
		[remove, ["one", "two"], "Routes", "remove", [["one", "two"]], {}, "Route deletion request completed."],
	]

	for (const [example, inputs, resource, method, expected, response, output] of tests) {
		it(example.name + " calls the SDK with the requested options", async () => {
			const client = { [resource]: { [method]: async (...args) => {
				assert.deepStrictEqual(args, expected)
				return response
			} } }
			assert.deepStrictEqual(await example(client, inputs), output)
		})
	}

	it("rejects missing route IDs and invalid destination IDs before sending a request", async () => {
		const client = { Routes: {}, Addresses: {} }
		await assert.rejects(directions(client, []), RangeError)
		await assert.rejects(destination(client, ["route", "0"]), RangeError)
		await assert.rejects(notes(client, ["route", "1.5"]), RangeError)
		await assert.rejects(remove(client, []), RangeError)
		await assert.rejects(remove(client, ["one", "  "]), RangeError)
	})

	it("preserves deletion failures", async () => {
		const failure = new Error("The deletion failed")
		const client = { Routes: { remove: async () => { throw failure } } }
		await assert.rejects(remove(client, ["one"]), err => err === failure)
	})
})
