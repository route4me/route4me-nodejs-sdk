"use strict"

const assert = require("assert")
const https = require("https")
const { Writable, PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("Routes.deleteDestinations serialized requests", () => {
	const key = "1".repeat(32)
	let sent
	let response
	let status
	let failure
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = { deleted: false, details: [{ destination_id: "9007199254740993", removed: false }], extra: 0 }
		status = 200
		failure = null
		transport = sinon.stub(https, "request").callsFake(options => {
			const chunks = []
			const headers = {}
			const req = new Writable({ autoDestroy: false,
				write(chunk, encoding, done) { chunks.push(Buffer.from(chunk)); done() } })
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req.destroy()
			req.on("finish", () => {
				sent = { method: options.method, url: new URL(options.path, "https://" + options.host),
					headers, body: Buffer.concat(chunks).toString("utf8") }
				process.nextTick(() => {
					if (failure) return req.emit("error", failure)
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status < 400 ? "OK" : "Error"
					res.headers = { "content-type": "application/json" }
					if (307 === status) res.headers.location = "https://example.invalid/redirected-delete"
					res.req = req
					req.emit("response", res)
					res.end(JSON.stringify(response))
				})
			})
			return req
		})
	})
	afterEach(() => transport.restore())

	function call(client, ids, promise) {
		if (promise) return client.Routes.deleteDestinations(ids)
		return new Promise((resolve, reject) => {
			client.Routes.deleteDestinations(ids, (err, result) => err ? reject(err) : resolve(result))
		})
	}

	for (const promise of [false, true]) {
		const mode = promise ? "promise" : "callback"
		it(`serializes exact IDs in the singular form and preserves raw JSON in ${mode} mode`, async () => {
			const ids = Object.freeze([123, Number.MAX_SAFE_INTEGER, "9007199254740993", "00042"])
			const result = await call(sdk(key, { promise }), ids, promise)
			assert.deepStrictEqual(result, response)
			assert.deepStrictEqual(ids, [123, Number.MAX_SAFE_INTEGER, "9007199254740993", "00042"])
			assert.strictEqual(sent.method, "POST")
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://api.route4me.com/actions/route/delete_route_destination.php")
			assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), { format: "json", api_key: key })
			assert.strictEqual(sent.headers.authorization, undefined)
			assert.strictEqual(sent.headers["content-type"], "application/x-www-form-urlencoded")
			assert.strictEqual(sent.body, "route_destination_id=123%2C9007199254740991%2C9007199254740993%2C00042")
			assert.strictEqual(transport.callCount, 1)
		})

		it(`uses the configured V4 base and preserves a JSON array in ${mode} mode`, async () => {
			response = []
			const result = await call(sdk(key, { promise, baseUrl: "https://example.invalid/custom" }), ["42"], promise)
			assert.deepStrictEqual(result, [])
			assert.strictEqual(sent.url.origin + sent.url.pathname,
				"https://example.invalid/custom/actions/route/delete_route_destination.php")
			assert.strictEqual(sent.body, "route_destination_id=42")
		})

		it(`rejects invalid and lossy IDs before any request in ${mode} mode`, async () => {
			const client = sdk(key, { promise })
			const invalid = [undefined, null, "1,2", 123, {}, [], [undefined], [null], [false], [0], [-1],
				[1.5], [NaN], [Infinity], [Number.MAX_SAFE_INTEGER + 1], [""], [" "], ["0"], ["000"],
				["-1"], ["1.5"], ["1e2"], ["1,2"], [" 42"], ["42 "], ["42\n"], ["1&other=2"],
				[{}], new Array(1), [123, "invalid"]]
			for (const ids of invalid) {
				await assert.rejects(call(client, ids, promise), sdk.Route4MeValidationError)
			}
			assert.strictEqual(transport.callCount, 0)
		})

		for (const code of [307, 409, 503]) {
			it(`does not retry or fall back after HTTP ${code} in ${mode} mode`, async () => {
				status = code
				response = { error: "Synthetic failure" }
				await assert.rejects(call(sdk(key, { promise }), [123], promise), error => {
					assert.ok(error instanceof sdk.Route4MeApiError)
					assert.strictEqual(error.statusCode, code)
					return true
				})
				assert.strictEqual(transport.callCount, 1)
				assert.strictEqual(sent.body, "route_destination_id=123")
			})
		}

		it(`does not retry a failed connection in ${mode} mode`, async () => {
			failure = Object.assign(new Error("Synthetic closed connection"), { code: "ECONNRESET" })
			await assert.rejects(call(sdk(key, { promise }), [123], promise), error => {
				assert.ok(error instanceof sdk.Route4MeApiError)
				assert.strictEqual(error.innerError, failure)
				return true
			})
			assert.strictEqual(transport.callCount, 1)
		})
	}

	it("preserves the existing single-address DELETE request", async () => {
		response = { deleted: true }
		const result = await sdk(key, { promise: true }).Routes.unlinkAddress("route-1", 123)
		assert.strictEqual(result, true)
		assert.strictEqual(sent.method, "DELETE")
		assert.strictEqual(sent.url.pathname, "/api.v4/address.php")
		assert.deepStrictEqual(Object.fromEntries(sent.url.searchParams), {
			route_id: "route-1", route_destination_id: "123", api_key: key,
		})
	})

	it("keeps existing form requests multipart unless URL encoding is requested", async () => {
		const client = sdk(key, { promise: true })
		await client.Routes.r._makeRequest({ method: "POST", path: "/synthetic-multipart-check",
			form: { note: "sample" }, validationContext: null })
		assert.ok(/^multipart\/form-data; boundary=/.test(sent.headers["content-type"]))
		assert.ok(sent.body.includes('name="note"'))
		assert.ok(sent.body.includes("\r\n\r\nsample\r\n"))
	})

	it("imports the example without requests and forwards only supplied IDs", async () => {
		const examplePath = require.resolve("../examples/Routes/delete-destinations")
		delete require.cache[examplePath]
		const example = require(examplePath)
		assert.strictEqual(transport.callCount, 0)
		const ids = Object.freeze(["9007199254740993"])
		const result = await example(sdk(key, { promise: true }), ids)
		assert.deepStrictEqual(result, response)
		assert.strictEqual(sent.body, "route_destination_id=9007199254740993")
		assert.strictEqual(transport.callCount, 1)
	})
})
