"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const baseUrl = "https://wh.route4me.com/modules"
const orderUuid = "0123456789abcdef0123456789abcdef"
const coordinates = Object.freeze([
	Object.freeze({ lat: 40.1234567, lng: -74.7654321 }),
	Object.freeze({ lat: 0, lng: 0 }),
])
const sequenceRequest = Object.freeze({ coordinates })
const filters = Object.freeze({ route_id: "route-example", stop_status_id: Object.freeze(["1"]) })
const listRequest = Object.freeze({
	filters,
	order_by: Object.freeze([Object.freeze(["sequence_no", "asc"])]),
	page: 2,
	per_page: 20,
	fields: Object.freeze(["route_destination_id", "destination_name"]),
	timezone: "America/New_York",
	not_filters: Object.freeze({ address_stop_type: Object.freeze(["BREAK"]) }),
	route: Object.freeze({ query: "Morning", filters: Object.freeze({ is_unrouted: false }) }),
})

describe("route destination list, sequence and deletion operations", () => {
	let client
	let req
	let response
	let status

	beforeEach(() => {
		client = new Route4Me(apiKey, { promise: true })
		req = null
		status = 200
		response = { items: [], current_page_index: 2, total_items_count: 0 }
		saMock.clearRoutes()
		;["get", "post", "del"].forEach(method => {
			saMock[method]("*", r => { req = r; return { status, body: response } })
		})
	})

	afterEach(() => saMock.clearRoutes())

	function expectRequest(method, suffix, body, host) {
		expect(req.method).to.equal(method)
		expect(req.url).to.equal((host || baseUrl) + "/api/v5.0/route-destinations" + suffix)
		expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal({})
		expect(req.body).to.deep.equal(body)
	}

	const operations = [
		{ name: "getFields", args: [], method: "GET", suffix: "/list/fields", body: null,
			response: { fields: [{ label: "Name", value: "destination_name", kind: "text", type: "string" }] } },
		{ name: "list", args: [listRequest], method: "POST", suffix: "/list", body: listRequest,
			response: { items: [{ route_destination_id: 3000000002, destination_name: "Example Bakery" }],
				current_page_index: 2, total_items_count: 41 } },
		{ name: "getSequence", args: [sequenceRequest], method: "POST", suffix: "/sequence", body: sequenceRequest,
			response: { optimized_sequence: [1, 0] } },
		{ name: "getByOrder", args: [orderUuid], method: "GET", suffix: "/order/" + orderUuid, body: null,
			response: { items: [{ route_destination_id: 3000000002, required_skills: "Forklift" }] } },
		{ name: "remove", args: [3000000002], method: "DELETE", suffix: "/3000000002", body: null,
			response: { data: { route_destination_id: 3000000002, is_deleted: true } } },
	]

	operations.forEach(operation => {
		it(`${operation.name} sends its authenticated request and preserves its full response`, () => {
			response = operation.response
			return client.RouteDestinations[operation.name](...operation.args).then(result => {
				expect(result).to.deep.equal(operation.response)
				expectRequest(operation.method, operation.suffix, operation.body)
			})
		})

		it(`${operation.name} supports callbacks`, done => {
			response = operation.response
			const callbackClient = new Route4Me(apiKey)
			callbackClient.RouteDestinations[operation.name](...operation.args, (err, result) => {
				expect(err).to.be.null
				expect(result).to.deep.equal(operation.response)
				expectRequest(operation.method, operation.suffix, operation.body)
				done()
			})
		})

		it(`${operation.name} propagates HTTP failures`, () => {
			status = 403
			response = { message: "Forbidden" }
			return client.RouteDestinations[operation.name](...operation.args).then(() => {
				throw new Error("Expected request failure")
			}, err => expect(err).to.be.instanceOf(Route4MeApiError))
		})
	})

	it("accepts empty filters and preserves an empty list with pagination metadata", () => {
		const data = Object.freeze({ filters: Object.freeze({}), page: 1 })
		return client.RouteDestinations.list(data).then(result => {
			expect(result).to.deep.equal(response)
			expectRequest("POST", "/list", data)
			expect(data).not.to.have.property("api_key")
		})
	})

	it("keeps frozen nested list inputs and coordinates intact", () =>
		client.RouteDestinations.list(listRequest).then(() => {
			expect(listRequest.filters).to.equal(filters)
			expect(req.body).to.deep.equal(listRequest)
			return client.RouteDestinations.getSequence(sequenceRequest)
		}).then(() => {
			expect(sequenceRequest.coordinates).to.equal(coordinates)
			expectRequest("POST", "/sequence", sequenceRequest)
		}))

	it("encodes order identifiers and respects the configured V5 host", () => {
		const host = "https://v5.example.invalid/modules"
		client = new Route4Me(apiKey, { promise: true, baseUrl5: host })
		return client.RouteDestinations.getByOrder("order ?#value").then(() => {
			expectRequest("GET", "/order/order%20%3F%23value", null, host)
		})
	})

	it("preserves decimal-string deletion IDs above the safe integer limit", () =>
		client.RouteDestinations.remove("9007199254740993").then(() => {
			expectRequest("DELETE", "/9007199254740993", null)
		}))

	it("accepts coordinates on the geographic boundaries", () => {
		const data = { coordinates: [{ lat: -90, lng: -180 }, { lat: 90, lng: 180 }] }
		return client.RouteDestinations.getSequence(data).then(() => expectRequest("POST", "/sequence", data))
	})

	const invalidGroups = [
		{ name: "missing or non-object destination filters", method: "list",
			values: [undefined, null, [], {}, { filters: null }, { filters: [] }, { filters: "route" }] },
		{ name: "missing, sparse or malformed coordinate arrays", method: "getSequence",
			values: [undefined, {}, { coordinates: [] }, { coordinates: new Array(1) },
				{ coordinates: [null] }, { coordinates: [{ lat: 0 }] }, { coordinates: [{ lat: "0", lng: 0 }] }] },
		{ name: "nonfinite or out-of-range coordinates", method: "getSequence",
			values: [{ coordinates: [{ lat: NaN, lng: 0 }] }, { coordinates: [{ lat: 0, lng: Infinity }] },
				{ coordinates: [{ lat: 90.1, lng: 0 }] }, { coordinates: [{ lat: 0, lng: -180.1 }] }] },
		{ name: "missing order IDs or path traversal", method: "getByOrder",
			values: [undefined, null, "", " ", 123, ".", "..", "../order", "a/b", "a\\b", "a;b"] },
		{ name: "missing, ambiguous or unsafe deletion IDs", method: "remove",
			values: [undefined, null, "", " ", 0, -1, 1.5, NaN, Infinity, 9007199254740992,
				"1,2", "1/2", "../1", "1?other=2", "1e3", "order-uuid", []] },
	]

	invalidGroups.forEach(group => {
		it(`rejects ${group.name} without a request`, () => Promise.all(group.values.map(value =>
			client.RouteDestinations[group.method](value).then(() => {
				throw new Error("Expected validation failure")
			}, err => {
				expect(err).to.be.instanceOf(Route4MeValidationError)
				expect(req).to.be.null
			}))))
	})

	it("returns invalid deletion input through a callback without a request", done => {
		const callbackClient = new Route4Me(apiKey)
		callbackClient.RouteDestinations.remove("1,2", err => {
			expect(err).to.be.instanceOf(Route4MeValidationError)
			expect(req).to.be.null
			done()
		})
	})

	it("imports examples without requests and uses the five public methods when invoked", () => {
		const examples = require("../../code-examples/route-destinations")
		expect(req).to.be.null
		const calls = []
		const exampleClient = { RouteDestinations: {} }
		operations.forEach(operation => {
			exampleClient.RouteDestinations[operation.name] = (...args) => {
				calls.push({ method: operation.name, args })
				return "result"
			}
		})
		expect(examples.getDestinationFields(exampleClient)).to.equal("result")
		expect(examples.listRouteDestinations(exampleClient, "route-example")).to.equal("result")
		expect(examples.getDestinationSequence(exampleClient, coordinates)).to.equal("result")
		expect(examples.getDestinationsByOrder(exampleClient, orderUuid)).to.equal("result")
		expect(examples.removeDestination(exampleClient, 3000000002)).to.equal("result")
		expect(calls.map(call => call.method)).to.deep.equal(["getFields", "list", "getSequence", "getByOrder", "remove"])
		expect(calls[1].args[0].filters).to.deep.equal({ route_id: "route-example" })
		expect(calls[2].args).to.deep.equal([{ coordinates }])
		expect(calls[3].args).to.deep.equal([orderUuid])
		expect(calls[4].args).to.deep.equal([3000000002])
	})
})
