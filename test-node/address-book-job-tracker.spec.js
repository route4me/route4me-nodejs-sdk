"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))
const { readJobStatus, readJobResult } = require("../examples/AddressBook/job-tracker")

describe("AddressBookV5 contact job tracker", () => {
	const key = "1".repeat(32)
	let transport, sent, statusCode, body

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		statusCode = 200
		transport = sinon.stub(https, "request").callsFake(options => {
			const req = new EventEmitter()
			const headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req
			req.end = bytes => {
				sent = { options, headers, bytes }
				process.nextTick(() => {
					const res = new PassThrough()
					res.req = req
					res.statusCode = statusCode
					res.headers = { "content-type": "application/json" }
					req.emit("response", res)
					res.end(JSON.stringify(body))
				})
			}
			return req
		})
	})
	afterEach(() => transport.restore())

	for (const [operation, method, example] of [
		["status", "getContactsJobStatus", readJobStatus],
		["result", "getContactsJobResult", readJobResult],
	]) {
		for (const promise of [false, true]) {
			it(`reads the complete ${operation} reply in ${promise ? "promise" : "callback"} mode`, async () => {
				const client = sdk(key, promise ? { promise } : { baseUrl5: "https://example.invalid/service" })
				const jobId = "batch/é ?#"
				body = operation === "status" ? { status: "pending", progress: 0 } : { data: [], completed: true }
				const reply = promise ? await example(client, jobId) : await new Promise((resolve, reject) => {
					client.AddressBookV5[method](jobId, (err, data) => err ? reject(err) : resolve(data))
				})
				assert.deepStrictEqual(reply, body)
				assert.strictEqual(sent.options.method, "GET")
				assert.strictEqual(sent.options.hostname || sent.options.host, promise ? "wh.route4me.com" : "example.invalid")
				assert.strictEqual(sent.options.path, (promise ? "/modules" : "/service")
					+ `/api/v5.0/address-book/job-tracker/${operation}/batch%2F%C3%A9%20%3F%23`)
				assert.strictEqual(sent.headers.authorization, "Bearer " + key)
				assert.ok(sent.bytes == null)
			})
		}

		it(`delivers an API error for a missing ${operation} reply`, async () => {
			statusCode = 404
			body = { errors: ["Job not found"] }
			await assert.rejects(example(sdk(key, { promise: true }), "unknown"), sdk.Route4MeApiError)
		})
	}

	it("rejects invalid job IDs before transport through either interface", async () => {
		const client = sdk(key, { promise: true })
		const callbackClient = sdk(key)
		for (const jobId of [undefined, "", "  ", 42, ".", "..", "\ud800"]) {
			await assert.rejects(client.AddressBookV5.getContactsJobStatus(jobId), sdk.Route4MeValidationError)
			const err = await new Promise(resolve => callbackClient.AddressBookV5.getContactsJobResult(jobId, resolve))
			assert.ok(err instanceof sdk.Route4MeValidationError)
		}
		assert.strictEqual(transport.callCount, 0)
	})
})
