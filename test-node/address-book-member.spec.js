"use strict"

const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../dist")

const apiKey = "offline-member-contact-key"
const contact = Object.freeze({ address_1: "Synthetic location", cached_lat: 0, cached_lng: 0,
	member_id: 17, address_custom_data: Object.freeze({ enabled: false, missing: null, code: "0001" }) })
const fixture = { address_id: 1234, member_id: 17, address_alias: "Synthetic contact",
	extra: { preserved: true } }

describe("AddressBook.createForMember wire requests", () => {
	let outgoing
	let payload
	let status
	let failTransport
	let invalidJson
	let transport
	let client

	beforeEach(() => {
		saMock.clearRoutes()
		outgoing = []
		payload = fixture
		status = 200
		failTransport = false
		invalidJson = false
		client = new Route4Me(apiKey, { promise: true })
		transport = sinon.stub(https, "request").callsFake(options => {
			const req = new EventEmitter()
			req.options = options
			req.headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { req.headers[name.toLowerCase()] = value }
			req.getHeader = name => req.headers[name.toLowerCase()]
			req.abort = () => req
			req.end = body => {
				req.body = body
				process.nextTick(() => {
					if (failTransport) return req.emit("error", new Error("Offline transport failure"))
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status === 200 ? "OK" : "Error"
					res.headers = { "content-type": "application/json" }
					res.req = req
					req.emit("response", res)
					res.end(invalidJson ? "{" : JSON.stringify(payload))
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

	function expectWire(memberId, body, host = "api.route4me.com", prefix = "") {
		expect(outgoing).to.have.length(1)
		const req = outgoing[0]
		expect(req.options.method).to.equal("POST")
		expect(req.options.host).to.equal(host)
		expect(req.options.path).to.equal(prefix + "/api.v4/address_book.php?member_id=" + memberId + "&api_key=" + apiKey)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.headers).not.to.have.property("authorization")
		expect(JSON.parse(req.body)).to.deep.equal(body)
	}

	it("preserves the full response and frozen caller fields with matching ownership", async () => {
		expect(await client.AddressBook.createForMember(17, contact)).to.deep.equal(fixture)
		expectWire(17, contact)
		expect(contact.member_id).to.equal(17)
		expect(contact.address_custom_data).to.deep.equal({ enabled: false, missing: null, code: "0001" })
	})

	it("adds the owner to a copy and delivers callback results", done => {
		const input = Object.freeze({ address_1: "Synthetic location", cached_lat: 0, cached_lng: 0 })
		const returned = new Route4Me(apiKey).AddressBook.createForMember(17, input, (error, result) => {
			try {
				expect(error).to.equal(null)
				expect(result).to.deep.equal(fixture)
				expectWire(17, Object.assign({}, input, { member_id: 17 }))
				expect(input).not.to.have.property("member_id")
				done()
			} catch (failure) { done(failure) }
		})
		expect(returned).to.equal(undefined)
	})

	it("sends zero and the maximum safe integer exactly in both locations", async () => {
		for (const memberId of [0, Number.MAX_SAFE_INTEGER]) {
			outgoing = []
			await client.AddressBook.createForMember(memberId, Object.freeze({ cached_lat: 0, cached_lng: 0 }))
			expectWire(memberId, { cached_lat: 0, cached_lng: 0, member_id: memberId })
		}
	})

	it("uses the configured V4 base URL and prefix", async () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl: "https://example.invalid/custom" })
		await client.AddressBook.createForMember(17, contact)
		expectWire(17, contact, "example.invalid", "/custom")
	})

	it("rejects conflicting or nonnumeric body ownership without a request", async () => {
		for (const memberId of [18, "17", null, false]) {
			const input = Object.freeze({ member_id: memberId })
			await client.AddressBook.createForMember(17, input).then(() => { throw new Error("Expected rejection") },
				error => expect(error).to.be.instanceOf(Route4MeValidationError))
			expect(input.member_id).to.equal(memberId)
		}
		expect(outgoing).to.have.length(0)
	})

	it("rejects invalid and unsafe explicit IDs before requesting", async () => {
		for (const memberId of [undefined, null, "17", -1, 1.5, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1, {}, false]) {
			await client.AddressBook.createForMember(memberId, contact).then(() => { throw new Error("Expected rejection") },
				error => expect(error).to.be.instanceOf(Route4MeValidationError))
		}
		expect(outgoing).to.have.length(0)
	})

	it("rejects unsupported contact values and custom serializers", async () => {
		for (const input of [undefined, null, [], "contact", 17, new Date(0), { toJSON: () => ({ member_id: 18 }) }]) {
			await client.AddressBook.createForMember(17, input).then(() => { throw new Error("Expected rejection") },
				error => expect(error).to.be.instanceOf(Route4MeValidationError))
		}
		expect(outgoing).to.have.length(0)
	})

	it("preserves own prototype-named fields without changing root ownership", async () => {
		const nested = Object.freeze({ toJSON: () => ({ member_id: 99 }) })
		const input = Object.create(null)
		input.address_1 = "Synthetic location"
		input.cached_lat = 0
		input.cached_lng = 0
		input.__proto__ = nested
		Object.freeze(input)
		await client.AddressBook.createForMember(17, input)
		const expected = JSON.parse('{"address_1":"Synthetic location","cached_lat":0,"cached_lng":0,"__proto__":{"member_id":99},"member_id":17}')
		expectWire(17, expected)
		expect(Object.getPrototypeOf(input)).to.equal(null)
		expect(input.__proto__).to.equal(nested)
		expect(input).not.to.have.property("member_id")
	})

	it("delivers contact serialization failures without sending a request", async () => {
		const input = { address_1: "Synthetic location" }
		input.circular = input
		Object.freeze(input)
		await client.AddressBook.createForMember(17, input).then(() => { throw new Error("Expected rejection") },
			error => expect(error).to.be.instanceOf(Route4MeValidationError))
		expect(outgoing).to.have.length(0)
		expect(input.circular).to.equal(input)
	})

	it("delivers validation errors asynchronously to callbacks", done => {
		let returned = false
		new Route4Me(apiKey).AddressBook.createForMember(18, contact, error => {
			try {
				expect(returned).to.equal(true)
				expect(error).to.be.instanceOf(Route4MeValidationError)
				expect(outgoing).to.have.length(0)
				done()
			} catch (failure) { done(failure) }
		})
		returned = true
	})

	it("retains the existing contact response validation context", async () => {
		let context
		client = new Route4Me(apiKey, { promise: true, validate: (data, ctx) => { context = ctx; return data } })
		expect(await client.AddressBook.createForMember(17, contact)).to.deep.equal(fixture)
		expect(context).to.equal("AddressBook.AddressBook")
	})

	it("propagates caller-validator failures", async () => {
		const failure = new Route4MeValidationError("Synthetic validation failure")
		client = new Route4Me(apiKey, { promise: true, validate: () => failure })
		await client.AddressBook.createForMember(17, contact).then(() => { throw new Error("Expected failure") },
			error => expect(error).to.equal(failure))
		expectWire(17, contact)
	})

	it("rejects HTTP failures without retrying", async () => {
		status = 403
		payload = { errors: ["Synthetic rejection"] }
		await client.AddressBook.createForMember(17, contact).then(() => { throw new Error("Expected failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire(17, contact)
	})

	it("delivers HTTP failures to callbacks", done => {
		status = 400
		new Route4Me(apiKey).AddressBook.createForMember(17, contact, error => {
			try {
				expect(error).to.be.instanceOf(Route4MeApiError)
				expectWire(17, contact)
				done()
			} catch (failure) { done(failure) }
		})
	})

	it("rejects transport failures without retrying", async () => {
		failTransport = true
		await client.AddressBook.createForMember(17, contact).then(() => { throw new Error("Expected failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire(17, contact)
	})

	it("rejects malformed JSON responses", async () => {
		invalidJson = true
		await client.AddressBook.createForMember(17, contact).then(() => { throw new Error("Expected failure") },
			error => expect(error).to.be.instanceOf(Route4MeApiError))
		expectWire(17, contact)
	})

	it("leaves existing create body ownership and query behavior unchanged", async () => {
		expect(await client.AddressBook.create(contact)).to.deep.equal(fixture)
		expect(outgoing).to.have.length(1)
		expect(outgoing[0].options.path).to.equal("/api.v4/address_book.php?api_key=" + apiKey)
		expect(JSON.parse(outgoing[0].body)).to.deep.equal(contact)
	})

	it("imports the example without requests and uses a frozen environment", async () => {
		const main = require("../examples/AddressBook/create-contact-for-member")
		expect(outgoing).to.have.length(0)
		const environment = Object.freeze({ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_MEMBER_ID: "17",
			ROUTE4ME_CONTACT_JSON: JSON.stringify(contact) })
		expect(await main(environment)).to.deep.equal(fixture)
		expectWire(17, contact)
		expect(environment.ROUTE4ME_MEMBER_ID).to.equal("17")
	})

	it("rejects missing or invalid example input before requesting", async () => {
		const main = require("../examples/AddressBook/create-contact-for-member")
		for (const input of [{}, { ROUTE4ME_API_KEY: apiKey },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_MEMBER_ID: "17" },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_MEMBER_ID: "1.5", ROUTE4ME_CONTACT_JSON: "{}" },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_MEMBER_ID: "9007199254740993", ROUTE4ME_CONTACT_JSON: "{}" },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_MEMBER_ID: "17", ROUTE4ME_CONTACT_JSON: "{" },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_MEMBER_ID: "17", ROUTE4ME_CONTACT_JSON: '{"member_id":18}' }]) {
			await main(input).then(() => { throw new Error("Expected example rejection") },
				error => expect(error).to.be.instanceOf(Error))
		}
		expect(outgoing).to.have.length(0)
	})
})
