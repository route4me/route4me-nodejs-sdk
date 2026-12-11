"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const Route4Me = require("../..")
const helper = require("../helper")
const reoptimize = require("../../examples/Optimizations/re-optimization")

describe("reoptimization example", () => {
	const id = "example-optimization"
	const body = {
		addresses: [{ route_destination_id: 17, time: 0 }, { route_destination_id: 18, time: 300 }],
		parameters: { route_name: "Example optimization" },
	}
	const args = Object.freeze([id, JSON.stringify(body)])

	afterEach(() => saMock.clearRoutes())

	it("updates the specified optimization with the full address body and requests reoptimization", async () => {
		const client = new Route4Me("offline-reoptimization-key", { promise: true })
		const response = { optimization_problem_id: id, routes: [], metadata: { changed: true } }
		let captured
		let calls = 0
		saMock.put("*", req => {
			calls += 1
			captured = req
			captured.method = "PUT"
			return { body: response }
		})
		assert.deepStrictEqual(await reoptimize(client, args), response)
		assert.strictEqual(calls, 1)
		helper.expectRequest(captured, "PUT", client.baseUrl() + "/api.v4/optimization_problem.php", {
			optimization_problem_id: id, reoptimize: "1",
		}, body)
	})

	it("waits for the update to finish", async () => {
		let complete
		const delayed = new Promise(resolve => { complete = resolve })
		const client = { Optimizations: { update: () => delayed } }
		let settled = false
		const pending = reoptimize(client, args).then(result => {
			settled = true
			return result
		})
		await Promise.resolve()
		assert.strictEqual(settled, false)
		const response = { routes: [], status: true }
		complete(response)
		assert.strictEqual(await pending, response)
	})

	it("propagates the original update failure", async () => {
		const failure = new Error("Update failed")
		const client = { Optimizations: { update: () => Promise.reject(failure) } }
		await assert.rejects(reoptimize(client, args), error => error === failure)
	})

	it("rejects invalid arguments before starting an update", async () => {
		const invalid = [
			[], [id], [" ", args[1]], [id, "{"], [id, "null"], [id, "{}"], [id, "[]"],
			[id, '{"addresses":[]}'], [id, '{"addresses":{}}'], [id, '{"addresses":[null]}'],
			[id, '{"addresses":[{}]}'], [id, '{"addresses":["stop"]}'], [id, '{"addresses":[[]]}'],
			[id, args[1], "extra"],
		]
		for (const inputs of invalid) await assert.rejects(reoptimize({}, inputs), RangeError)
	})
})
