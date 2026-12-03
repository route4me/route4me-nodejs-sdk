"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const routeId = "0123456789abcdef0123456789abcdef"
const url = "https://wh.route4me.com/modules/api/v5.0/routes/list"
const input = Object.freeze({
	query: "Morning",
	search_query: "Depot",
	filters: Object.freeze({
		route_id: routeId,
		approved_to_execute: false,
		created_timestamp: Object.freeze([0, 1735689600]),
	}),
	fields: Object.freeze(["route_id", "route_name", "destination_count"]),
	exclude_ids: Object.freeze(["fedcba9876543210fedcba9876543210"]),
	exist_fields: Object.freeze(["route_name"]),
	order_by: Object.freeze([Object.freeze(["route_created_unix", "desc"])]),
	group_by: "route_name",
	timezone: "America/New_York",
	page: 2,
	per_page: 10,
})
const page = {
	data: [{ route_id: routeId, route_name: "Morning", destination_count: 4 }],
	links: { first: "/routes/list?page=1", last: "/routes/list?page=3", prev: "/routes/list?page=1", next: "/routes/list?page=3" },
	meta: { current_page: 2, from: 11, last_page: 3, path: "/routes/list", per_page: 10, to: 20, total: 24 },
	extra: { preserved: true },
}

describe("Routes.listV5", () => {
	let requests
	let response
	let status
	let client

	beforeEach(() => {
		requests = []
		response = page
		status = 200
		client = new Route4Me(apiKey, { promise: true })
		;["get", "post"].forEach((method) => {
			saMock[method]("*", (req) => {
				req.method = method.toUpperCase()
				requests.push(req)
				return { body: response, status }
			})
		})
	})

	afterEach(() => saMock.clearRoutes())

	function expectList(body, expectedUrl = url) {
		expect(requests).to.have.length(1)
		const req = requests[0]
		expect(req.method).to.equal("POST")
		expect(req.url).to.equal(expectedUrl)
		expect(req.headers.authorization).to.equal("Bearer " + apiKey)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal({})
		expect(req.body).to.deep.equal(body)
	}

	it("posts the immutable request as JSON and preserves the full page in promise mode", () => {
		const original = JSON.stringify(input)
		return client.Routes.listV5(input).then((result) => {
			expectList(input)
			expect(result).to.deep.equal(page)
			expect(JSON.stringify(input)).to.equal(original)
			expect(input).not.to.have.property("api_key")
		})
	})

	it("delivers the full page once through a callback", (done) => {
		const callbackClient = new Route4Me(apiKey)
		const returned = callbackClient.Routes.listV5(input, (error, result) => {
			try {
				expect(error).to.equal(null)
				expectList(input)
				expect(result).to.deep.equal(page)
				done()
			} catch (failure) { done(failure) }
		})
		expect(returned).to.equal(undefined)
	})

	it("accepts a callback without a request body", (done) => {
		new Route4Me(apiKey).Routes.listV5((error, result) => {
			try {
				expect(error).to.equal(null)
				expectList({})
				expect(result).to.deep.equal(page)
				done()
			} catch (failure) { done(failure) }
		})
	})

	for (const data of [undefined, null, {}]) {
		it("sends an empty object for an omitted, null or empty request: " + String(data), () => {
			return client.Routes.listV5(data).then(() => expectList({}))
		})
	}

	it("retains empty result pages and pagination metadata without fetching another page", () => {
		response = { data: [], links: { next: null }, meta: { current_page: 1, total: 0 } }
		return client.Routes.listV5({ page: 1, per_page: 10 }).then((result) => {
			expectList({ page: 1, per_page: 10 })
			expect(result).to.deep.equal(response)
		})
	})

	it("uses the configured V5 base URL without adding another modules segment", () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/custom" })
		return client.Routes.listV5(input).then(() => expectList(input, "https://example.invalid/custom/api/v5.0/routes/list"))
	})

	it("passes the response to a caller validator with no unrelated schema context", () => {
		let calls = 0
		client = new Route4Me(apiKey, {
			promise: true,
			validate(data, context) {
				calls++
				expect(context).to.equal(null)
				expect(data).to.deep.equal(page)
				return data
			},
		})
		return client.Routes.listV5(input).then((result) => {
			expect(calls).to.equal(1)
			expect(result).to.deep.equal(page)
		})
	})

	it("propagates API failures through promises", () => {
		status = 403
		response = { error: "Access denied" }
		return client.Routes.listV5(input).then(() => {
			throw new Error("Expected API failure")
		}, (error) => {
			expect(error).to.be.instanceOf(Route4MeApiError)
			expect(requests).to.have.length(1)
		})
	})

	it("propagates API failures through callbacks", (done) => {
		status = 403
		response = { error: "Access denied" }
		new Route4Me(apiKey).Routes.listV5(input, (error) => {
			try {
				expect(error).to.be.instanceOf(Route4MeApiError)
				expect(requests).to.have.length(1)
				done()
			} catch (failure) { done(failure) }
		})
	})

	it("rejects non-object bodies without sending requests", async () => {
		for (const data of [[], "", "query", 0, false, new Date(0)]) {
			await client.Routes.listV5(data).then(() => {
				throw new Error("Expected invalid request")
			}, (error) => expect(error).to.be.instanceOf(Route4MeValidationError))
		}
		expect(requests).to.have.length(0)
	})

	it("delivers input errors asynchronously in callback mode", (done) => {
		let returned = false
		new Route4Me(apiKey).Routes.listV5([], (error) => {
			try {
				expect(returned).to.equal(true)
				expect(error).to.be.instanceOf(Route4MeValidationError)
				expect(requests).to.have.length(0)
				done()
			} catch (failure) { done(failure) }
		})
		returned = true
	})

	it("keeps V4 route listing on its original GET endpoint and query-key authentication", () => {
		return client.Routes.list({ limit: 1, offset: 0 }).then(() => {
			expect(requests).to.have.length(1)
			const req = requests[0]
			expect(req.method).to.equal("GET")
			expect(req.url).to.equal("https://api.route4me.com/api.v4/route.php")
			expect(req.query).to.deep.equal({ api_key: apiKey, limit: "1", offset: "0" })
			expect(req.headers).not.to.have.property("authorization")
		})
	})

	it("keeps existing V5 operations on query-key authentication unless opted in", () => {
		return client.AddressBookV5.getAddresses({ limit: 1 }).then(() => {
			expect(requests).to.have.length(1)
			expect(requests[0].query).to.deep.equal({ api_key: apiKey, limit: "1" })
			expect(requests[0].headers).not.to.have.property("authorization")
		})
	})

	it("runs the standalone example with one bounded list request", () => {
		const main = require("../../examples/Routes/list-routes-v5")
		expect(typeof main).to.equal("function")
		expect(requests).to.have.length(0)
		return main({
			ROUTE4ME_API_KEY: apiKey,
			ROUTE4ME_ROUTE_QUERY: "Morning",
			ROUTE4ME_ROUTE_ID: routeId,
			ROUTE4ME_PAGE: "2",
			ROUTE4ME_PER_PAGE: "5",
		}).then((result) => {
			expectList({ query: "Morning", filters: { route_id: routeId },
				fields: ["route_id", "route_name", "destination_count"], page: 2, per_page: 5 })
			expect(result).to.deep.equal(page)
		})
	})

	it("uses a small first page by default in the example", () => {
		return require("../../examples/Routes/list-routes-v5")({ ROUTE4ME_API_KEY: apiKey }).then(() => {
			expectList({ query: "", fields: ["route_id", "route_name", "destination_count"], page: 1, per_page: 10 })
		})
	})

	it("rejects missing credentials and invalid example pagination before requesting", async () => {
		const main = require("../../examples/Routes/list-routes-v5")
		for (const environment of [{}, { ROUTE4ME_API_KEY: apiKey, ROUTE4ME_PAGE: "0" },
			{ ROUTE4ME_API_KEY: apiKey, ROUTE4ME_PER_PAGE: "501" }]) {
			await main(environment).then(() => {
				throw new Error("Expected invalid example input")
			}, (error) => expect(error).to.be.instanceOf(Error))
		}
		expect(requests).to.have.length(0)
	})
})

