"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("DriverReviews.getSettingsByTrackingNumber", () => {
	const key = "0".repeat(32)
	const trackingNumber = "  synthetic / +%?# São &api_key=not-a-key  "
	const settings = { data: { question: "How was your delivery?", logo_path: null,
		logo_background_color: "#FFFFFF", additional: { retained: true } }, extra: [0, false] }
	let sent
	let response
	let status
	let transportError
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = settings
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

	function call(client, value, promise) {
		if (promise) return client.DriverReviews.getSettingsByTrackingNumber(value)
		return new Promise((resolve, reject) => {
			client.DriverReviews.getSettingsByTrackingNumber(value, (err, result) => err ? reject(err) : resolve(result))
		})
	}

	function assertPublicRequest() {
		assert.strictEqual(sent.method, "GET")
		assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { tracking_number: trackingNumber })
		assert.strictEqual(sent.url.searchParams.getAll("tracking_number").length, 1)
		assert.strictEqual(sent.headers.authorization, undefined)
		assert.strictEqual(sent.headers["api_key"], undefined)
		assert.ok(!sent.url.href.includes(key))
		assert.ok(!JSON.stringify(sent.headers).includes(key))
		assert.ok(sent.body == null, "GET must not serialize the JSON text null")
		assert.ok(!sent.headers["content-length"])
	}

	for (const promise of [false, true]) {
		const mode = promise ? "promise" : "callback"

		it(`sends only the encoded tracking number without credentials or a body in ${mode} mode`, async () => {
			assert.deepStrictEqual(await call(sdk(key, { promise }), trackingNumber, promise), settings)
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://wh.route4me.com/modules/api/v5.0/driver-reviews/settings/get")
			assertPublicRequest()
			assert.strictEqual(transport.callCount, 1)
		})

		it(`preserves empty settings and a custom V5 base in ${mode} mode`, async () => {
			response = { data: {} }
			const client = sdk(key, { promise, baseUrl5: "https://example.invalid/custom" })
			assert.deepStrictEqual(await call(client, trackingNumber, promise), { data: {} })
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://example.invalid/custom/api/v5.0/driver-reviews/settings/get")
			assertPublicRequest()
		})

		it(`rejects missing or malformed tracking numbers before transport in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			for (const invalid of [undefined, null, "", " \t\n", 123, false, [], { tracking_number: "example" }]) {
				await assert.rejects(call(client, invalid, promise), sdk.Route4MeValidationError)
			}
			assert.strictEqual(sent, null)
			assert.strictEqual(transport.callCount, 0)
		})

		for (const code of [404, 500]) {
			it(`preserves HTTP ${code} details in ${mode} mode`, async () => {
				status = code
				response = { error: "Synthetic failure" }
				await assert.rejects(call(sdk(key, { promise }), trackingNumber, promise), error => {
					assert.ok(error instanceof sdk.Route4MeApiError)
					assert.strictEqual(error.statusCode, code)
					assert.strictEqual(new URL(error.apiPath).pathname, "/modules/api/v5.0/driver-reviews/settings/get")
					assert.ok(!error.apiPath.includes(key))
					assert.ok(error.innerError instanceof Error)
					assert.deepStrictEqual(error.innerError.response.body, response)
					return true
				})
				assertPublicRequest()
				assert.strictEqual(transport.callCount, 1)
			})
		}

		it(`preserves transport failures in ${mode} mode`, async () => {
			transportError = Object.assign(new Error("Synthetic closed connection"), { code: "ECONNRESET" })
			await assert.rejects(call(sdk(key, { promise }), trackingNumber, promise), error => {
				assert.ok(error instanceof sdk.Route4MeApiError)
				assert.strictEqual(error.innerError, transportError)
				assert.strictEqual(error.statusCode, undefined)
				return true
			})
			assertPublicRequest()
			assert.strictEqual(transport.callCount, 1)
		})

		it(`retains the existing response-validation error path in ${mode} mode`, async () => {
			const failure = new sdk.Route4MeValidationError("Synthetic validation failure", settings)
			const client = sdk(key, { promise, validate: (body, context) => {
				assert.deepStrictEqual(body, settings)
				assert.strictEqual(context, null)
				return failure
			} })
			await assert.rejects(call(client, trackingNumber, promise), error => error === failure)
			assert.strictEqual(transport.callCount, 1)
		})

		it(`retains bearer authentication for member settings on the same client in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			await call(client, trackingNumber, promise)
			let result
			if (promise) result = await client.DriverReviews.getSettingsByMember()
			else result = await new Promise((resolve, reject) => {
				client.DriverReviews.getSettingsByMember((err, value) => err ? reject(err) : resolve(value))
			})
			assert.deepStrictEqual(result, settings)
			assert.strictEqual(sent.url.pathname, "/modules/api/v5.0/driver-reviews/settings/get-by-member")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), {})
			assert.strictEqual(sent.headers.authorization, `Bearer ${key}`)
			assert.strictEqual(sent.body, "null")
			assert.strictEqual(transport.callCount, 2)
		})

		it(`retains V4 query authentication on the same client in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			await call(client, trackingNumber, promise)
			if (promise) await client.Orders.get(123)
			else await new Promise((resolve, reject) => {
				client.Orders.get(123, (err, value) => err ? reject(err) : resolve(value))
			})
			assert.strictEqual(sent.url.origin + sent.url.pathname, "https://api.route4me.com/api.v4/order.php")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { order_id: "123", api_key: key })
			assert.strictEqual(sent.headers.authorization, undefined)
			assert.strictEqual(sent.body, "null")
			assert.strictEqual(transport.callCount, 2)
		})
	}

	it("keeps the existing API-key requirement for constructing a client", () => {
		assert.throws(() => sdk(), sdk.Route4MeError)
		assert.throws(() => sdk(""), sdk.Route4MeError)
		assert.strictEqual(transport.callCount, 0)
	})

	it("omits credentials even when both internal auth flags are set without mutating query input", async () => {
		const client = sdk(key, { promise: true })
		const qs = Object.freeze({ tracking_number: trackingNumber, api_key: key })
		await client.DriverReviews.r._makeRequest5({
			method: "GET", path: "/api/v5.0/driver-reviews/settings/get", qs,
			bearerAuth: true, omitAuth: true, omitBody: true, validationContext: null,
		})
		assertPublicRequest()
		assert.deepStrictEqual(qs, { tracking_number: trackingNumber, api_key: key })
	})

	it("imports the example without constructing a request", () => {
		const path = require.resolve("../examples/DriverReviews/get-settings-by-tracking-number")
		delete require.cache[path]
		assert.strictEqual(typeof require(path), "function")
		assert.strictEqual(transport.callCount, 0)
	})

	it("passes the existing client, tracking number and callback through the example", () => {
		const example = require("../examples/DriverReviews/get-settings-by-tracking-number")
		const returned = {}
		const getSettingsByTrackingNumber = sinon.stub().returns(returned)
		const callback = () => {}
		assert.strictEqual(example({ DriverReviews: { getSettingsByTrackingNumber } }, trackingNumber, callback), returned)
		assert.strictEqual(getSettingsByTrackingNumber.callCount, 1)
		assert.deepStrictEqual(getSettingsByTrackingNumber.firstCall.args, [trackingNumber, callback])
		assert.strictEqual(transport.callCount, 0)
	})
})
