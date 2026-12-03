"use strict"

const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../dist")
const fixture = require("./fixtures/route-offset-list.json")

const apiKey = "offline-offset-list-key"

describe("Routes.listByOffsetV5 wire requests", () => {
	let outgoing
	let payload
	let status
	let transportError
	let transport
	let client

	beforeEach(() => {
		saMock.clearRoutes()
		outgoing = []
		payload = fixture.array
		status = 200
		transportError = false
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
					if (transportError) return req.emit("error", new Error("Offline transport failure"))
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

	function expectWire(path = fixture.request.path, host = fixture.request.host) {
		expect(outgoing).to.have.length(1)
		const req = outgoing[0]
		expect(req.options.method).to.equal(fixture.request.method)
		expect(req.options.host).to.equal(host)
		expect(req.options.path).to.equal(path)
		expect(req.body).to.equal(fixture.request.body)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.headers.authorization).to.equal("Bearer " + apiKey)
		expect(req.options.path).not.to.contain("api_key")
	}

	it("matches the cURL query/body contract and preserves frozen input", async () => {
		const options = Object.freeze({ limit: 10, offset: 0 })
		const result = await client.Routes.listByOffsetV5(options)
		expectWire()
		expect(options).to.deep.equal({ limit: 10, offset: 0 })
		expect(result).to.deep.equal(fixture.array)
	})

	it("preserves the complete envelope in promise mode without following its next link", async () => {
		payload = fixture.envelope
		expect(await client.Routes.listByOffsetV5({ limit: 2, offset: 12 })).to.deep.equal(fixture.envelope)
		expectWire("/modules/api/v5.0/routes?limit=2&offset=12")
	})

	it("delivers a server array through a callback", (done) => {
		const returned = new Route4Me(apiKey).Routes.listByOffsetV5({ limit: 10, offset: 0 }, (err, result) => {
			try {
				expect(err).to.equal(null)
				expect(result).to.deep.equal(fixture.array)
				expectWire()
				done()
			} catch (error) { done(error) }
		})
		expect(returned).to.equal(undefined)
	})

	it("accepts callback-only invocation and preserves the envelope", (done) => {
		payload = fixture.envelope
		new Route4Me(apiKey).Routes.listByOffsetV5((err, result) => {
			try {
				expect(err).to.equal(null)
				expect(result).to.deep.equal(fixture.envelope)
				expectWire()
				done()
			} catch (error) { done(error) }
		})
	})

	for (const options of [undefined, null, {}]) {
		it("uses a small first batch for omitted, null or empty options: " + String(options), async () => {
			await client.Routes.listByOffsetV5(options)
			expectWire()
		})
	}

	it("defaults only the omitted selector", async () => {
		await client.Routes.listByOffsetV5({ limit: 3 })
		expectWire("/modules/api/v5.0/routes?limit=3&offset=0")
		outgoing = []
		await client.Routes.listByOffsetV5({ offset: 9 })
		expectWire("/modules/api/v5.0/routes?limit=10&offset=9")
	})

	it("preserves an empty array response", async () => {
		payload = []
		expect(await client.Routes.listByOffsetV5()).to.deep.equal([])
		expectWire()
	})

	it("honors a custom V5 base URL without repeating modules", async () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/prefix" })
		await client.Routes.listByOffsetV5()
		expectWire("/prefix/api/v5.0/routes?limit=10&offset=0", "example.invalid")
	})

	it("passes raw JSON to an optional validator with null context", async () => {
		let calls = 0
		client = new Route4Me(apiKey, { promise: true, validate(data, context) {
			calls++
			expect(context).to.equal(null)
			return data
		} })
		expect(await client.Routes.listByOffsetV5()).to.deep.equal(fixture.array)
		expect(calls).to.equal(1)
	})

	async function expectInvalid(options) {
		await client.Routes.listByOffsetV5(options).then(() => {
			throw new Error("Expected invalid options")
		}, error => expect(error).to.be.instanceOf(Route4MeValidationError))
		expect(outgoing).to.have.length(0)
	}

	it("rejects non-object options before creating a request", async () => {
		for (const options of [[], "", "routes", 3, false, new Date(0)]) await expectInvalid(options)
	})

	it("rejects invalid limits before creating a request", async () => {
		for (const limit of [0, -1, 1.5, "10", null, undefined, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
			await expectInvalid({ limit })
		}
	})

	it("rejects invalid offsets before creating a request", async () => {
		for (const offset of [-1, 1.5, "0", null, undefined, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
			await expectInvalid({ offset })
		}
	})

	it("rejects arbitrary bodies, write fields and unverified pagination selectors", async () => {
		for (const name of ["body", "parameters", "addresses", "depots", "custom_data", "duplicate_routes_id",
			"route_id", "filters", "query", "page", "per_page", "api_key"]) {
			await expectInvalid({ [name]: "unsupported" })
		}
	})

	it("delivers input errors asynchronously through callbacks", (done) => {
		let returned = false
		new Route4Me(apiKey).Routes.listByOffsetV5({ page: 1 }, (error) => {
			try {
				expect(returned).to.equal(true)
				expect(error).to.be.instanceOf(Route4MeValidationError)
				expect(outgoing).to.have.length(0)
				done()
			} catch (failure) { done(failure) }
		})
		returned = true
	})

	it("propagates an HTTP error through promises without another request", async () => {
		status = 403
		payload = { error: "Denied" }
		await client.Routes.listByOffsetV5().then(() => { throw new Error("Expected HTTP failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire()
	})

	it("propagates an HTTP error through callbacks", (done) => {
		status = 403
		new Route4Me(apiKey).Routes.listByOffsetV5((error) => {
			try {
				expect(error).to.be.instanceOf(Route4MeApiError)
				expectWire()
				done()
			} catch (failure) { done(failure) }
		})
	})

	it("propagates a transport failure without retrying", async () => {
		transportError = true
		await client.Routes.listByOffsetV5().then(() => { throw new Error("Expected transport failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire()
	})

	it("keeps the existing JSON-filter list on its distinct endpoint", async () => {
		await client.Routes.listV5({ page: 2, per_page: 5 })
		expect(outgoing).to.have.length(1)
		expect(outgoing[0].options.path).to.equal("/modules/api/v5.0/routes/list")
		expect(JSON.parse(outgoing[0].body)).to.deep.equal({ page: 2, per_page: 5 })
	})

	it("imports the runnable example without requests and sends explicit settings once", async () => {
		const main = require("../examples/Routes/list-routes-by-offset-v5")
		expect(outgoing).to.have.length(0)
		expect(await main({ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_LIMIT: "5", ROUTE4ME_OFFSET: "20" })).to.deep.equal(fixture.array)
		expectWire("/modules/api/v5.0/routes?limit=5&offset=20")
	})

	it("uses one small first batch in the example by default", async () => {
		await require("../examples/Routes/list-routes-by-offset-v5")({ ROUTE4ME_API_KEY: apiKey })
		expectWire()
	})

	it("rejects missing credentials and invalid example settings without a request", async () => {
		const main = require("../examples/Routes/list-routes-by-offset-v5")
		for (const environment of [{}, { ROUTE4ME_API_KEY: apiKey, ROUTE4ME_LIMIT: "0" },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_OFFSET: "-1" }, { ROUTE4ME_API_KEY: apiKey, ROUTE4ME_LIMIT: "NaN" }]) {
			await main(environment).then(() => { throw new Error("Expected invalid settings") },
				error => expect(error).to.be.instanceOf(Error))
		}
		expect(outgoing).to.have.length(0)
	})
})
