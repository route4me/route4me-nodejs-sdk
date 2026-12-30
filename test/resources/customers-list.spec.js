"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me, Route4MeApiError, Route4MeError } = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const baseUrl = "https://wh.route4me.com/modules"

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	let client

	beforeEach(() => {
		req = null
		status = 200
		response = { items: [{ customer_id: "customer-123", name: "Example Customer", status: 0 }],
			total: 1, extra: { preserved: true } }
		client = new Route4Me(testApiKey, { promise: true })
		saMock.clearRoutes()
		saMock.post("*", (r) => { req = r; return { status, body: response } })
	})

	afterEach(() => saMock.clearRoutes())

	function expectListRequest(body, host) {
		expect(req.method).to.equal("POST")
		expect(req.url).to.equal((host || baseUrl) + "/api/v5.0/customers/list")
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal({})
		expect(req.body).to.deep.equal(body)
	}

	it("posts frozen filters and sorting pairs and preserves the complete response", () => {
		const filters = Object.freeze({ search_query: "Example", view_mode: "list",
			customer_id: Object.freeze(["customer-123"]), name: Object.freeze(["Example Customer"]),
			external_id: Object.freeze(["external-1"]), status: Object.freeze([0, 1]),
			currency: Object.freeze(["USD"]), facility_ids: Object.freeze(["facility-1"]) })
		const orderBy = Object.freeze([Object.freeze(["name", "asc"]),
			Object.freeze(["created_timestamp", "desc"])])
		const fields = Object.freeze(["customer_id", "name"])
		const parameters = Object.freeze({ filters, order_by: orderBy, fields,
			page: 2, per_page: 15, future_option: false })
		return client.Customers.list(parameters).then((result) => {
			expectListRequest(parameters)
			expect(result).to.deep.equal(response)
			expect(parameters.filters).to.equal(filters)
			expect(parameters.order_by).to.equal(orderBy)
			expect(parameters.fields).to.equal(fields)
			expect(parameters).not.to.have.property("api_key")
		})
	})

	it("supports a callback with explicit list parameters", (done) => {
		const parameters = { filters: { status: [0] }, page: 1, per_page: 5, fields: [] }
		new Route4Me(testApiKey).Customers.list(parameters, (err, result) => {
			expect(err).to.be.null
			expect(result).to.deep.equal(response)
			expectListRequest(parameters)
			done()
		})
	})

	it("supports omitted promise parameters and preserves an empty items array", () => {
		response = { items: [], total: 0 }
		return client.Customers.list().then((result) => {
			expectListRequest({})
			expect(result).to.deep.equal(response)
		})
	})

	it("supports a callback as the only argument", (done) => {
		new Route4Me(testApiKey).Customers.list((err, result) => {
			expect(err).to.be.null
			expect(result).to.deep.equal(response)
			expectListRequest({})
			done()
		})
	})

	it("accepts null optional parameters", () => client.Customers.list(null).then(() => {
		expectListRequest({})
	}))

	it("uses the configured V5 host", () => {
		client = new Route4Me(testApiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.Customers.list({ page: 3 }).then(() => {
			expectListRequest({ page: 3 }, "https://example.invalid/modules")
		})
	})

	it("rejects non-object parameters before sending a request", () => {
		;[[], "customers", 1, false].forEach((parameters) => {
			expect(() => client.Customers.list(parameters)).to.throw(Route4MeError)
		})
		expect(req).to.be.null
	})

	it("rejects HTTP failures in promise mode", () => {
		status = 403
		response = { message: "Forbidden" }
		return client.Customers.list({}).then(() => {
			throw new Error("Expected failed request to reject")
		}, (err) => expect(err).to.be.instanceOf(Route4MeApiError))
	})

	it("passes HTTP failures to callbacks", (done) => {
		status = 403
		response = { message: "Forbidden" }
		new Route4Me(testApiKey).Customers.list({}, (err) => {
			expect(err).to.be.instanceOf(Route4MeApiError)
			done()
		})
	})

	it("imports the listing example without requests and sends its bounded query", () => {
		const examples = require("../../code-examples/customers")
		expect(req).to.be.null
		return examples.listCustomers(client).then((result) => {
			expectListRequest({ filters: { status: [1] }, order_by: [["name", "asc"]],
				page: 1, per_page: 10, fields: ["customer_id", "name"] })
			expect(result).to.deep.equal(response)
		})
	})
})
