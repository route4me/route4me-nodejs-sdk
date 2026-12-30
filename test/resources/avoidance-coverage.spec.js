"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)

const helper = require("../helper")
const { Route4Me } = require("../../dist")
const listZones = require("../../examples/AvoidanceZones/list-avoidance-zones")
const getZone = require("../../examples/AvoidanceZones/get-avoidance-zone")
const updateZone = require("../../examples/AvoidanceZones/update-avoidance-zone")
const removeZone = require("../../examples/AvoidanceZones/remove-avoidance-zone")
const listZonesV5 = require("../../examples/AvoidanceZones/list-avoidance-zones-v5")

const testApiKey = "11111111111111111111111111111111"
const zone = { territory_id: "zone-123", territory_name: "Example zone" }

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	let status

	beforeEach(() => {
		req = null
		status = 200
		response = { results: [zone] }
		const methods = ["get", "put", "del"]
		methods.forEach((method) => {
			saMock[method]("*", (r) => {
				req = r
				req.method = "del" === method ? "DELETE" : method.toUpperCase()
				return { status, body: response }
			})
		})
	})

	afterEach(() => {
		saMock.clearRoutes()
	})

	const examples = [{
		name: "list",
		call: listZones,
		args: [],
		verb: "GET",
		query: null,
		body: null,
		response: [zone],
	}, {
		name: "get",
		call: getZone,
		args: ["zone-123"],
		verb: "GET",
		query: { territory_id: "zone-123" },
		body: null,
		response: zone,
	}, {
		name: "update",
		call: updateZone,
		args: ["zone-123"],
		verb: "PUT",
		query: { territory_id: "zone-123" },
		body: {
			territory_name: "Circle avoidance zone",
			territory_color: "ff0000",
			territory: { type: "circle", data: ["37.569752822786455,-77.47833251953125", "5000"] },
		},
		response: { territory_id: "zone-123", territory_name: "Circle avoidance zone" },
	}, {
		name: "remove",
		call: removeZone,
		args: ["zone-123"],
		verb: "DELETE",
		query: { territory_id: "zone-123" },
		body: null,
		response: { status: true },
	}]

	examples.forEach((example) => {
		const modes = [false, true]
		modes.forEach((promise) => {
			it(`runs the V4 ${example.name} example in ${promise ? "promise" : "callback"} mode`, (done) => {
				response = example.response
				const client = new Route4Me(testApiKey, { promise })
				const check = (result) => {
					expect(result).to.deep.equal(response)
					helper.expectRequest(req, example.verb, client.baseUrl() + "/api.v4/avoidance.php",
						example.query, example.body)
					expect(req.headers).not.to.have.property("authorization")
				}
				if (promise) {
					example.call(client, ...example.args).then((result) => {
						check(result)
						done()
					}).catch(done)
				} else {
					example.call(client, ...example.args, (error, result) => {
						expect(error).to.be.null
						check(result)
						done()
					})
				}
			})
		})
	})

	function expectV5Request(client, query) {
		expect(req.url).to.equal(client.baseUrl5() + "/api/v5.0/avoidance")
		expect(req.method).to.equal("GET")
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.query).to.deep.equal(query)
		expect(req.query).not.to.have.property("api_key")
		expect(req.body || {}).to.deep.equal({})
	}

	it("lists V5 zones with no filters through the callback example", (done) => {
		const client = new Route4Me(testApiKey)
		listZonesV5(client, (error, result) => {
			expect(error).to.be.null
			expect(result).to.deep.equal({ results: [zone] })
			expectV5Request(client, {})
			done()
		})
	})

	it("lists V5 zones through the promise example", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return listZonesV5(client).then((result) => {
			expect(result.results).to.deep.equal([zone])
			expectV5Request(client, {})
		})
	})

	it("sends the V5 point, distance and text filters without changing the caller's object", (done) => {
		const filters = Object.freeze({ position_lat: 40.5, position_lng: -74.5, distance: 1000, search_query: "Down" })
		const client = new Route4Me(testApiKey)
		listZonesV5(client, filters, (error, result) => {
			expect(error).to.be.null
			expect(result.results).to.deep.equal([zone])
			expectV5Request(client, {
				position_lat: "40.5", position_lng: "-74.5", distance: "1000", search_query: "Down",
			})
			expect(filters).to.deep.equal({ position_lat: 40.5, position_lng: -74.5, distance: 1000, search_query: "Down" })
			done()
		})
	})

	it("keeps zero-valued coordinates, distance and empty search text", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return client.AvoidanceZonesV5.list({ position_lat: 0, position_lng: 0, distance: 0, search_query: "" })
			.then(() => {
				expectV5Request(client, { position_lat: "0", position_lng: "0", distance: "0", search_query: "" })
			})
	})

	it("omits null filters and respects the configured V5 base URL", (done) => {
		const client = new Route4Me(testApiKey, { baseUrl5: "https://example.invalid/modules" })
		client.AvoidanceZonesV5.list({ position_lat: null, position_lng: null, distance: null, search_query: null },
			(error) => {
				expect(error).to.be.null
				expectV5Request(client, {})
				done()
			})
	})

	const invalidFilters = [
		{ position_lat: 40.5 }, { position_lng: -74.5 },
		{ position_lat: 0, position_lng: null }, { distance: Infinity },
		{ position_lat: "40.5", position_lng: -74.5 }, { search_query: 1 }, [],
	]
	invalidFilters.forEach((filters, index) => {
		it(`reports invalid V5 filter case ${index + 1} before sending a request`, (done) => {
			const client = new Route4Me(testApiKey)
			client.AvoidanceZonesV5.list(filters, (error, result) => {
				expect(error).to.be.an.instanceof(Error)
				expect(result).to.be.undefined
				expect(req).to.be.null
				done()
			})
		})
	})

	it("rejects a partial point in promise mode without a request", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return client.AvoidanceZonesV5.list({ position_lat: 0 }).then(() => {
			throw new Error("Expected incomplete coordinates to reject")
		}, (error) => {
			expect(error.message).to.match(/supplied together/)
			expect(req).to.be.null
		})
	})

	it("propagates V5 API errors to promise callers", () => {
		status = 401
		response = { status: false, messages: ["Unauthenticated"] }
		const client = new Route4Me(testApiKey, { promise: true })
		return client.AvoidanceZonesV5.list().then(() => {
			throw new Error("Expected API failure to reject")
		}, (error) => {
			expect(error.name).to.equal("Route4MeApiError")
			expectV5Request(client, {})
		})
	})
})
