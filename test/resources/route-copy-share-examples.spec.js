"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const duplicateRoute = require("../../examples/Routes/duplicate-route")
const mergeRoutes = require("../../examples/Routes/merge-route")
const shareRoute = require("../../examples/Routes/share-routes")

describe("Route copy and share examples", () => {
	const cases = [
		{
			name: "duplicate", example: duplicateRoute, method: "duplicate",
			args: Object.freeze([" source-route "]), expectedArgs: ["source-route"],
			path: "/actions/duplicate_route.php", query: { route_id: "source-route", to: "none" }, body: null,
			response: { success: true, optimization_problem_id: "new-duplicate-optimization" },
			result: "new-duplicate-optimization", failureResponse: { success: false, optimization_problem_id: "" },
			invalid: [[], ["  "], [null], ["source-route", "extra"]],
		},
		{
			name: "merge", example: mergeRoutes, method: "merge",
			args: Object.freeze([" first-route ", "second-route", "third-route"]),
			expectedArgs: [["first-route", "second-route", "third-route"]],
			path: "/actions/merge_routes.php", query: {},
			body: { "0": "first-route", "1": "second-route", "2": "third-route" },
			response: { success: true, optimization_problem_id: "new-merged-optimization" },
			result: "new-merged-optimization", failureResponse: { success: false, optimization_problem_id: "" },
			invalid: [[], ["one-route"], ["one-route,two-routes"], ["one-route", " "], [null, "two-routes"]],
		},
		{
			name: "share", example: shareRoute, method: "share",
			args: Object.freeze([" source-route ", " recipient+dispatch@example.com "]),
			expectedArgs: ["source-route", "recipient+dispatch@example.com"],
			path: "/actions/route/share_route.php", query: { route_id: "source-route", response_format: "json" },
			body: { recipient_email: "recipient+dispatch@example.com" }, contentType: "multipart/form-data",
			response: { status: true }, result: true, failureResponse: { status: false },
			invalid: [[], ["", "recipient@example.com"], ["source-route"], ["source-route", " "],
				["source-route", null], ["source-route", "recipient@example.com", "extra"]],
		},
	]

	afterEach(() => saMock.clearRoutes())

	for (const test of cases) {
		it(test.name + " sends the explicit inputs and returns the SDK result", async () => {
			const client = new Route4Me("offline-route-example-key", { promise: true })
			let captured
			let calls = 0
			saMock.post("*", req => {
				calls++
				captured = req
				captured.method = "POST"
				return { body: test.response, statusCode: 200, request: { url: req.url } }
			})
			assert.strictEqual(await test.example(client, test.args), test.result)
			assert.strictEqual(calls, 1)
			helper.expectRequest(captured, "POST", client.baseUrl() + test.path,
				test.query, test.body, test.contentType)
		})

		it(test.name + " waits for completion before returning", async () => {
			let complete
			let settled = false
			const client = { Routes: { [test.method]: (...args) => {
				assert.deepStrictEqual(args, test.expectedArgs)
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = test.example(client, test.args).then(result => { settled = true; return result })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(test.result)
			assert.strictEqual(await pending, test.result)
		})

		it(test.name + " preserves a failure received after the request starts", async () => {
			const failure = new Error("The offline request failed")
			let fail
			const client = { Routes: { [test.method]: () => new Promise((resolve, reject) => { fail = reject }) } }
			const pending = test.example(client, test.args)
			const rejected = assert.rejects(pending, error => error === failure)
			await Promise.resolve()
			fail(failure)
			await rejected
		})

		it(test.name + " propagates the SDK rejection of an unsuccessful response", async () => {
			const client = new Route4Me("offline-route-example-key", { promise: true })
			let calls = 0
			saMock.post("*", req => {
				calls++
				return { body: test.failureResponse, statusCode: 200, request: { url: req.url } }
			})
			await assert.rejects(test.example(client, test.args), { name: "Route4MeApiError" })
			assert.strictEqual(calls, 1)
		})

		it(test.name + " rejects missing or invalid arguments before requesting", async () => {
			for (const args of test.invalid) {
				await assert.rejects(test.example({}, args), RangeError)
			}
		})
	}
})
