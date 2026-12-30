"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me } = require("../../dist")
const listV5 = require("../../examples/Territories/list-v5")
const apiKey = "11111111111111111111111111111111"
const territory = { territory_id: "territory-123", territory_name: "Example territory" }
const update = Object.freeze({ territory_name: "Updated territory", territory_color: "ff0000",
	territory: Object.freeze({ type: "circle", data: Object.freeze(["40.5,-74.5", "1000"]) }) })

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	let status
	beforeEach(() => {
		req = null
		response = { results: [territory] }
		status = 200
		const verbs = ["get", "put", "del"]
		verbs.forEach((verb) => {
			saMock[verb]("*", (r) => {
				req = r
				req.method = "del" === verb ? "DELETE" : verb.toUpperCase()
				return { status, body: response }
			})
		})
	})
	afterEach(() => saMock.clearRoutes())

	const operations = [
		{ name: "list", method: "GET", args: [], query: {}, response: [territory], result: [territory] },
		{ name: "get", method: "GET", args: ["territory-123"], query: { territory_id: "territory-123", addresses: "0", orders: "0" }, response: territory, result: territory },
		{ name: "update", method: "PUT", args: ["territory-123", update], query: { territory_id: "territory-123" }, body: update, response: territory, result: territory },
		{ name: "remove", method: "DELETE", args: ["territory-123"], query: { territory_id: "territory-123" }, response: { status: true }, result: true },
	]
	operations.forEach((operation) => {
		const example = require(`../../examples/Territories/${operation.name}`)
		const modes = [false, true]
		modes.forEach((promise) => {
			it(`runs the V4 ${operation.name} example in ${promise ? "promise" : "callback"} mode`, (done) => {
				response = operation.response
				const client = new Route4Me(apiKey, { promise })
				const check = (result) => {
					expect(result).to.deep.equal(operation.result)
					helper.expectRequest(req, operation.method, client.baseUrl() + "/api.v4/territory.php", operation.query, operation.body)
					expect(req.headers).not.to.have.property("authorization")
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

	it("preserves the V4 get example's address and order options", () => {
		const client = new Route4Me(apiKey, { promise: true })
		const get = require("../../examples/Territories/get")
		const options = Object.freeze({ includeAddresses: true, includeOrders: false })
		return get(client, "territory-123", options).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/territory.php",
				{ territory_id: "territory-123", addresses: "1", orders: "0" }, null)
		})
	})

	function expectV5Request(client, query) {
		expect(req.url).to.equal(client.baseUrl5() + "/api/v5.0/territories")
		expect(req.method).to.equal("GET")
		expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
		expect(req.query).to.deep.equal(query || {})
		expect(req.query).not.to.have.property("api_key")
		expect(req.body).to.be.null
	}

	it("lists V5 territories through the example with an omitted callback options object", (done) => {
		const client = new Route4Me(apiKey)
		listV5(client, (error, result) => {
			expect(error).to.be.null
			expect(result).to.deep.equal(response)
			expectV5Request(client)
			done()
		})
	})

	it("lists V5 territories through the promise example", () => {
		const client = new Route4Me(apiKey, { promise: true })
		return listV5(client).then((result) => {
			expect(result).to.deep.equal(response)
			expectV5Request(client)
		})
	})

	it("copies frozen V5 filters and encodes address/order flags as one or zero", () => {
		const filters = Object.freeze({ lat: 40.5, lng: -74.5, date: "2026-01-15", scheduled_start: "2026-01-01",
			scheduled_end: "2026-01-31", search_query: "Depot", addresses: true, orders: false, addresses_count: true, orders_count: false })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return listV5(client, filters).then(() => {
			expectV5Request(client, { lat: "40.5", lng: "-74.5", date: "2026-01-15", scheduled_start: "2026-01-01",
				scheduled_end: "2026-01-31", search_query: "Depot", addresses: "1", orders: "0", addresses_count: "1", orders_count: "0" })
			expect(filters).not.to.have.property("api_key")
			expect(filters.orders).to.equal(false)
		})
	})

	it("preserves zero coordinates and false flags but omits empty search text", () => {
		const client = new Route4Me(apiKey, { promise: true })
		return client.TerritoriesV5.list({ lat: 0, lng: 0, addresses: false, search_query: "" }).then(() => {
			expectV5Request(client, { lat: "0", lng: "0", addresses: "0" })
		})
	})

	it("omits null filters", (done) => {
		const client = new Route4Me(apiKey)
		client.TerritoriesV5.list({ lat: null, lng: null, date: null, addresses: null }, (error) => {
			expect(error).to.be.null
			expectV5Request(client)
			done()
		})
	})

	const invalidFilters = [{ scheduled_start: "2026-01-01" }, { scheduled_end: "2026-01-31" },
		{ lat: 40.5 }, { lng: -74.5 }, { lat: 0, lng: null }, { lat: Infinity, lng: 0 }, { date: new Date() }, { orders: "false" }, []]
	invalidFilters.forEach((filters, index) => {
		it(`rejects invalid V5 filters case ${index + 1} without a request`, (done) => {
			new Route4Me(apiKey).TerritoriesV5.list(filters, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
				done()
			})
		})
	})

	it("rejects incomplete coordinates in promise mode", () => {
		return new Route4Me(apiKey, { promise: true }).TerritoriesV5.list({ lat: 0 }).then(() => {
			throw new Error("Expected incomplete point to reject")
		}, (error) => {
			expect(error.message).to.match(/supplied together/)
			expect(req).to.be.null
		})
	})

	const modes = [false, true]
	modes.forEach((promise) => {
		it(`propagates V5 API errors in ${promise ? "promise" : "callback"} mode`, (done) => {
			status = 401
			response = { message: "Unauthenticated" }
			const client = new Route4Me(apiKey, { promise })
			const check = (error) => {
				expect(error.name).to.equal("Route4MeApiError")
				expectV5Request(client)
				done()
			}
			if (promise) client.TerritoriesV5.list().then(() => done(new Error("Expected API error")), check).catch(done)
			else client.TerritoriesV5.list(check)
		})
	})
})
