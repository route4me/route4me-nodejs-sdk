"use strict"

const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../dist")
const fixture = require("./fixtures/order-custom-fields-list.json")

const apiKey = "offline-custom-fields-key"

describe("Orders.listCustomFieldsV5 wire requests", () => {
	let outgoing
	let payload
	let status
	let failTransport
	let transport
	let client

	beforeEach(() => {
		saMock.clearRoutes()
		outgoing = []
		payload = fixture
		status = 200
		failTransport = false
		client = new Route4Me(apiKey, { promise: true })
		transport = sinon.stub(https, "request").callsFake((options) => {
			const req = new EventEmitter()
			req.options = options
			req.headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { req.headers[name.toLowerCase()] = value }
			req.getHeader = name => req.headers[name.toLowerCase()]
			req.abort = () => req
			req.end = (body) => {
				req.body = body
				process.nextTick(() => {
					if (failTransport) return req.emit("error", new Error("Offline transport failure"))
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status === 200 ? "OK" : "Error"
					res.headers = { "content-type": "application/json" }
					res.req = req
					req.emit("response", res)
					res.end(JSON.stringify(payload))
				})
			}
			outgoing.push(req)
			return req
		})
	})

	afterEach(() => {
		transport.restore()
		saMock.clearRoutes()
	})

	function expectWire(host = "wh.route4me.com", prefix = "/modules") {
		expect(outgoing).to.have.length(1)
		const req = outgoing[0]
		expect(req.options.method).to.equal("GET")
		expect(req.options.host).to.equal(host)
		expect(req.options.path).to.equal(prefix + "/api/v5.0/orders/custom-fields")
		expect(req.body).to.equal(undefined)
		expect(req.headers.authorization).to.equal("Bearer " + apiKey)
		expect(req.options.path).not.to.contain("api_key")
	}

	it("uses the root V5 endpoint with bearer auth, no selectors and no body", async () => {
		expect(await client.Orders.listCustomFieldsV5()).to.deep.equal(fixture)
		expectWire()
	})

	it("returns all response metadata and field attributes through a callback", (done) => {
		const returned = new Route4Me(apiKey).Orders.listCustomFieldsV5((error, result) => {
			try {
				expect(error).to.equal(null)
				expect(result).to.deep.equal(fixture)
				expectWire()
				done()
			} catch (failure) { done(failure) }
		})
		expect(returned).to.equal(undefined)
	})

	it("preserves an empty field list and extra metadata", async () => {
		payload = { status: true, code: 200, data: [], metadata: { total: 0 } }
		expect(await client.Orders.listCustomFieldsV5()).to.deep.equal(payload)
		expectWire()
	})

	it("does not reinterpret a successful JSON response containing status fields", async () => {
		payload = { status: false, code: 200, data: [], extra: "server response" }
		expect(await client.Orders.listCustomFieldsV5()).to.deep.equal(payload)
		expectWire()
	})

	it("uses a custom V5 prefix without adding another modules segment", async () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/prefix" })
		await client.Orders.listCustomFieldsV5()
		expectWire("example.invalid", "/prefix")
	})

	it("supplies a null context to a caller-provided validator", async () => {
		let calls = 0
		client = new Route4Me(apiKey, { promise: true, validate(data, context) {
			calls++
			expect(context).to.equal(null)
			return data
		} })
		expect(await client.Orders.listCustomFieldsV5()).to.deep.equal(fixture)
		expect(calls).to.equal(1)
	})

	it("rejects unsupported selectors instead of forwarding them", async () => {
		for (const input of [{ order_id: 42 }, { fields: ["name"] }, { page: 1 }, [], "42", 42, false]) {
			await client.Orders.listCustomFieldsV5(input).then(() => { throw new Error("Expected input rejection") },
				error => expect(error).to.be.instanceOf(Route4MeValidationError))
		}
		expect(outgoing).to.have.length(0)
	})

	it("propagates HTTP failures through promises", async () => {
		status = 403
		payload = { error: "Denied" }
		await client.Orders.listCustomFieldsV5().then(() => { throw new Error("Expected HTTP failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire()
	})

	it("propagates HTTP failures through callbacks", (done) => {
		status = 500
		new Route4Me(apiKey).Orders.listCustomFieldsV5((error) => {
			try {
				expect(error).to.be.instanceOf(Route4MeApiError)
				expectWire()
				done()
			} catch (failure) { done(failure) }
		})
	})

	it("propagates a transport error without retrying", async () => {
		failTransport = true
		await client.Orders.listCustomFieldsV5().then(() => { throw new Error("Expected transport failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire()
	})

	it("preserves the existing V4 custom-field request and query-key authentication", async () => {
		await client.Orders.getOrderCustomFields(42)
		expect(outgoing).to.have.length(1)
		const req = outgoing[0]
		expect(req.options.host).to.equal("api.route4me.com")
		expect(req.options.path).to.equal("/api.v4/order_custom_user_fields.php?order_id=42&api_key=" + apiKey)
		expect(req.headers).not.to.have.property("authorization")
		expect(req.body).to.equal("null")
	})

	it("imports the example without requests and returns its complete response", async () => {
		const main = require("../examples/Orders/list-custom-fields-v5")
		expect(outgoing).to.have.length(0)
		expect(await main({ ROUTE4ME_API_KEY: apiKey })).to.deep.equal(fixture)
		expectWire()
	})

	it("rejects missing example credentials before requesting", async () => {
		await require("../examples/Orders/list-custom-fields-v5")({}).then(() => {
			throw new Error("Expected missing credentials")
		}, error => expect(error).to.be.instanceOf(Error))
		expect(outgoing).to.have.length(0)
	})
})
