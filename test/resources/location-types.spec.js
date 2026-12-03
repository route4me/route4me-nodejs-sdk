"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const data = Object.freeze({ name: "Example type", description: "Example description", is_parent_type: true, is_child_type: false })

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	let status
	beforeEach(() => {
		req = null
		response = { data: [{ location_type_id: "type-123" }], current_page: 1 }
		status = 200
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

	function expectTypeRequest(client, method, suffix, query, body) {
		expect(req.url).to.equal(client.baseUrl5() + "/api/v5.0/address-book/locations/types" + suffix)
		expect(req.method).to.equal(method)
		expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal(query || {})
		expect(req.query).not.to.have.property("api_key")
		expect(req.body).to.deep.equal(body || null)
	}

	const operations = [
		{ name: "list", method: "GET", suffix: "", args: [], response: { data: [{ location_type_id: "type-123" }], current_page: 1 } },
		{ name: "get", method: "GET", suffix: "/type-123", args: ["type-123"], response: { location_type_id: "type-123" } },
		{ name: "create", method: "POST", suffix: "", args: [data], body: data, response: { data: { location_type_id: "new-type" } } },
		{ name: "update", method: "PUT", suffix: "/type-123", args: ["type-123", data], body: data, response: data },
		{ name: "remove", method: "DELETE", suffix: "/type-123", args: ["type-123"], response: { status: true } },
	]
	operations.forEach((operation) => {
		const example = require(`../../examples/LocationTypes/${operation.name}`)
		const modes = [false, true]
		modes.forEach((promise) => {
			it(`${operation.name} example supports ${promise ? "promise" : "callback"} callers`, (done) => {
				response = operation.response
				const client = new Route4Me(apiKey, { promise })
				const check = (result) => {
					expect(result).to.deep.equal(response)
					expectTypeRequest(client, operation.method, operation.suffix, {}, operation.body)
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

	it("serializes frozen nested filters with boolean flags and pagination", () => {
		const filters = Object.freeze({ is_parent_type: true, is_child_type: false, only_custom_types: true, search_query: "Depot & office" })
		const options = Object.freeze({ filters, page: 2, per_page: 25 })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.LocationTypes.list(options).then(() => {
			expectTypeRequest(client, "GET", "", {
				"filters[is_parent_type]": "1", "filters[is_child_type]": "0", "filters[only_custom_types]": "1",
				"filters[search_query]": "Depot & office", page: "2", per_page: "25",
			})
			expect(filters.is_child_type).to.equal(false)
			expect(options).not.to.have.property("api_key")
		})
	})

	it("omits null fields and retains false flags and empty text", (done) => {
		const client = new Route4Me(apiKey)
		client.LocationTypes.list({ page: null, filters: { is_parent_type: null, is_child_type: false, only_custom_types: undefined, search_query: "" } }, (error) => {
			expect(error).to.be.null
			expectTypeRequest(client, "GET", "", { "filters[is_child_type]": "0", "filters[search_query]": "" })
			done()
		})
	})

	it("encodes the location type ID as one URL segment", () => {
		const client = new Route4Me(apiKey, { promise: true })
		return client.LocationTypes.get("type ?#%").then(() => expectTypeRequest(client, "GET", "/type%20%3F%23%25"))
	})

	const invalidIds = [undefined, "", "..", "a/b", "a\\b", "a;b"]
	invalidIds.forEach((id, index) => {
		it(`rejects invalid deletion ID case ${index + 1} before sending`, (done) => {
			new Route4Me(apiKey).LocationTypes.remove(id, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
				done()
			})
		})
	})

	it("creates a type with both flags false and no description", async () => {
		const body = Object.freeze({ name: "Example", is_parent_type: false, is_child_type: false })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		await client.LocationTypes.create(body)
		expectTypeRequest(client, "POST", "", {}, body)
	})

	it("rejects creation without a child flag before sending a request", (done) => {
		new Route4Me(apiKey).LocationTypes.create({ name: "Example", is_parent_type: false }, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
			done()
		})
	})

	const invalidBodies = [null, { name: "" }, { name: "Type", is_parent_type: true }, { name: "Type", is_parent_type: true, is_child_type: 0 }]
	invalidBodies.forEach((body, index) => {
		it(`rejects incomplete or malformed update body case ${index + 1}`, () => {
			return new Route4Me(apiKey, { promise: true }).LocationTypes.update("type-123", body).then(() => {
				throw new Error("Expected invalid update data to reject")
			}, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
			})
		})
	})

	const invalidOptions = [{ page: 0 }, { per_page: 1.5 }, { filters: [] }, { filters: { is_child_type: "false" } }, { filters: { search_query: 1 } }]
	invalidOptions.forEach((options, index) => {
		it(`rejects malformed list options case ${index + 1}`, (done) => {
			new Route4Me(apiKey).LocationTypes.list(options, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
				done()
			})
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
		it(`propagates API errors in ${promise ? "promise" : "callback"} mode`, (done) => {
			status = 404
			response = { message: "Location type not found" }
			const client = new Route4Me(apiKey, { promise })
			const check = (error) => {
				expect(error.name).to.equal("Route4MeApiError")
				expectTypeRequest(client, "GET", "/missing")
				done()
			}
			if (promise) client.LocationTypes.get("missing").then(() => done(new Error("Expected API error")), check).catch(done)
			else client.LocationTypes.get("missing", check)
		})
	})
})
