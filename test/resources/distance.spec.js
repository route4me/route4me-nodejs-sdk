"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")

describe("Geocoding.calculateDistance", () => {
	const baseUrl = "https://distance.example"
	const path = "/api/distance.php"
	const start = "{lat:40.70, lng:-74.00}"
	const end = "{lat:40.72, lng:-73.98}"
	let calls
	let response

	beforeEach(() => {
		calls = []
		response = { text: "12.5", body: {} }
		mock.get("*", req => {
			calls.push(req)
			return response
		})
	})
	afterEach(() => mock.clearRoutes())

	it("sends both position strings in the V4 query and returns text", done => {
		const client = route4me("example", { baseUrl })
		client.Geocoding.calculateDistance(start, end, (err, value) => {
			if (err) return done(err)
			assert.strictEqual(value, "12.5")
			assert.strictEqual(calls[0].url, baseUrl + path)
			assert.deepStrictEqual(calls[0].query, { start, end, api_key: "example" })
			assert.strictEqual(calls[0].body, null)
			done()
		})
	})

	it("delivers the plain-text API message through a promise", async () => {
		response = { text: "Missing or invalid start and end address.", body: {} }
		const client = route4me("example", { promise: true })
		assert.strictEqual(await client.Geocoding.calculateDistance("A & B", "C / D"), response.text)
		assert.strictEqual(calls[0].query.start, "A & B")
	})

	it("passes the text to the configured response validator", async () => {
		const client = route4me("example", { promise: true, validate: value => "validated " + value })
		assert.strictEqual(await client.Geocoding.calculateDistance(start, end), "validated 12.5")
	})

	it("keeps parsed JSON responses for other geocoding methods", async () => {
		response = { text: '{"example":true}', body: { example: true } }
		const client = route4me("example", { promise: true })
		assert.deepStrictEqual(await client.Geocoding.forward("Example address"), response.body)
	})

	it("rejects missing positions before sending a request", async () => {
		const client = route4me("example", { promise: true })
		await assert.rejects(client.Geocoding.calculateDistance(undefined, end), /start and end/)
		await assert.rejects(client.Geocoding.calculateDistance(start, " "), /start and end/)
		assert.strictEqual(calls.length, 0)
	})

	it("delivers an early input error to the callback", done => {
		const client = route4me("example")
		client.Geocoding.calculateDistance(start, null, err => {
			assert.match(err.message, /start and end/)
			assert.strictEqual(calls.length, 0)
			done()
		})
	})
})
