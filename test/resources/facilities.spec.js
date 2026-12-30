"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const facility = { facility_id: "facility-123", facility_alias: "Example depot" }
const update = Object.freeze({
	facility_alias: "Updated depot", address: "Example address",
	coordinates: Object.freeze({ lat: 0, lng: 0 }),
	facility_types: Object.freeze([Object.freeze({ facility_type_id: 1, is_default: true })]),
	status: 2,
})
const create = Object.freeze({
	facility_alias: "New depot", address: "Example address",
	coordinates: Object.freeze({ lat: 0, lng: 0 }),
	facility_types: Object.freeze([Object.freeze({ facility_type_id: 1, is_default: false }),
		Object.freeze({ facility_type_id: 2, is_default: true })]),
	status: 1,
})

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	beforeEach(() => {
		req = null
		status = 200
		response = { data: [facility], current_page: 1 }
		const verbs = ["get", "post", "put", "del"]
		verbs.forEach((verb) => {
			saMock[verb]("*", (r) => {
				req = r
				req.method = "del" === verb ? "DELETE" : verb.toUpperCase()
				return { status, body: response }
			})
		})
	})
	afterEach(() => saMock.clearRoutes())

	function expectFacilityRequest(client, method, suffix, query, body) {
		expect(req.url).to.equal(client.baseUrl5() + "/api/v5.0/facilities" + suffix)
		expect(req.method).to.equal(method)
		expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal(query || {})
		expect(req.query).not.to.have.property("api_key")
		expect(req.body).to.deep.equal(body || null)
	}

	const operations = [
		{ name: "create", method: "POST", suffix: "", args: [create], body: create, response: facility },
		{ name: "list", method: "GET", suffix: "", args: [], response: { data: [facility], current_page: 1 } },
		{ name: "get", method: "GET", suffix: "/facility-123", args: ["facility-123"], response: facility },
		{ name: "update", method: "PUT", suffix: "/facility-123", args: ["facility-123", update], body: update, response: facility },
		{ name: "remove", method: "DELETE", suffix: "/facility-123", args: ["facility-123"], response: [] },
		{ name: "list-types", method: "GET", suffix: "/types", args: [], response: { data: [{ facility_type_id: 1 }] } },
		{ name: "get-type", method: "GET", suffix: "/types/1", args: [1], response: { facility_type_id: 1 } },
	]
	operations.forEach((operation) => {
		const example = require(`../../examples/Facilities/${operation.name}`)
		const modes = [false, true]
		modes.forEach((promise) => {
			it(`${operation.name} example supports ${promise ? "promise" : "callback"} callers`, (done) => {
				response = operation.response
				const client = new Route4Me(apiKey, { promise })
				const check = (result) => {
					expect(result).to.deep.equal(response)
					expectFacilityRequest(client, operation.method, operation.suffix, {}, operation.body)
				}
				if (promise) {
					example(client, ...operation.args).then((result) => { check(result); done() }).catch(done)
				} else {
					example(client, ...operation.args, (error, result) => {
						expect(error).to.be.null
						check(result)
						done()
					})
				}
			})
		})
	})

	it("preserves a frozen creation payload and the configured V5 base URL", () => {
		const original = JSON.stringify(create)
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.Facilities.create(create).then(() => {
			expectFacilityRequest(client, "POST", "", {}, create)
			expect(JSON.stringify(create)).to.equal(original)
			expect(create).not.to.have.property("api_key")
		})
	})

	it("omits optional creation status while sending a default type", () => {
		const data = Object.freeze({
			facility_alias: "New depot", address: "Example address",
			coordinates: Object.freeze({ lat: 0, lng: 0 }),
			facility_types: Object.freeze([Object.freeze({ facility_type_id: 1, is_default: true })]),
		})
		const client = new Route4Me(apiKey, { promise: true })
		return client.Facilities.create(data).then(() => {
			expectFacilityRequest(client, "POST", "", {}, data)
			expect(req.body).not.to.have.property("status")
			expect(req.body.facility_types[0].is_default).to.equal(true)
		})
	})

	const creationFields = ["facility_alias", "address", "coordinates", "facility_types"]
	creationFields.forEach((field) => {
		it(`rejects a creation payload missing ${field} without sending`, () => {
			const data = Object.assign({}, create)
			delete data[field]
			return new Route4Me(apiKey, { promise: true }).Facilities.create(data).then(() => {
				throw new Error("Expected missing creation field to reject")
			}, (error) => {
				expect(error.message).to.contain(field)
				expect(req).to.be.null
			})
		})
	})

	it("rejects an absent creation payload through the callback", (done) => {
		new Route4Me(apiKey).Facilities.create(undefined, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
			done()
		})
	})

	it("rejects an array creation payload through the promise", () => {
		return new Route4Me(apiKey, { promise: true }).Facilities.create([create]).then(() => {
			throw new Error("Expected an object payload")
		}, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
		})
	})

	it("copies frozen filters and respects the configured V5 base URL", () => {
		const filters = Object.freeze({ page: 2, per_page: 25, status: 2, search_query: "Depot" })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.Facilities.list(filters).then(() => {
			expectFacilityRequest(client, "GET", "", { page: "2", per_page: "25", "filters[status][]": "2", search_query: "Depot" })
			expect(filters).not.to.have.property("api_key")
		})
	})

	it("omits null filters and preserves empty search text", (done) => {
		const client = new Route4Me(apiKey)
		client.Facilities.list({ page: null, status: undefined, search_query: "" }, (error) => {
			expect(error).to.be.null
			expectFacilityRequest(client, "GET", "", { search_query: "" })
			done()
		})
	})

	it("encodes the facility ID as one URL segment", () => {
		const client = new Route4Me(apiKey, { promise: true })
		return client.Facilities.get("depot ?#%").then(() => expectFacilityRequest(client, "GET", "/depot%20%3F%23%25"))
	})

	const invalidIds = [undefined, "", "..", "a/b", "a\\b", "a;b"]
	invalidIds.forEach((id, index) => {
		it(`rejects invalid deletion ID case ${index + 1} before sending`, (done) => {
			new Route4Me(apiKey).Facilities.remove(id, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
				done()
			})
		})
	})

	const fields = ["facility_alias", "address", "coordinates", "facility_types", "status"]
	fields.forEach((field) => {
		it(`rejects a PUT body missing ${field}`, () => {
			const data = Object.assign({}, update)
			delete data[field]
			return new Route4Me(apiKey, { promise: true }).Facilities.update("facility-123", data).then(() => {
				throw new Error("Expected missing required field to reject")
			}, (error) => {
				expect(error.message).to.contain(field)
				expect(req).to.be.null
			})
		})
	})

	it("rejects an absent update body through the callback", (done) => {
		new Route4Me(apiKey).Facilities.update("facility-123", null, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
			done()
		})
	})

	const invalidFilters = [{ page: 0 }, { status: 1.5 }, { search_query: {} }]
	invalidFilters.forEach((filters, index) => {
		it(`rejects malformed list filters case ${index + 1}`, (done) => {
			new Route4Me(apiKey).Facilities.list(filters, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
				done()
			})
		})
	})

	it("rejects a noninteger facility type ID", () => {
		return new Route4Me(apiKey, { promise: true }).Facilities.getType(1.5).then(() => {
			throw new Error("Expected invalid type ID to reject")
		}, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
		})
	})

	it("keeps existing resources using query-key authentication", (done) => {
		new Route4Me(apiKey).AvoidanceZones.list((error) => {
			expect(error).to.be.null
			expect(req.query.api_key).to.equal(apiKey)
			expect(req.headers).not.to.have.property("authorization")
			done()
		})
	})

	const modes = [false, true]
	modes.forEach((promise) => {
		it(`propagates creation errors in ${promise ? "promise" : "callback"} mode`, (done) => {
			status = 422
			response = { message: "Invalid facility type" }
			const client = new Route4Me(apiKey, { promise })
			const check = (error) => {
				expect(error.name).to.equal("Route4MeApiError")
				expectFacilityRequest(client, "POST", "", {}, create)
				done()
			}
			if (promise) client.Facilities.create(create).then(() => done(new Error("Expected API error")), check).catch(done)
			else client.Facilities.create(create, check)
		})

		it(`propagates API errors in ${promise ? "promise" : "callback"} mode`, (done) => {
			status = 404
			response = { message: "Facility not found" }
			const client = new Route4Me(apiKey, { promise })
			const check = (error) => {
				expect(error.name).to.equal("Route4MeApiError")
				expectFacilityRequest(client, "GET", "/missing")
				done()
			}
			if (promise) client.Facilities.get("missing").then(() => done(new Error("Expected API error")), check).catch(done)
			else client.Facilities.get("missing", check)
		})
	})
})
