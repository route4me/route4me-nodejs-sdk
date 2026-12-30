"use strict"

const fs = require("fs")
const path = require("path")
const vm = require("vm")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeError } = require("../dist")

const apiKey = "11111111111111111111111111111111"
const bytes = Buffer.from([0, 255, 128, 195, 40, 13, 10, 80, 75, 3, 4, 0, 254])

describe("route export file transport", () => {
	let outgoing
	let status
	let contentType
	let payload
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		status = 200
		contentType = "application/octet-stream"
		payload = bytes
		outgoing = null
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
					res.write(payload.slice(0, 4))
					res.end(payload.slice(4))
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

	;["application/octet-stream", "text/csv", "application/json"].forEach((type) => {
		it(`keeps every byte through the real Node parser for ${type}`, () => {
			contentType = type
			const client = new Route4Me(apiKey, { promise: true, validate() { throw new Error("Files must bypass JSON validation") } })
			return client.Routes.exportV5("route-123").then((result) => {
				expect(Buffer.isBuffer(result)).to.equal(true)
				expect(result.equals(bytes)).to.equal(true)
				expect(outgoing.options.host).to.equal("wh.route4me.com")
				expect(outgoing.options.path).to.equal("/modules/api/v5.0/route-export/route-123/export")
				expect(outgoing.options.method).to.equal("POST")
				expect(outgoing.headers.authorization).to.equal(`Bearer ${apiKey}`)
				expect(JSON.parse(outgoing.body)).to.deep.equal({ format: "csv", all_custom_fields: true })
			})
		})
	})

	it("preserves frozen array columns, false flags and custom hosts", () => {
		const options = Object.freeze({ format: "xml", all_custom_fields: false, columns: Object.freeze(["route_name", "address"]) })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.Routes.exportV5("route/one?#", options).then(() => {
			expect(outgoing.options.host).to.equal("example.invalid")
			expect(outgoing.options.path).to.equal("/modules/api/v5.0/route-export/route%2Fone%3F%23/export")
			expect(JSON.parse(outgoing.body)).to.deep.equal(options)
			expect(options).not.to.have.property("api_key")
		})
	})

	it("preserves an explicitly supplied column string with a callback", (done) => {
		const client = new Route4Me(apiKey)
		client.Routes.exportV5("route-123", { columns: "route_name,address" }, (err, result) => {
			expect(err).to.be.null
			expect(result.equals(bytes)).to.equal(true)
			expect(JSON.parse(outgoing.body).columns).to.equal("route_name,address")
			done()
		})
	})

	it("supports callback-only defaults and an empty file", (done) => {
		payload = Buffer.alloc(0)
		new Route4Me(apiKey).Routes.exportV5("route-123", (err, result) => {
			expect(err).to.be.null
			expect(Buffer.isBuffer(result)).to.equal(true)
			expect(result.length).to.equal(0)
			done()
		})
	})

	it("requests JSON errors and preserves a 401 on file requests", async () => {
		status = 401
		contentType = "application/json"
		payload = Buffer.from('{"error":"Unauthorized"}')
		await new Route4Me(apiKey, { promise: true }).Routes.exportV5("route-123").then(() => {
			throw new Error("Expected unauthorized export to fail")
		}, err => {
			expect(err).to.be.instanceOf(Route4MeApiError)
			expect(err.statusCode).to.equal(401)
			expect(outgoing.headers.accept).to.equal("application/json, */*;q=0.9")
		})
	})

	it("propagates file-request HTTP failures", () => {
		status = 406
		return new Route4Me(apiKey, { promise: true }).Routes.exportV5("route-123").then(() => {
			throw new Error("Expected export failure")
		}, (err) => expect(err).to.be.instanceOf(Route4MeApiError))
	})

	it("rejects missing route IDs before constructing a transport", () => {
		const client = new Route4Me(apiKey)
		;[undefined, null, "", " ", ".", ".."].forEach((id) => {
			expect(() => client.Routes.exportV5(id)).to.throw(Route4MeError)
		})
		expect(outgoing).to.be.null
	})

	it("keeps ordinary JSON requests on their existing response path", () => {
		contentType = "application/json"
		payload = Buffer.from('{"value":123}')
		return new Route4Me(apiKey, { promise: true }).TeamManagement.get(123).then((result) => {
			expect(result).to.deep.equal({ value: 123 })
			expect(outgoing.options.path).to.contain("api_key=" + apiKey)
			expect(outgoing.headers).not.to.have.property("authorization")
		})
	})

	it("imports the export example without requests and returns bytes", () => {
		const exportRoute = require("../code-examples/route-export-v5")
		expect(outgoing).to.be.null
		return exportRoute(new Route4Me(apiKey, { promise: true }), "route-123").then((result) => {
			expect(result.equals(bytes)).to.equal(true)
			expect(JSON.parse(outgoing.body).columns).to.deep.equal(["route_name", "address"])
		})
	})

	function browserClient(responseValue) {
		let xhr
		class FakeXHR {
			constructor() { this.headers = {}; this.listeners = {}; this.responseType = ""; xhr = this }
			addEventListener(name, listener) {
				if (!this.listeners[name]) this.listeners[name] = []
				this.listeners[name].push(listener)
			}
			open(method, url) { this.method = method; this.url = url }
			setRequestHeader(name, value) { this.headers[name.toLowerCase()] = value }
			getAllResponseHeaders() { return "content-type: application/octet-stream\r\n" }
			getResponseHeader() { return "application/octet-stream" }
			get responseText() { throw new Error("Binary export must not read responseText") }
			abort() {}
			send(body) {
				this.sentBody = body
				this.status = 200
				this.statusText = "OK"
				this.response = responseValue
				this.readyState = 4
				this.listeners.readystatechange.forEach((listener) => listener())
			}
		}
		const window = { XMLHttpRequest: FakeXHR, navigator: { userAgent: "offline-export-test" } }
		const sandbox = { window, self: window, navigator: window.navigator, module: { exports: {} }, exports: {},
			ArrayBuffer, Uint8Array, setTimeout, clearTimeout, console }
		vm.runInNewContext(fs.readFileSync(path.join(__dirname, "../dist/browser/route4me.js"), "utf8"), sandbox)
		return { client: new sandbox.module.exports.Route4Me(apiKey, { promise: true }), xhr: () => xhr }
	}

	it("keeps exact ArrayBuffer bytes through the built browser bundle and XHR path", () => {
		const value = Uint8Array.from(bytes).buffer
		const browser = browserClient(value)
		return browser.client.Routes.exportV5("route-123", { columns: ["address"] }).then((result) => {
			expect(result).to.equal(value)
			expect(Array.from(new Uint8Array(result))).to.deep.equal(Array.from(bytes))
			expect(browser.xhr().responseType).to.equal("arraybuffer")
			expect(browser.xhr().headers.authorization).to.equal(`Bearer ${apiKey}`)
			expect(browser.xhr().url).to.equal("https://wh.route4me.com/modules/api/v5.0/route-export/route-123/export")
			expect(JSON.parse(browser.xhr().sentBody).columns).to.deep.equal(["address"])
		})
	})

	it("rejects a browser transport that returns decoded text instead of bytes", () => {
		const browser = browserClient("already decoded text")
		return browser.client.Routes.exportV5("route-123").then(() => {
			throw new Error("Expected binary response enforcement")
		}, (err) => expect(err.message).to.equal("The export transport did not return binary data"))
	})
})
