"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const link = require("../../examples/Routes/link-addresses")
const unlink = require("../../examples/Routes/unlink-addresses")
const pull = require("../../examples/Routes/pull-addresses")

describe("Standalone route address operation examples", () => {
	const addresses = [{ address: "Synthetic location", lat: 0, lng: 0, is_visited: false,
		custom_fields: { code: "0001", missing: null } }]
	const addressesJson = JSON.stringify(addresses)
	const route = { route_id: "target-route", addresses, other_field: false }
	let client
	let captured
	let response
	beforeEach(() => {
		client = new Route4Me("offline-route-example-key", { promise: true })
		captured = null
		response = route
		for (const [register, method] of [["put", "PUT"], ["del", "DELETE"], ["post", "POST"]]) {
			saMock[register]("*", req => {
				captured = req
				captured.method = method
				return { body: response, statusCode: 200, request: { url: req.url } }
			})
		}
	})
	afterEach(() => saMock.clearRoutes())

	for (const optimalPosition of [true, false]) {
		it("links caller-supplied addresses with optimalPosition=" + optimalPosition, async () => {
			const args = ["target-route", addressesJson]
			if (!optimalPosition) args.push("--optimal-position=false")
			assert.deepStrictEqual(await link(client, Object.freeze(args)), route)
			helper.expectRequest(captured, "PUT", client.baseUrl() + "/api.v4/route.php",
				{ route_id: "target-route" }, { optimal_position: optimalPosition, addresses })
		})
	}

	it("unlinks the requested destination and returns boolean success", async () => {
		response = { deleted: true }
		assert.strictEqual(await unlink(client, ["target-route", "17"]), true)
		helper.expectRequest(captured, "DELETE", client.baseUrl() + "/api.v4/address.php",
			{ route_id: "target-route", route_destination_id: "17" }, null)
	})

	for (const predecessor of [undefined, "18"]) {
		it("moves the destination into the target route " + (predecessor ? "after a predecessor" : "without a predecessor"), async () => {
			response = { success: true }
			const args = ["target-route", "17"]
			if (predecessor) args.push(predecessor)
			assert.strictEqual(await pull(client, args), true)
			const body = { to_route_id: "target-route", route_destination_id: 17 }
			if (predecessor) body.after_destination_id = Number(predecessor)
			helper.expectRequest(captured, "POST", client.baseUrl() + "/actions/route/move_route_destination.php",
				{}, body, "multipart/form-data")
		})
	}

	const operations = [
		[link, "linkAddress", ["target-route", addressesJson], route],
		[unlink, "unlinkAddress", ["target-route", "17"], true],
		[pull, "pullAddress", ["target-route", "17", "18"], true],
	]
	for (const [example, method, args, result] of operations) {
		it("waits for " + method + " to complete", async () => {
			let complete
			let settled = false
			const delayed = { Routes: { [method]: () => new Promise(resolve => { complete = resolve }) } }
			const pending = example(delayed, args).then(value => { settled = true; return value })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(result)
			assert.strictEqual(await pending, result)
		})
		it("propagates " + method + " failures", async () => {
			const failure = new Error("Offline route operation failed")
			const rejecting = { Routes: { [method]: () => Promise.reject(failure) } }
			await assert.rejects(example(rejecting, args), error => error === failure)
		})
	}

	for (const [example, args, failed] of [[unlink, ["target-route", "17"], { deleted: false }],
		[pull, ["target-route", "17"], { success: false }]]) {
		it("retains the SDK's false-status error for " + example.name, async () => {
			response = failed
			await assert.rejects(example(client, args), error => error.name === "Route4MeApiError")
		})
	}

	it("requires caller-selected routes and valid link JSON/options before requesting", async () => {
		for (const args of [[], ["  ", addressesJson], ["target-route"], ["target-route", "{"],
			["target-route", "null"], ["target-route", "{}"], ["target-route", "[null]"],
			["target-route", "[[]]"], ["target-route", "[1]"], ["target-route", addressesJson, "false"],
			["target-route", addressesJson, "--optimal-position=false", "extra"]]) {
			await assert.rejects(link(client, args), RangeError)
		}
		assert.strictEqual(captured, null)
	})

	it("rejects missing or invalid unlink IDs and extra arguments before requesting", async () => {
		for (const args of [[], ["  ", "17"], ["target-route"], ["target-route", "0"],
			["target-route", "1.5"], ["target-route", "9007199254740992"], ["target-route", "17", "extra"]]) {
			await assert.rejects(unlink(client, args), RangeError)
		}
		assert.strictEqual(captured, null)
	})

	it("rejects invalid destination or explicit predecessor IDs before moving", async () => {
		for (const args of [[], ["  ", "17"], ["target-route"], ["target-route", "0"],
			["target-route", "17", "0"], ["target-route", "17", ""], ["target-route", "17", "1.5"],
			["target-route", "17", "9007199254740992"], ["target-route", "17", "18", "extra"]]) {
			await assert.rejects(pull(client, args), RangeError)
		}
		assert.strictEqual(captured, null)
	})
})
