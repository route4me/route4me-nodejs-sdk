"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const endpoint = "https://wh.route4me.com/modules/api/v5.0/notes/custom-types"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	const values = Object.freeze(["English", "French"])
	const data = Object.freeze({ note_custom_type: "Language", note_custom_type_values: values,
		note_custom_field_type: 1 })

	beforeEach(() => {
		req = null
		response = { data: [] }
		const methods = ["get", "post"]
		methods.forEach((method) => {
			saMock[method]("*", (r) => {
				req = r
				req.method = method.toUpperCase()
				return { body: response }
			})
		})
	})

	afterEach(() => saMock.clearRoutes())

	it("creates a custom type with a JSON body and bearer authentication", (done) => {
		const client = new route4me.Route4Me(testApiKey)
		response = { data: [{ note_custom_type_id: 7, note_custom_type: "Language" }] }
		client.Notes.createCustomType(data, (err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal(response)
			expect(req.url).to.equal(endpoint)
			expect(req.method).to.equal("POST")
			expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
			expect(req.headers["content-type"]).to.equal("application/json")
			expect(req.query).to.deep.equal({})
			expect(req.body).to.deep.equal(data)
			expect(data.note_custom_type_values).to.equal(values)
			done()
		})
	})

	it("lists an empty collection through a callback without query credentials", (done) => {
		const client = new route4me.Route4Me(testApiKey)
		client.Notes.listCustomTypes((err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal({ data: [] })
			expect(req.url).to.equal(endpoint)
			expect(req.method).to.equal("GET")
			expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
			expect(req.query).to.deep.equal({})
			expect(req.body).to.equal(null)
			done()
		})
	})

	it("supports creating a custom type with promises", async () => {
		const client = new route4me.Route4Me(testApiKey, { promise: true })
		response = { data: [{ note_custom_type: "Language" }], meta: { total: 1 } }
		const result = await client.Notes.createCustomType(data)
		expect(result).to.deep.equal(response)
		expect(req.url).to.equal(endpoint)
		expect(req.body).to.deep.equal(data)
	})

	it("respects a custom V5 base path when listing with promises", async () => {
		const client = new route4me.Route4Me(testApiKey, {
			promise: true, baseUrl5: "https://notes.example.invalid/custom-prefix",
		})
		response = { data: [{ note_custom_type_id: 7 }], meta: { total: 1 } }
		const result = await client.Notes.listCustomTypes()
		expect(result).to.deep.equal(response)
		expect(req.url).to.equal("https://notes.example.invalid/custom-prefix/api/v5.0/notes/custom-types")
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.query).to.deep.equal({})
	})

	it("keeps existing route-note query authentication after a custom-type request", async () => {
		const client = new route4me.Route4Me(testApiKey, { promise: true })
		await client.Notes.listCustomTypes()
		await client.Notes.create({ routeId: "example-route", note: "Delivery complete" })
		expect(req.url).to.equal("https://api.route4me.com/actions/addRouteNotes.php")
		expect(req.query.api_key).to.equal(testApiKey)
		expect(req.headers).not.to.have.property("authorization")
	})

	it("removes a stale query key from bearer requests without mutating caller options", async () => {
		const client = new route4me.Route4Me(testApiKey, { promise: true })
		const query = Object.freeze({ api_key: "caller-owned-placeholder", offset: 0 })
		await client.Notes.r._makeRequest5({ method: "GET", path: "/api/v5.0/notes/custom-types",
			bearerAuth: true, qs: query, validationContext: null })
		expect(req.query).to.deep.equal({ offset: "0" })
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(query).to.deep.equal({ api_key: "caller-owned-placeholder", offset: 0 })
	})
})
