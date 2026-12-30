"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const sinon = require("sinon")

const helper = require("../helper")
const { Route4Me } = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const baseUrl = "https://wh.route4me.com/modules"
const catalogPath = "/api/v5.0/telematics/vendors/all"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	let sendSpy

	beforeEach(() => {
		sendSpy = sinon.spy(request.Request.prototype, "send")
		req = null
		response = { data: [{ id: "55", name: "Example Fleet", is_integrated: true }] }
		saMock.get("*", (r) => {
			req = r
			req.method = "GET"
			return { body: response }
		})
	})

	afterEach(() => {
		saMock.clearRoutes()
		sinon.restore()
	})

	function expectBearerRequest(path, query) {
		expect(req.url).to.equal(baseUrl + path)
		expect(req.method).to.equal("GET")
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.query).to.deep.equal(query)
		expect(req.query).not.to.have.property("api_key")
		expect(sendSpy.called).to.equal(false)
		expect(req.body || {}).to.deep.equal({})
	}

	it("lists the catalog with a callback and no query credentials", (done) => {
		const client = new Route4Me(testApiKey)
		client.TelematicsVendorsV5.list((error, result) => {
			expect(error).to.be.null
			expect(result).to.deep.equal(response)
			expectBearerRequest(catalogPath, {})
			done()
		})
	})

	it("lists the catalog in promise mode with omitted options", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return client.TelematicsVendorsV5.list().then((result) => {
			expect(result).to.deep.equal(response)
			expectBearerRequest(catalogPath, {})
		})
	})

	it("preserves frozen filters and sends booleans and bracketed feature arrays", (done) => {
		const filters = Object.freeze({
			search: "fleet",
			country: "US",
			feature: "satellite",
			features: Object.freeze([29, "30"]),
			size: "global",
			is_integrated: true,
			display_hidden: false,
			page: 2,
			per_page: 50,
		})
		const querySpy = sinon.spy(request.Request.prototype, "query")
		const client = new Route4Me(testApiKey)
		client.TelematicsVendorsV5.list(filters, (error, result) => {
			expect(error).to.be.null
			expect(result).to.deep.equal(response)
			expectBearerRequest(catalogPath, {
				search: "fleet", country: "US", feature: "satellite", size: "global",
				"features[]": "29,30", is_integrated: "1", display_hidden: "0",
				page: "2", per_page: "50",
			})
			// The mock stringifies arrays; inspect the array passed to Superagent before that conversion.
			const sentFeatures = querySpy.firstCall.args[0]["features[]"]
			expect(sentFeatures).to.deep.equal([29, "30"])
			expect(sentFeatures).not.to.equal(filters.features)
			expect(filters.is_integrated).to.equal(true)
			expect(filters.display_hidden).to.equal(false)
			expect(filters).not.to.have.property("api_key")
			done()
		})
	})

	it("omits null filters and preserves false integration filters", (done) => {
		const client = new Route4Me(testApiKey)
		client.TelematicsVendorsV5.list({ search: null, features: null, is_integrated: false, display_hidden: true },
			(error) => {
				expect(error).to.be.null
				expectBearerRequest(catalogPath, { is_integrated: "0", display_hidden: "1" })
				done()
			})
	})

	it("searches by text without adding a second credential", (done) => {
		const client = new Route4Me(testApiKey)
		client.TelematicsVendorsV5.search("fleet & tracking", (error) => {
			expect(error).to.be.null
			expectBearerRequest(catalogPath, { search: "fleet & tracking" })
			done()
		})
	})

	it("searches by typed filters in promise mode and ignores unknown fields", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		const filters = Object.freeze({ country: "GB", is_integrated: true, api_key: "not-a-catalog-filter" })
		return client.TelematicsVendorsV5.search(filters).then((result) => {
			expect(result).to.deep.equal(response)
			expectBearerRequest(catalogPath, { country: "GB", is_integrated: "1" })
			expect(filters.api_key).to.equal("not-a-catalog-filter")
		})
	})

	const promiseModes = [false, true]
	promiseModes.forEach((promise) => {
		it(`gets one vendor in ${promise ? "promise" : "callback"} mode`, (done) => {
			response = { id: 55, title: "Example Fleet", credentials: [{ name: "username", is_required: true }] }
			const client = new Route4Me(testApiKey, { promise })
			const check = (result) => {
				expect(result).to.deep.equal(response)
				expectBearerRequest("/api/v5.0/telematics/vendors", { vendor_id: "55" })
			}
			if (promise) {
				client.TelematicsVendorsV5.get(55).then((result) => {
					check(result)
					done()
				}).catch(done)
			} else {
				client.TelematicsVendorsV5.get("55", (error, result) => {
					expect(error).to.be.null
					check(result)
					done()
				})
			}
		})
	})

	it("keeps query authentication for existing V4 methods", (done) => {
		const client = new Route4Me(testApiKey)
		client.Optimizations.get("optimization-123", (error) => {
			expect(error).to.be.null
			expect(req.query.api_key).to.equal(testApiKey)
			expect(req.headers).not.to.have.property("authorization")
			done()
		})
	})

	it("keeps query authentication for existing V5 methods", (done) => {
		const client = new Route4Me(testApiKey)
		client.VehiclesV5.list((error) => {
			expect(error).to.be.null
			expect(req.query.api_key).to.equal(testApiKey)
			expect(req.headers).not.to.have.property("authorization")
			done()
		})
	})

	it("omits a pre-existing api_key query field in bearer mode without mutating it", (done) => {
		const client = new Route4Me(testApiKey)
		const query = Object.freeze({ api_key: "old-query-value", page: 1 })
		client.TelematicsVendorsV5.r._makeRequest5({
			method: "GET", path: catalogPath, qs: query, bearerAuth: true, omitBody: true, validationContext: null,
		}, (error) => {
			expect(error).to.be.null
			expectBearerRequest(catalogPath, { page: "1" })
			expect(query.api_key).to.equal("old-query-value")
			done()
		})
	})

	it("uses the configured V5 base URL", (done) => {
		const client = new Route4Me(testApiKey, { baseUrl5: "https://example.invalid/modules" })
		client.TelematicsVendorsV5.list(null, (error) => {
			expect(error).to.be.null
			expect(req.url).to.equal("https://example.invalid/modules" + catalogPath)
			expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
			expect(req.query).to.deep.equal({})
			done()
		})
	})

	const invalidFilters = [false, "fleet", [], { search: 1 }, { features: "gps" },
		{ features: ["gps"] }, { is_integrated: "false" }, { display_hidden: 0 },
		{ page: 0 }, { page: 1.5 }, { per_page: 501 }]
	it("does not list vendors when the connection ID is missing", (done) => {
		const client = new Route4Me(testApiKey)
		client.TelematicsVendorsV5.get(undefined, (error) => {
			expect(error.message).to.contain("vendor_id")
			expect(req).to.be.null
			done()
		})
	})

	invalidFilters.forEach((filters, index) => {
		it(`reports invalid filter case ${index + 1} before a request`, (done) => {
			const client = new Route4Me(testApiKey)
			client.TelematicsVendorsV5.list(filters, (error, result) => {
				expect(error).to.be.an.instanceof(Error)
				expect(result).to.be.undefined
				expect(req).to.be.null
				done()
			})
		})
	})

	it("rejects invalid filters in promise mode before a request", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return client.TelematicsVendorsV5.search({ is_integrated: "false" }).then(() => {
			throw new Error("Expected invalid filters to reject")
		}, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
		})
	})

	it("preserves custom response validation errors", () => {
		const validationError = new Error("Invalid vendor response")
		const client = new Route4Me(testApiKey, {
			promise: true,
			validate: () => validationError,
		})
		return client.TelematicsVendorsV5.get(55).then(() => {
			throw new Error("Expected response validation to reject")
		}, (error) => {
			expect(error).to.equal(validationError)
		})
	})
})
