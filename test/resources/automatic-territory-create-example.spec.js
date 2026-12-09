"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const createJob = require("../../examples/AutomaticTerritories/create-job")

describe("Standalone automatic territory job creation example", () => {
	const addresses = [
		{ id: "1", lat: 39.86374, lng: -86.199121 },
		{ id: "2", lat: 39.792024, lng: -86.221094 },
		{ id: "3", lat: 39.728683, lng: -86.210107 },
		{ id: "4", lat: 39.787803, lng: -84.254541 },
		{ id: "5", lat: 39.728683, lng: -84.254541 },
		{ id: "6", lat: 39.762472, lng: -84.117212 },
	]
	const response = { job_id: "synthetic-job", extra: { count: 0, missing: null, active: false } }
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
		saMock.get("*", () => assert.fail("Creating a job must not start polling"))
	})

	afterEach(() => saMock.clearRoutes())

	it("posts the complete original sample once and preserves the full result", async () => {
		let validations = 0
		const client = new Route4Me("offline-create-territory-key", { promise: true, validate: (body, context) => {
			validations += 1
			assert.strictEqual(context, "AutomaticTerritories.JobID")
			return body
		} })
		assert.deepStrictEqual(await createJob(client, Object.freeze([])), response)
		helper.expectRequest(captured, "POST", client.baseUrl5() + "/api/v5.0/automatic-territories", {}, {
			addresses, mode: 0, params: [],
		})
		assert.strictEqual(requests, 1)
		assert.strictEqual(validations, 1)
	})

	it("waits for job creation before returning the complete response", async () => {
		let complete
		let settled = false
		const client = { AutomaticTerritories: { createJob: (...actual) => {
			assert.deepStrictEqual(actual, [addresses, 0, []])
			return new Promise(resolve => { complete = resolve })
		} } }
		const pending = createJob(client).then(result => { settled = true; return result })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		complete(response)
		assert.strictEqual(await pending, response)
	})

	it("preserves a delayed creation failure", async () => {
		const failure = new Error("The synthetic job creation failed")
		let fail
		const client = { AutomaticTerritories: { createJob: () => new Promise((resolve, reject) => { fail = reject }) } }
		const rejected = assert.rejects(createJob(client), error => error === failure)
		await Promise.resolve()
		fail(failure)
		await rejected
	})

	it("propagates the SDK HTTP failure", async () => {
		reply = { status: 503, statusCode: 503, body: { error: "Synthetic creation failure" } }
		const client = new Route4Me("offline-create-territory-key", { promise: true })
		await assert.rejects(createJob(client), error => error instanceof Route4Me.Route4MeApiError)
		assert.strictEqual(requests, 1)
	})

	it("rejects unexpected arguments before accessing the SDK", async () => {
		await assert.rejects(createJob({}, ["extra"]), RangeError)
		assert.strictEqual(requests, 0)
	})
})
