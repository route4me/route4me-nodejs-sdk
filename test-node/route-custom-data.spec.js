"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("single-route V5 custom data", () => {
	const key = "0".repeat(32)
	const baseUrl5 = "https://example.invalid/modules"
	const fields = Object.freeze({ Region: "North & West", Notes: "" })
	let sent
	let status
	let response
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		status = 200
		response = fields
		transport = sinon.stub(https, "request").callsFake(options => {
			const req = new EventEmitter()
			const headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req
			req.end = body => {
				sent = { method: options.method, path: options.path, headers, body }
				process.nextTick(() => {
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status < 400 ? "OK" : "Error"
					res.headers = { "content-type": "application/json" }
					res.req = req
					req.emit("response", res)
					res.end(JSON.stringify(response))
				})
			}
			return req
		})
	})

	afterEach(() => transport.restore())

	it("sends a bodyless GET and delivers the raw dictionary to the callback", done => {
		const client = sdk(key, { baseUrl5 })
		client.Routes.getCustomData("route #1", (err, result) => {
			if (err) return done(err)
			assert.deepStrictEqual(result, fields)
			assert.strictEqual(sent.path, "/modules/api/v5.0/routes/route%20%231/custom-data")
			assert.strictEqual(sent.method, "GET")
			assert.strictEqual(sent.headers.authorization, "Bearer " + key)
			assert.ok(sent.body == null)
			done()
		})
	})

	for (const data of [fields, Object.freeze({})]) {
		it("replaces the complete dictionary with " + JSON.stringify(data), async () => {
			response = data
			const client = sdk(key, { baseUrl5, promise: true })
			const result = await client.Routes.updateCustomData("route-1", data)
			assert.deepStrictEqual(result, data)
			assert.strictEqual(sent.path, "/modules/api/v5.0/routes/route-1/custom-data")
			assert.strictEqual(sent.method, "PUT")
			assert.strictEqual(sent.headers.authorization, "Bearer " + key)
			assert.deepStrictEqual(JSON.parse(sent.body), data)
		})
	}

	it("rejects malformed dictionaries and missing IDs before issuing a request", async () => {
		const routes = sdk(key, { baseUrl5, promise: true }).Routes
		for (const data of [null, [], "bad", { label: 3 }]) {
			await assert.rejects(routes.updateCustomData("route-1", data), sdk.Route4MeValidationError)
		}
		await assert.rejects(routes.getCustomData(" "), sdk.Route4MeValidationError)
		assert.strictEqual(sent, null)
	})

	it("propagates API failures", async () => {
		status = 404
		response = { message: "Route not found" }
		const routes = sdk(key, { baseUrl5, promise: true }).Routes
		await assert.rejects(routes.getCustomData("missing"), sdk.Route4MeApiError)
	})
})
