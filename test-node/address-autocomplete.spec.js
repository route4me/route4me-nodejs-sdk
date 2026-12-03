"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("Geocoding.autocomplete", () => {
	const key = "0".repeat(32)
	let sent
	let response
	let status
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = [{ name: "Rua São Tomé", type: "Street" }]
		status = 200
		transport = sinon.stub(https, "request").callsFake(options => {
			const req = new EventEmitter()
			const headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req
			req.end = body => {
				sent = { request: options, url: new URL(options.path, "https://" + options.hostname), body }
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

	it("encodes address text once and preserves both source selectors", async () => {
		const address = "100 São & Main #2 +5"
		const options = Object.freeze({ includeAddressBook: true, includeOrders: false })
		const result = await sdk(key, { promise: true }).Geocoding.autocomplete(address, options)
		assert.deepStrictEqual(result, response)
		assert.strictEqual(sent.request.method, "GET")
		assert.strictEqual(sent.url.origin + sent.url.pathname, "https://api.route4me.com/autocomplete.php")
		assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), {
			api_key: key, address, include_ab: "true", include_orders: "false",
		})
		assert.ok(sent.body == null)
	})

	it("uses the configured V4 base and leaves unspecified selectors out", done => {
		response = { status: "OK", results: [] }
		const client = sdk(key, { baseUrl: "https://example.invalid/custom" })
		client.Geocoding.autocomplete("100 Exa", (err, result) => {
			if (err) return done(err)
			assert.deepStrictEqual(result, response)
			assert.strictEqual(sent.url.origin + sent.url.pathname, "https://example.invalid/custom/autocomplete.php")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { address: "100 Exa", api_key: key })
			done()
		})
	})

	it("allows each source to be specified independently", async () => {
		const geocoding = sdk(key, { promise: true }).Geocoding
		await geocoding.autocomplete("100", { includeAddressBook: false })
		assert.strictEqual(sent.url.searchParams.get("include_ab"), "false")
		assert.ok(!sent.url.searchParams.has("include_orders"))
		await geocoding.autocomplete("100", { includeOrders: true })
		assert.strictEqual(sent.url.searchParams.get("include_orders"), "true")
		assert.ok(!sent.url.searchParams.has("include_ab"))
	})

	it("rejects missing addresses and invalid options before transport", async () => {
		const geocoding = sdk(key, { promise: true }).Geocoding
		for (const address of [null, "", " ", 123]) {
			await assert.rejects(geocoding.autocomplete(address), sdk.Route4MeValidationError)
		}
		for (const options of [[], "yes", { includeAddressBook: 0 }, { includeOrders: "false" }]) {
			await assert.rejects(geocoding.autocomplete("100", options), sdk.Route4MeValidationError)
		}
		assert.strictEqual(sent, null)
	})

	it("propagates API failures", async () => {
		status = 400
		response = { message: "Invalid address" }
		await assert.rejects(sdk(key, { promise: true }).Geocoding.autocomplete("100"), sdk.Route4MeApiError)
	})
})
