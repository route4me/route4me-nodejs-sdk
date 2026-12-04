"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("Telematics.listConnectionsV5", () => {
	const key = "0".repeat(32)
	const connectionToken = "  synthetic/connection & +%?# São  "
	const connections = [{
		id: 21, connection_token: connectionToken, name: "Example connection", vendor_id: 7,
		is_enabled: false, account_id: null, metadata: { retained: [1, 2] },
		sync_entities: [{ id: "vehicles", total_items: 0, default_value: false }],
		additional_field: "retained",
	}, { id: 22, connection_token: "next-connection" }]
	let sent
	let response
	let status
	let transportError
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = connections
		status = 200
		transportError = null
		transport = sinon.stub(https, "request").callsFake(options => {
			const req = new EventEmitter()
			const headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req
			req.end = body => {
				sent = { method: options.method, url: new URL(options.path, "https://" + options.host), headers, body }
				process.nextTick(() => {
					if (transportError) return req.emit("error", transportError)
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

	function call(client, options, promise) {
		if (promise) return client.Telematics.listConnectionsV5(options)
		return new Promise((resolve, reject) => {
			client.Telematics.listConnectionsV5(options, (err, result) => err ? reject(err) : resolve(result))
		})
	}

	for (const promise of [false, true]) {
		const mode = promise ? "promise" : "callback"

		it(`sends encoded filters with query-key auth and no body in ${mode} mode`, async () => {
			const options = Object.freeze({ connection_token: connectionToken, page: 2, per_page: 100 })
			assert.deepStrictEqual(await call(sdk(key, { promise }), options, promise), connections)
			assert.strictEqual(sent.method, "GET")
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://wh.route4me.com/modules/api/v5.0/telematics/connections")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), {
				connection_token: connectionToken, page: "2", per_page: "100", api_key: key,
			})
			assert.strictEqual(sent.url.searchParams.getAll("api_key").length, 1)
			assert.strictEqual(sent.headers.authorization, undefined)
			assert.ok(sent.body == null, "GET must not serialize the JSON text null")
			assert.ok(!sent.headers["content-length"])
			assert.deepStrictEqual(options, { connection_token: connectionToken, page: 2, per_page: 100 })
			assert.strictEqual(transport.callCount, 1)
		})

		it(`leaves omitted filters and pagination to the API in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			let result
			if (promise) result = await client.Telematics.listConnectionsV5()
			else result = await new Promise((resolve, reject) => {
				client.Telematics.listConnectionsV5((err, value) => err ? reject(err) : resolve(value))
			})
			assert.deepStrictEqual(result, connections)
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { api_key: key })
			assert.strictEqual(transport.callCount, 1)
		})

		it(`preserves empty replies, null options and custom V5 base in ${mode} mode`, async () => {
			response = []
			const client = sdk(key, { promise, baseUrl5: "https://example.invalid/custom" })
			assert.deepStrictEqual(await call(client, null, promise), [])
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://example.invalid/custom/api/v5.0/telematics/connections")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { api_key: key })
			assert.ok(sent.body == null)
		})

		it(`rejects malformed filters before transport in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			const invalid = ["token", 1, false, [], { connection_token: 12 }, { connection_token: null },
				{ page: 0 }, { page: -1 }, { page: 1.5 }, { page: "2" }, { page: NaN }, { page: Infinity },
				{ page: Number.MAX_SAFE_INTEGER + 1 }, { per_page: 0 }, { per_page: 101 },
				{ per_page: 1.5 }, { per_page: "10" }, { per_page: null }]
			for (const options of invalid) {
				await assert.rejects(call(client, options, promise), sdk.Route4MeValidationError)
			}
			assert.strictEqual(sent, null)
			assert.strictEqual(transport.callCount, 0)
		})

		for (const code of [400, 500]) {
			it(`preserves HTTP ${code} error details in ${mode} mode`, async () => {
				status = code
				response = { status: false, error: "Synthetic failure" }
				await assert.rejects(call(sdk(key, { promise }), {}, promise), error => {
					assert.ok(error instanceof sdk.Route4MeApiError)
					assert.strictEqual(error.statusCode, code)
					assert.strictEqual(new URL(error.apiPath).pathname, "/modules/api/v5.0/telematics/connections")
					assert.ok(error.innerError instanceof Error)
					assert.deepStrictEqual(error.innerError.response.body, response)
					return true
				})
				assert.strictEqual(transport.callCount, 1)
			})
		}

		it(`preserves transport errors in ${mode} mode`, async () => {
			transportError = Object.assign(new Error("Synthetic closed connection"), { code: "ECONNRESET" })
			await assert.rejects(call(sdk(key, { promise }), {}, promise), error => {
				assert.ok(error instanceof sdk.Route4MeApiError)
				assert.strictEqual(error.innerError, transportError)
				assert.strictEqual(error.statusCode, undefined)
				return true
			})
			assert.strictEqual(transport.callCount, 1)
		})

		it(`uses the existing response-validation error path in ${mode} mode`, async () => {
			const failure = new sdk.Route4MeValidationError("Synthetic validation failure", connections)
			const client = sdk(key, { promise, validate: (body, context) => {
				assert.deepStrictEqual(body, connections)
				assert.strictEqual(context, null)
				return failure
			} })
			await assert.rejects(call(client, {}, promise), error => error === failure)
			assert.strictEqual(transport.callCount, 1)
		})

		it(`keeps the V4 connection request and legacy JSON body unchanged in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			const apiToken = "synthetic gateway & + token"
			let result
			if (promise) result = await client.Telematics.listConnections(apiToken)
			else result = await new Promise((resolve, reject) => {
				client.Telematics.listConnections(apiToken, (err, value) => err ? reject(err) : resolve(value))
			})
			assert.deepStrictEqual(result, connections)
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://api.route4me.com/api.v4/telematics/connections.php")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { api_token: apiToken, api_key: key })
			assert.strictEqual(sent.headers.authorization, undefined)
			assert.strictEqual(sent.body, "null")
			assert.strictEqual(transport.callCount, 1)
		})
	}

	it("imports the example without constructing a request", () => {
		const path = require.resolve("../examples/Telematics/list-connections-v5")
		delete require.cache[path]
		assert.strictEqual(typeof require(path), "function")
		assert.strictEqual(transport.callCount, 0)
	})

	it("runs the example only with an explicit client and preserves caller options", async () => {
		const example = require("../examples/Telematics/list-connections-v5")
		const listConnectionsV5 = sinon.stub().resolves(connections)
		const options = Object.freeze({ connection_token: connectionToken, page: 1, per_page: 10 })
		assert.strictEqual(await example({ Telematics: { listConnectionsV5 } }, options), connections)
		assert.strictEqual(listConnectionsV5.callCount, 1)
		assert.strictEqual(listConnectionsV5.firstCall.args[0], options)
		assert.strictEqual(transport.callCount, 0)
	})
})
