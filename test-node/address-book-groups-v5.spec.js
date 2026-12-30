"use strict"

const assert = require("assert")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const sdk = require("../src")
const saMock = require("superagent-mocker")(require("superagent"))

describe("V5 address book groups serialized requests", () => {
	const key = "1".repeat(32)
	let sent
	let response
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		sent = null
		response = { results: [], total: 0 }
		transport = sinon.stub(https, "request").callsFake(options => {
			const req = new EventEmitter()
			const headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
			req.getHeader = name => headers[name.toLowerCase()]
			req.abort = () => req
			req.end = body => {
				sent = { method: options.method, host: options.hostname || options.host,
					path: options.path, headers, body }
				process.nextTick(() => {
					const res = new PassThrough()
					res.statusCode = 200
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

	for (const custom of [false, true]) {
		it(`sends a genuinely bodyless GET using the ${custom ? "custom" : "default"} V5 base`, async () => {
			const options = { promise: true }
			if (custom) options.baseUrl5 = "https://example.invalid/alternate"
			const client = sdk(key, options)
			const result = await client.AddressBookGroups.listV5()
			assert.deepStrictEqual(result, response)
			assert.strictEqual(sent.method, "GET")
			assert.strictEqual(sent.host, custom ? "example.invalid" : "wh.route4me.com")
			assert.strictEqual(sent.path, (custom ? "/alternate" : "/modules") + "/api/v5.0/address-book/groups")
			assert.strictEqual(sent.headers.authorization, "Bearer " + key)
			assert.ok(sent.body == null, "GET must not serialize the JSON text null")
			assert.ok(!sent.headers["content-length"])
		})
	}

	it("serializes the filter as JSON with display in the query and bearer authentication only", async () => {
		const client = sdk(key, { promise: true })
		const data = Object.freeze({ rules: Object.freeze({ condition: "AND", rules: Object.freeze([]) }),
			fields: Object.freeze(["address_1", "address_id"]), offset: 0 })
		response = { results: [], total: 0, fields: ["address_1", "address_id"] }
		const result = await client.AddressBookGroups.filterContacts(data, Object.freeze({ display: "unrouted" }))
		assert.deepStrictEqual(result, response)
		assert.strictEqual(sent.host, "wh.route4me.com")
		assert.strictEqual(sent.method, "POST")
		assert.strictEqual(sent.path, "/modules/api/v5.0/address-book/groups/filter/all?display=unrouted")
		assert.strictEqual(sent.headers.authorization, "Bearer " + key)
		assert.strictEqual(sent.headers["content-type"], "application/json")
		assert.deepStrictEqual(JSON.parse(sent.body), data)
	})

	it("preserves the legacy V4 list transport when omitBody is not requested", async () => {
		response = []
		const client = sdk(key, { promise: true })
		await client.AddressBookGroups.list()
		assert.strictEqual(sent.path, "/api.v4/address_book_group.php?api_key=" + key)
		assert.strictEqual(sent.headers.authorization, undefined)
		assert.strictEqual(sent.body, "null")
	})

	it("imports the V5 example without constructing a request", () => {
		const path = require.resolve("../examples/AddressBookGroups/address-book-groups-v5")
		delete require.cache[path]
		const example = require(path)
		assert.strictEqual(typeof example.listGroups, "function")
		assert.strictEqual(typeof example.findMainStreetContacts, "function")
		assert.strictEqual(sent, null)
	})

	it("lets the caller explicitly run each example with their promise client", async () => {
		const calls = []
		const example = require("../examples/AddressBookGroups/address-book-groups-v5")
		const client = { AddressBookGroups: {
			listV5: (...args) => { calls.push(["listV5", args]); return Promise.resolve(response) },
			filterContacts: (...args) => { calls.push(["filterContacts", args]); return Promise.resolve(response) },
		} }
		assert.strictEqual(await example.listGroups(client), response)
		assert.strictEqual(await example.findMainStreetContacts(client), response)
		assert.deepStrictEqual(calls, [["listV5", []], ["filterContacts", [{
			rules: { condition: "AND", rules: [
				{ id: "address_1", field: "address_1", operator: "contains", value: "Main St" },
			] }, fields: ["address_id", "address_1"], limit: 50, offset: 0,
		}, { display: "routed" }]]])
		assert.strictEqual(sent, null)
	})
})
