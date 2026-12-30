"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const Route4Me = require("../..")
const createWithCallback = require("../../examples/Optimizations/optimization-with-callback-url")

describe("optimization callback example", () => {
	const callbackUrl = "https://example.test/optimization-finished?case=sample"
	const env = { ROUTE4ME_OPTIMIZATION_CALLBACK_URL: callbackUrl }

	afterEach(() => saMock.clearRoutes())

	it("passes the callback in the optimization creation body and returns the complete response", async () => {
		const client = new Route4Me("offline-example", { promise: true })
		const response = { optimization_problem_id: "example", routes: [], state: 0 }
		let calls = 0
		let captured
		saMock.post("*", req => {
			calls += 1
			captured = req
			return { body: response }
		})
		assert.deepStrictEqual(await createWithCallback(client, [], env), response)
		assert.strictEqual(calls, 1)
		assert.strictEqual(captured.url, client.baseUrl() + "/api.v4/optimization_problem.php")
		assert.strictEqual(captured.query.redirect, "0")
		assert.strictEqual(captured.query.optimized_callback_url, callbackUrl)
		assert.strictEqual(captured.body.optimized_callback_url, undefined)
		assert.deepStrictEqual(captured.body.addresses.map(address => address.sequence_no), [1, 2])
		assert.strictEqual(captured.body.parameters.route_time, 21600)
	})

	it("waits for the creation request and propagates its rejection", async () => {
		let rejectRequest
		const client = { Optimizations: { create: () => new Promise((resolve, reject) => { rejectRequest = reject }) } }
		const error = new Error("Synthetic creation failure")
		const pending = assert.rejects(createWithCallback(client, [], env), actual => actual === error)
		await Promise.resolve()
		rejectRequest(error)
		await pending
	})

	it("rejects missing or invalid callback settings before sending a request", async () => {
		for (const value of [undefined, "", "/relative", "file:///callback", "https://user@example.test/hook"]) {
			await assert.rejects(createWithCallback({}, [], { ROUTE4ME_OPTIMIZATION_CALLBACK_URL: value }), RangeError)
		}
		await assert.rejects(createWithCallback({}, ["extra"], env), RangeError)
	})
})
