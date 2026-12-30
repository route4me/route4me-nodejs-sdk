"use strict"

const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError } = require("../dist")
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
