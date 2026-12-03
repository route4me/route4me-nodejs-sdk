"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const endpoint = "https://wh.route4me.com/modules/api/v5.0/address-book/locations"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	const filters = Object.freeze({ search_query: "Depot", is_depot: Object.freeze([false]) })
	const options = Object.freeze({ filters, page: 1, per_page: 10,
		selected_fields: Object.freeze(["address_id", "address_alias"]) })

	beforeEach(() => {
		req = null
		response = { body: { items: [], total: 0 } }
		saMock.post("*", (r) => {
			req = r
			req.method = "POST"
			return response
		})
	})

	afterEach(() => saMock.clearRoutes())

	const cases = [
		{ name: "listCombined", suffix: "/list/combined", body: options,
			reply: { data: [], config: { columns: [] } } },
		{ name: "list", suffix: "/list", body: options, reply: { items: [], total: 0 } },
		{ name: "getClustering", suffix: "/clustering",
			body: Object.freeze({ filters, clustering: Object.freeze({ zoom: 10 }), with_clusters: false }),
			reply: { clusters: [], locations: [] } },
		{ name: "getHeatmap", suffix: "/heatmap", body: Object.freeze({ filters, zoom: 0 }), reply: { data: [] } },
		{ name: "getTerritories", suffix: "/territories",
			body: Object.freeze({ filters, territories_page: 1, territories_per_page: 10,
				territories_search_query: "Depot" }), reply: { items: [], total: 0 } },
		{ name: "getExportColumns", suffix: "/export/columns",
			body: Object.freeze({ address_ids: Object.freeze([1]), excluded_ids: Object.freeze([]) }),
			reply: [{ key: "address_id", label: "Address ID" }] },
	]

	cases.forEach((operation) => {
		it(`${operation.name} posts its documented JSON using bearer authentication`, (done) => {
			const client = new route4me.Route4Me(apiKey)
			response.body = operation.reply
			const before = JSON.stringify(operation.body)
			client.Locations[operation.name](operation.body, (err, result) => {
				expect(err).not.exist
				expect(result).to.deep.equal(operation.reply)
				expect(req.method).to.equal("POST")
				expect(req.url).to.equal(endpoint + operation.suffix)
				expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
				expect(req.query).to.deep.equal({})
				expect(req.body).to.deep.equal(operation.body)
				expect(JSON.stringify(operation.body)).to.equal(before)
				done()
			})
		})
	})

	it("accepts a callback without optional location filters", (done) => {
		const client = new route4me.Route4Me(apiKey)
		client.Locations.list((err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal({ items: [], total: 0 })
			expect(req.body).to.deep.equal({})
			done()
		})
	})

	it("uses a configured V5 base path in promise mode", async () => {
		const client = new route4me.Route4Me(apiKey, {
			promise: true, baseUrl5: "https://locations.example.invalid/custom-prefix",
		})
		const result = await client.Locations.listCombined()
		expect(result).to.deep.equal(response.body)
		expect(req.url).to.equal("https://locations.example.invalid/custom-prefix/api/v5.0/address-book/locations/list/combined")
		expect(req.body).to.deep.equal({})
	})

	it("returns export acceptance and tracking headers with an empty response body", (done) => {
		const client = new route4me.Route4Me(apiKey)
		const location = "/modules/api/v5.0/address-book/locations/export/status/example-job"
		response = { statusCode: 202, headers: { location } }
		const data = Object.freeze({ address_ids: Object.freeze([1]), columns: Object.freeze(["address_id"]),
			filename: "locations.csv", format: "csv", tz: "UTC" })
		client.Locations.export(data, (err, result) => {
			expect(err).not.exist
			expect(result.status).to.equal(202)
			expect(result.location).to.equal(location)
			expect(result.jobId).to.equal("")
			expect(result.data).not.exist
			expect(req.url).to.equal(`${endpoint}/export`)
			expect(req.body).to.deep.equal(data)
			expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
			expect(req.query).to.deep.equal({})
			done()
		})
	})

	it("preserves an export JSON reply and X-Job-Id with promises", async () => {
		const client = new route4me.Route4Me(apiKey, { promise: true })
		response = { statusCode: 202, headers: { "x-job-id": "example-job" }, body: { status: true } }
		const result = await client.Locations.export({ address_ids: [1], format: "csv" })
		expect(result).to.deep.equal({ data: { status: true }, status: 202, jobId: "example-job", location: "" })
	})
})
