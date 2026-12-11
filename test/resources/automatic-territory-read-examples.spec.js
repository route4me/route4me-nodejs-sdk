"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getJobStatus = require("../../examples/AutomaticTerritories/getJobStatus")
const getJobResult = require("../../examples/AutomaticTerritories/getJobResult")

describe("Standalone automatic territory job reads", () => {
	const jobId = "00000000000000000000000000000001"
	const args = Object.freeze([" " + jobId + " "])
	const response = { job_id: jobId, extra: { missing: null, count: 0, active: false }, data: ["unchanged"] }
	const operations = [
		{ operation: getJobStatus, method: "getJobStatus", path: "status", context: "AutomaticTerritories.ResponseStatus" },
		{ operation: getJobResult, method: "getJobResult", path: "result", context: "AutomaticTerritories.ResponseJob" },
	]
	let captured
	let requests
	let reply

	function makeClient(options) {
		return new Route4Me("offline-territory-job-key", Object.assign({ promise: true }, options))
	}

	beforeEach(() => {
		captured = undefined
		requests = 0
		reply = { body: response }
		saMock.clearRoutes()
		saMock.get("*", req => {
			captured = req
			captured.method = "GET"
			requests += 1
			return Object.assign({ statusCode: 200, request: { url: req.url } }, reply)
		})
		for (const method of ["post", "put", "del"]) {
			saMock[method]("*", () => assert.fail("Reading an existing job must not create or change a job"))
		}
	})

	afterEach(() => saMock.clearRoutes())

	for (const { operation, method, path, context } of operations) {
		it(method + " sends one V5 GET and preserves the entire response", async () => {
			const client = makeClient()
			assert.deepStrictEqual(await operation(client, args), response)
			helper.expectRequest(captured, "GET",
				client.baseUrl5() + "/api/v5.0/automatic-territories/job-tracker/" + path + "/" + jobId, {}, null)
			assert.strictEqual(captured.query.api_key, "offline-territory-job-key")
			assert.strictEqual(captured.headers.authorization, undefined)
			assert.deepStrictEqual(args, [" " + jobId + " "])
			assert.strictEqual(requests, 1)
		})

		it(method + " encodes the ID as one path segment and honors the custom V5 base", async () => {
			const client = makeClient({ baseUrl5: "https://example.invalid/modules" })
			assert.deepStrictEqual(await operation(client, ["job/part?tag=a#fragment"]), response)
			helper.expectRequest(captured, "GET",
				"https://example.invalid/modules/api/v5.0/automatic-territories/job-tracker/" + path
				+ "/job%2Fpart%3Ftag%3Da%23fragment", {}, null)
			assert.strictEqual(requests, 1)
		})

		it(method + " preserves the SDK validator context and result", async () => {
			const transformed = { accepted: response, custom: true }
			let validations = 0
			const client = makeClient({ validate: (body, actualContext) => {
				validations += 1
				assert.deepStrictEqual(body, response)
				assert.strictEqual(actualContext, context)
				return transformed
			} })
			assert.strictEqual(await operation(client, args), transformed)
			assert.strictEqual(validations, 1)
			assert.strictEqual(requests, 1)
		})

		it(method + " waits for the requested read to settle", async () => {
			let complete
			let settled = false
			const client = { AutomaticTerritories: { [method]: actualId => {
				assert.strictEqual(actualId, jobId)
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = operation(client, args).then(result => { settled = true; return result })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(response)
			assert.strictEqual(await pending, response)
		})

		it(method + " preserves a delayed request rejection", async () => {
			const failure = new Error("The synthetic job request failed")
			let fail
			const client = { AutomaticTerritories: { [method]: () => new Promise((resolve, reject) => { fail = reject }) } }
			const rejected = assert.rejects(operation(client, args), error => error === failure)
			await Promise.resolve()
			fail(failure)
			await rejected
		})

		it(method + " propagates an SDK HTTP failure", async () => {
			reply = { status: 503, statusCode: 503, body: { error: "Synthetic job failure" } }
			await assert.rejects(operation(makeClient(), args), error => error instanceof Route4Me.Route4MeApiError)
			assert.strictEqual(requests, 1)
		})

		it(method + " rejects missing or invalid arguments before accessing the SDK", async () => {
			for (const inputs of [undefined, [], [""], [" "], [123], [null], [jobId, "extra"]]) {
				await assert.rejects(operation({}, inputs), RangeError)
			}
			assert.strictEqual(requests, 0)
		})
	}
})
