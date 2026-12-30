"use strict"

const https = require("https")
const assert = require("assert")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../dist")
const Tracking = require("../dist/resources/tracking")

const apiKey = "11111111111111111111111111111111"
const bytes = Buffer.from([0, 255, 128, 195, 40, 13, 10])

describe("tracking history file export", () => {
	let outgoing
	let status
	let contentType
	let payload
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		outgoing = null
		status = 200
		contentType = "text/csv"
		payload = bytes
		transport = sinon.stub(https, "request").callsFake((options) => {
			const req = new EventEmitter()
			req.options = options
			req.headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { req.headers[name.toLowerCase()] = value }
			req.getHeader = (name) => req.headers[name.toLowerCase()]
			req.abort = () => req
			req.end = (body) => {
				req.body = body
				process.nextTick(() => {
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status === 200 ? "OK" : "Error"
					res.headers = { "content-type": contentType }
					res.req = req
					req.emit("response", res)
					res.write(payload.slice(0, 3))
					res.end(payload.slice(3))
				})
			}
			outgoing = req
			return req
		})
	})

	afterEach(() => {
		transport.restore()
		saMock.clearRoutes()
	})

	describe("formatted V4 route history", () => {
		const routeId = "0123456789abcdef0123456789ABCDEF"
		it("rejects an invalid key returned as HTTP 200", async () => {
			contentType = "text/plain"
			payload = Buffer.from("Invalid API Key")
			const tracking = new Route4Me(apiKey, { promise: true }).Tracking
			await assert.rejects(tracking.getFormattedRouteTrackingHistory(routeId, {
				format: "csv", time_period: "today",
			}), Route4MeApiError)
		})

		it("rejects malformed route IDs before sending", async () => {
			const tracking = new Route4Me(apiKey, { promise: true }).Tracking
			for (const id of ["abc", "g".repeat(32)]) {
				await assert.rejects(tracking.getFormattedRouteTrackingHistory(id, {
					format: "csv", time_period: "today",
				}), Route4MeValidationError)
			}
			assert.strictEqual(outgoing, null)
		})
		for (const [format, mime, text] of [
			["csv", "text/csv", "\ufeffstop,lat\r\nfirst,0\r\n"],
			["json", "application/json", '{ "stops": [] }\n'],
			["xml", "application/xml", "<stops>東京</stops>\n"],
		]) {
			it(`requests ${format} on the V4 history path and preserves its bytes`, async () => {
				contentType = mime
				payload = Buffer.from(text)
				const client = new Route4Me(apiKey, { promise: true })
				const options = Object.freeze({ format, time_period: "7days" })
				const data = await client.Tracking.getFormattedRouteTrackingHistory(routeId, options)
				assert.deepStrictEqual(data, payload)
				const url = new URL(outgoing.options.path, "https://api.route4me.com")
				assert.strictEqual(outgoing.options.host, "api.route4me.com")
				assert.strictEqual(outgoing.options.method, "GET")
				assert.strictEqual(url.pathname, "/api/track/get_device_location.php")
				assert.deepStrictEqual(Object.fromEntries(url.searchParams), {
					route_id: routeId, format, time_period: "7days", api_key: apiKey,
				})
				assert.strictEqual(outgoing.headers.authorization, undefined)
				assert.strictEqual(outgoing.body, undefined)
			})
		}

		it("sends both custom bounds including epoch zero and respects the V4 base URL", async () => {
			const client = new Route4Me(apiKey, { baseUrl: "https://example.invalid/prefix" })
			const options = Object.freeze({ format: "csv", time_period: "custom", start_date: 0, end_date: 2 })
			const data = await new Promise((resolve, reject) => {
				client.Tracking.getFormattedRouteTrackingHistory(routeId, options, (err, file) => err ? reject(err) : resolve(file))
			})
			assert.deepStrictEqual(data, payload)
			const url = new URL(outgoing.options.path, "https://example.invalid")
			assert.strictEqual(outgoing.options.host, "example.invalid")
			assert.strictEqual(url.pathname, "/prefix/api/track/get_device_location.php")
			assert.strictEqual(url.searchParams.get("start_date"), "0")
			assert.strictEqual(url.searchParams.get("end_date"), "2")
		})

		it("rejects invalid formats, periods and ambiguous bounds before making a request", async () => {
			const tracking = new Route4Me(apiKey, { promise: true }).Tracking
			for (const options of [undefined, {}, { format: "pdf", time_period: "today" },
				{ format: "csv", time_period: "invalid" }, { format: "csv", time_period: "today", start_date: 0 },
				{ format: "csv", time_period: "custom", start_date: 0 },
				{ format: "xml", time_period: "custom", start_date: 2, end_date: 1 }]) {
				await assert.rejects(tracking.getFormattedRouteTrackingHistory(routeId, options), Route4MeValidationError)
			}
			const callbackClient = new Route4Me(apiKey)
			const error = await new Promise(resolve => callbackClient.Tracking.getFormattedRouteTrackingHistory("", resolve))
			assert.ok(error instanceof Route4MeValidationError)
			assert.strictEqual(outgoing, null)
		})

		it("delivers API failures in the usual SDK error type", async () => {
			status = 404
			const tracking = new Route4Me(apiKey, { promise: true }).Tracking
			await assert.rejects(tracking.getFormattedRouteTrackingHistory(routeId, {
				format: "csv", time_period: "today",
			}), Route4MeApiError)
		})

		it("imports the example without a request and runs it with supplied settings", async () => {
			const main = require("../examples/Tracking/get-formatted-history")
			assert.strictEqual(outgoing, null)
			const data = await main({ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_ROUTE_ID: routeId,
				ROUTE4ME_FORMAT: "csv", ROUTE4ME_TIME_PERIOD: "custom", ROUTE4ME_START_SECONDS: "0", ROUTE4ME_END_SECONDS: "5" })
			assert.deepStrictEqual(data, payload)
			const url = new URL(outgoing.options.path, "https://api.route4me.com")
			assert.strictEqual(url.searchParams.get("format"), "csv")
			assert.strictEqual(url.searchParams.get("end_date"), "5")
		})
	})

	;["text/csv", "application/json", "text/xml"].forEach((type) => {
		it(`preserves every byte through the real Node parser for ${type}`, () => {
			contentType = type
			const client = new Route4Me(apiKey, { promise: true, validate() { throw new Error("Files bypass JSON validation") } })
			return client.Tracking.exportHistory({ member_id: 123, format: type === "text/csv" ? "csv" : type === "text/xml" ? "xml" : "json" }).then((result) => {
				expect(Buffer.isBuffer(result)).to.equal(true)
				expect(result.equals(bytes)).to.equal(true)
				expect(outgoing.options.host).to.equal("wh.route4me.com")
				expect(outgoing.options.method).to.equal("GET")
				const url = new URL(outgoing.options.path, "https://wh.route4me.com")
				expect(url.pathname).to.equal("/modules/api/v5.0/tracking-history/export")
				expect(url.searchParams.get("member_id")).to.equal("123")
				expect(url.searchParams.has("api_key")).to.equal(false)
				expect(outgoing.headers.authorization).to.equal(`Bearer ${apiKey}`)
				expect(outgoing.body).to.be.undefined
			})
		})
	})

	it("preserves frozen filters, zero and false without changing custom base URLs", () => {
		const options = Object.freeze({ route_id: "route?one", time_period: "custom", start_date: 0,
			end_date: 1, last_position: false, show_cd: false, show_mmd: true, download: false, tz: "America/New_York" })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.Tracking.exportHistory(options).then(() => {
			expect(outgoing.options.host).to.equal("example.invalid")
			const url = new URL(outgoing.options.path, "https://example.invalid")
			Object.keys(options).forEach((key) => expect(url.searchParams.get(key)).to.equal(String(options[key])))
			expect(url.searchParams.has("format")).to.equal(false)
			expect(options).not.to.have.property("api_key")
		})
	})

	it("indexes CSV columns and requests JSON error responses", async () => {
		const client = new Route4Me(apiKey, { promise: true })
		await client.Tracking.exportHistory({ member_id: 123, format: "csv", columns: ["lat", "lng"] })
		const url = new URL(outgoing.options.path, client.baseUrl5())
		expect(url.searchParams.get("columns[0]")).to.equal("lat")
		expect(url.searchParams.get("columns[1]")).to.equal("lng")
		expect(url.searchParams.has("columns")).to.equal(false)
		expect(outgoing.headers.accept).to.equal("application/json, */*;q=0.9")
	})

	it("supports empty files with a callback", (done) => {
		payload = Buffer.alloc(0)
		new Route4Me(apiKey).Tracking.exportHistory({ member_id: 123 }, (error, result) => {
			expect(error).to.be.null
			expect(Buffer.isBuffer(result)).to.equal(true)
			expect(result.length).to.equal(0)
			expect(outgoing.options.path).to.equal("/modules/api/v5.0/tracking-history/export?member_id=123")
			done()
		})
	})

	it("propagates HTTP failures", () => {
		status = 406
		return new Route4Me(apiKey, { promise: true }).Tracking.exportHistory({ format: "invalid" }).then(() => {
			throw new Error("Expected export failure")
		}, (error) => expect(error).to.be.instanceOf(Route4MeApiError))
	})

	it("accepts browser ArrayBuffer responses and rejects decoded text", () => {
		let options
		const resource = new Tracking({ _makeRequest5(input) { options = input } })
		resource.exportHistory({ member_id: 123 })
		const buffer = new Uint8Array([0, 255, 128]).buffer
		expect(options.binaryResponse).to.equal(true)
		expect(options.validationContext(buffer)).to.equal(buffer)
		expect(options.validationContext("decoded text")).to.be.instanceOf(Error)
	})

	it("imports the standalone example without requests and uses its member filter", () => {
		const exportTrackingHistory = require("../code-examples/tracking-export-v5")
		expect(outgoing).to.be.null
		return exportTrackingHistory(new Route4Me(apiKey, { promise: true }), 456).then((result) => {
			expect(result.equals(bytes)).to.equal(true)
			const url = new URL(outgoing.options.path, "https://wh.route4me.com")
			expect(url.searchParams.get("member_id")).to.equal("456")
			expect(url.searchParams.get("format")).to.equal("csv")
			expect(url.searchParams.get("time_period")).to.equal("today")
		})
	})
})
