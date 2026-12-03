"use strict"

const assert = require("assert")
const destination = require("../../examples/Routes/get-destination")
const notes = require("../../examples/Routes/get-destination-notes")
const tracking = require("../../examples/Tracking/get-route-tracking-data")
const points = require("../../examples/Routes/get-path-points")
const directions = require("../../examples/Routes/get-directions")
const list = require("../../examples/Routes/list-routes")
const remove = require("../../examples/Routes/remove-routes")

describe("Route and destination examples", () => {
	const address = { route_destination_id: 42, address: "Office", notes: [{ contents: "Lobby", activity_type: "dropoff" }] }
	const route = { addresses: [address], tracking_history: [{ lat: 0 }], directions: ["Turn left"] }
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
