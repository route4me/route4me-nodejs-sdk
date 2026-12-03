"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("Geocoding.geocodeDetailed", () => {
	const key = "0".repeat(32)
	const address = "  100 São & Main #2 +5 / 10%  "
	const matches = [{
		key: "best-match", name: "100 Main Street", lat: 0, lng: -71.1,
		confidence: "high", type: "Street", bbox: [-72, 40, -70, 42],
		postalCode: "00123", additional: { retained: true },
	}, { key: "next-match", name: "Main Street", lat: 40.5, lng: -71.2, confidence: "low" }]
	let sent
	let response
	let status
	let transportError
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = matches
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
				sent = { method: options.method, url: new URL(options.path, "https://" + options.host),
					headers, body }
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

	function call(client, value, promise) {
		if (promise) return client.Geocoding.geocodeDetailed(value)
		return new Promise((resolve, reject) => {
			client.Geocoding.geocodeDetailed(value, (err, result) => err ? reject(err) : resolve(result))
		})
	}

	for (const promise of [false, true]) {
		const mode = promise ? "promise" : "callback"

		it(`sends a bodyless detailed lookup and preserves all matches in ${mode} mode`, async () => {
			const result = await call(sdk(key, { promise }), address, promise)
			assert.deepStrictEqual(result, matches)
			assert.strictEqual(sent.method, "GET")
			assert.strictEqual(sent.url.origin + sent.url.pathname, "https://api.route4me.com/api/address.php")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), {
				address, format: "json", detailed: "true", api_key: key,
			})
			assert.strictEqual(sent.url.searchParams.getAll("api_key").length, 1)
			assert.strictEqual(sent.headers.authorization, undefined)
			assert.ok(sent.body == null, "GET must not serialize the JSON text null")
			assert.ok(!sent.headers["content-length"])
			assert.strictEqual(transport.callCount, 1)
		})

		it(`preserves an empty match list and custom V4 base in ${mode} mode`, async () => {
			response = []
			const client = sdk(key, { promise, baseUrl: "https://example.invalid/custom" })
			assert.deepStrictEqual(await call(client, "Unknown address", promise), [])
			assert.strictEqual(sent.url.origin + sent.url.pathname, "https://example.invalid/custom/api/address.php")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), {
				address: "Unknown address", format: "json", detailed: "true", api_key: key,
			})
			assert.ok(sent.body == null)
		})

		for (const code of [400, 503]) {
			it(`propagates HTTP ${code} through the existing SDK error in ${mode} mode`, async () => {
				status = code
				response = { message: "Synthetic HTTP failure" }
				await assert.rejects(call(sdk(key, { promise }), address, promise), error => {
					assert.ok(error instanceof sdk.Route4MeApiError)
					assert.strictEqual(error.statusCode, code)
					assert.strictEqual(new URL(error.apiPath).pathname, "/api/address.php")
					assert.ok(error.innerError instanceof Error)
					return true
				})
				assert.strictEqual(transport.callCount, 1)
			})
		}

		it(`preserves transport failure details in ${mode} mode`, async () => {
			transportError = Object.assign(new Error("Synthetic closed connection"), { code: "ECONNRESET" })
			await assert.rejects(call(sdk(key, { promise }), address, promise), error => {
				assert.ok(error instanceof sdk.Route4MeApiError)
				assert.strictEqual(error.innerError, transportError)
				assert.strictEqual(error.statusCode, undefined)
				return true
			})
			assert.strictEqual(transport.callCount, 1)
		})

		it(`rejects missing or malformed addresses before transport in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			for (const invalid of [undefined, null, "", " \t\n", 123, [], { address: "Main St" }]) {
				await assert.rejects(call(client, invalid, promise), sdk.Route4MeValidationError)
			}
			assert.strictEqual(sent, null)
			assert.strictEqual(transport.callCount, 0)
		})

		it(`preserves an HTTP 200 object without inventing status-code handling in ${mode} mode`, async () => {
			response = { status: "synthetic-status", results: [], details: { retained: true } }
			assert.deepStrictEqual(await call(sdk(key, { promise }), address, promise), response)
		})
	}

	it("imports the detailed example without constructing a client or a request", () => {
		const path = require.resolve("../examples/Geocoding/detailed-address")
		delete require.cache[path]
		assert.strictEqual(typeof require(path), "function")
		assert.strictEqual(transport.callCount, 0)
	})

	it("runs the example only with an explicit caller-supplied client and address", async () => {
		const example = require("../examples/Geocoding/detailed-address")
		const geocodeDetailed = sinon.stub().resolves(matches)
		const result = await example({ Geocoding: { geocodeDetailed } }, address)
		assert.strictEqual(result, matches)
		assert.strictEqual(geocodeDetailed.callCount, 1)
		assert.deepStrictEqual(geocodeDetailed.firstCall.args, [address])
		assert.strictEqual(transport.callCount, 0)
	})
})
