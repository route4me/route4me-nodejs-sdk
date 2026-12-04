"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const resequence = require("../../examples/Routes/resequence-route")
const optimize = require("../../examples/Routes/optimize-route")
const optimizeAlias = require("../../examples/Routes/resequence-reoptimize-route")
const reoptimize = require("../../examples/Routes/route-reoptimization")
const remaining = require("../../examples/Routes/route-reoptimization-remainig-stop")

describe("Standalone route-changing examples", () => {
	const route = { route_id: "synthetic-route", addresses: [{ route_destination_id: 17, sequence_no: 1 }],
		parameters: { route_name: "Synthetic route" }, extra: { enabled: false, value: null } }
	let client
	let captured
	let response
	beforeEach(() => {
		client = new Route4Me("offline-route-example-key", { promise: true })
		captured = null
		response = route
		saMock.put("*", req => {
			captured = req
			captured.method = "PUT"
			return { body: response, statusCode: 200, request: { url: req.url } }
		})
	})
	afterEach(() => saMock.clearRoutes())

	function expectRequest(query, body) {
		helper.expectRequest(captured, "PUT", client.baseUrl() + "/api.v4/route.php", query, body)
	}

	it("sends only the requested destination positions and preserves the route response", async () => {
		const args = Object.freeze(["synthetic-route", "002:3", "17:1"])
		assert.deepStrictEqual(await resequence(client, args), route)
		expectRequest({ route_id: "synthetic-route" }, { addresses: [
			{ route_destination_id: 2, sequence_no: 3 }, { route_destination_id: 17, sequence_no: 1 },
		] })
	})

	for (const criteria of ["Distance", "Time", "TimeWithTraffic", "NoneOptimize"]) {
		it("passes the " + criteria + " criterion unchanged and returns boolean success", async () => {
			response = { status: true }
			assert.strictEqual(await optimize(client, ["synthetic-route", criteria]), true)
			expectRequest({ route_id: "synthetic-route" }, { disable_optimization: "0", optimize: criteria })
		})
	}

	it("shares one operation across both criterion-based filenames", () => {
		assert.strictEqual(optimizeAlias, optimize)
	})

	it("preserves a failed optimization status as an SDK error", async () => {
		response = { status: false }
		await assert.rejects(optimize(client, ["synthetic-route", "Distance"]), error => error.name === "Route4MeApiError")
	})

	it("reoptimizes the route without adding a remaining-stop flag", async () => {
		assert.deepStrictEqual(await reoptimize(client, ["synthetic-route"]), route)
		expectRequest({ route_id: "synthetic-route", reoptimize: "true" }, {})
	})

	it("uses the existing remaining-stop reoptimization request", async () => {
		assert.deepStrictEqual(await remaining(client, ["synthetic-route"]), route)
		expectRequest({ route_id: "synthetic-route", reoptimize: "true", remaining: "true" }, {})
	})

	const operations = [
		[resequence, "resequence", ["synthetic-route", "17:1"], route],
		[optimize, "optimize", ["synthetic-route", "Distance"], true],
		[reoptimize, "reoptimization", ["synthetic-route"], route],
		[remaining, "reoptimizationRemainigStop", ["synthetic-route"], route],
	]
	for (const [example, method, args, result] of operations) {
		it("waits for " + method + " before completing", async () => {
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
			const failure = new Error("Offline operation failed")
			const rejecting = { Routes: { [method]: () => Promise.reject(failure) } }
			await assert.rejects(example(rejecting, args), error => error === failure)
		})
	}

	it("rejects missing route IDs before sending", async () => {
		for (const [example] of operations) {
			await assert.rejects(example(client, []), RangeError)
			await assert.rejects(example(client, ["  "]), RangeError)
		}
		assert.strictEqual(captured, null)
	})

	it("rejects invalid and duplicate destination or position pairs before sending", async () => {
		const badPairs = [[], ["17"], ["17:1:2"], ["0:1"], ["-1:1"], ["1.5:1"],
			["9007199254740992:1"], ["17:0"], ["17:-1"], ["17:1.5"], ["17:1e2"],
			["17:9007199254740992"], ["17:"], [":1"], [null], ["17:1", "17:2"],
			["017:1", "17:2"], ["17:1", "18:1"], ["17:01", "18:1"]]
		for (const pairs of badPairs) {
			await assert.rejects(resequence(client, ["synthetic-route", ...pairs]), RangeError)
		}
		assert.strictEqual(captured, null)
	})

	it("requires an exact criterion and rejects extra arguments", async () => {
		for (const args of [["synthetic-route"], ["synthetic-route", "distance"], ["synthetic-route", "Other"],
			["synthetic-route", "Distance", "extra"]]) {
			await assert.rejects(optimize(client, args), RangeError)
		}
		await assert.rejects(reoptimize(client, ["synthetic-route", "extra"]), RangeError)
		await assert.rejects(remaining(client, ["synthetic-route", "extra"]), RangeError)
		assert.strictEqual(captured, null)
	})
})
