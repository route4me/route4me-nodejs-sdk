"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError, Route4MeValidationError } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const url = "https://wh.route4me.com/modules/api/v5.1/routes"
const data = Object.freeze({
	filters: Object.freeze({
		schedule_date: Object.freeze(["2024-11-02", "2024-11-04"]),
		created_date: Object.freeze(["2024-10-01", "2024-11-01"]),
		created_timestamp: Object.freeze([0, 1730505600]),
		approved_to_execute: false,
	}),
	search_query: "Morning",
	timezone: "America/New_York",
	order_by: Object.freeze([Object.freeze(["route_created_unix", "desc"])]),
	page: 2,
	per_page: 5,
})
const responsePage = {
	data: [{ route_id: "0123456789abcdef0123456789abcdef", route_name: "Morning", approved_to_execute: false }],
	links: { next: "/modules/api/v5.1/routes?page=3", prev: "/modules/api/v5.1/routes?page=1" },
	meta: { current_page: 2, per_page: 5, total: 12, last_page: 3 },
	route_ids: ["0123456789abcdef0123456789abcdef"],
	additional: { retained: true },
}
const environment = {
	ROUTE4ME_API_KEY: apiKey,
	ROUTE4ME_SCHEDULE_START: "2024-11-02",
	ROUTE4ME_SCHEDULE_END: "2024-11-04",
}

describe("Routes.searchV51", () => {
	let requests
	let response
	let status
	let client

	beforeEach(() => {
		requests = []
		response = responsePage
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

	function expectSearch(body, expectedUrl = url) {
		expect(requests).to.have.length(1)
		const req = requests[0]
		expect(req.method).to.equal("POST")
		expect(req.url).to.equal(expectedUrl)
		expect(req.query).to.deep.equal({})
		expect(req.headers.authorization).to.equal("Bearer " + apiKey)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.body).to.deep.equal(body)
	}

	it("posts immutable filters and preserves the full response in promise mode", () => {
		const original = JSON.stringify(data)
		return client.Routes.searchV51(data).then((result) => {
			expectSearch(data)
			expect(result).to.deep.equal(responsePage)
			expect(JSON.stringify(data)).to.equal(original)
			expect(data).not.to.have.property("api_key")
		})
	})

	it("delivers the complete response once through a callback", (done) => {
		const returned = new Route4Me(apiKey).Routes.searchV51(data, (error, result) => {
			try {
				expect(error).to.equal(null)
				expectSearch(data)
				expect(result).to.deep.equal(responsePage)
				done()
			} catch (failure) { done(failure) }
		})
		expect(returned).to.equal(undefined)
	})

	it("accepts an explicit empty object and retains empty result metadata", () => {
		response = { data: [], links: { next: null }, meta: { total: 0 }, route_ids: [] }
		return client.Routes.searchV51({}).then((result) => {
			expectSearch({})
			expect(result).to.deep.equal(response)
		})
	})

	it("uses the configured V5 base without duplicating modules or changing the API version", () => {
		client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/custom" })
		return client.Routes.searchV51(data).then(() => {
			expectSearch(data, "https://example.invalid/custom/api/v5.1/routes")
		})
	})

	it("uses a null validation context instead of an unrelated legacy route schema", () => {
		let calls = 0
		client = new Route4Me(apiKey, { promise: true, validate(value, context) {
			calls++
			expect(context).to.equal(null)
			return value
		} })
		return client.Routes.searchV51(data).then((result) => {
			expect(calls).to.equal(1)
			expect(result).to.deep.equal(responsePage)
		})
	})

	it("propagates an API error through the returned promise", () => {
		status = 403
		response = { error: "Access denied" }
		return client.Routes.searchV51(data).then(() => {
			throw new Error("Expected API failure")
		}, (error) => {
			expect(error).to.be.instanceOf(Route4MeApiError)
			expect(requests).to.have.length(1)
		})
	})

	it("propagates an API error through the callback", (done) => {
		status = 403
		response = { error: "Access denied" }
		new Route4Me(apiKey).Routes.searchV51(data, (error) => {
			try {
				expect(error).to.be.instanceOf(Route4MeApiError)
				expect(requests).to.have.length(1)
				done()
			} catch (failure) { done(failure) }
		})
	})

	it("rejects missing and non-object filter requests without making a request", async () => {
		for (const invalid of [undefined, null, [], "", "query", 0, false, new Date(0)]) {
			await client.Routes.searchV51(invalid).then(() => {
				throw new Error("Expected invalid request")
			}, (error) => expect(error).to.be.instanceOf(Route4MeValidationError))
		}
		expect(requests).to.have.length(0)
	})

	it("delivers validation errors asynchronously in callback mode", (done) => {
		let returned = false
		new Route4Me(apiKey).Routes.searchV51(null, (error) => {
			try {
				expect(returned).to.equal(true)
				expect(error).to.be.instanceOf(Route4MeValidationError)
				expect(requests).to.have.length(0)
				done()
			} catch (failure) { done(failure) }
		})
		returned = true
	})

	it("keeps V4 search on its original GET endpoint and query-key authentication", () => {
		return client.Routes.search("Morning").then(() => {
			expect(requests).to.have.length(1)
			expect(requests[0].method).to.equal("GET")
			expect(requests[0].url).to.equal("https://api.route4me.com/api.v4/route.php")
			expect(requests[0].query).to.deep.equal({ api_key: apiKey, query: "Morning" })
			expect(requests[0].headers).not.to.have.property("authorization")
		})
	})

	it("keeps existing V5 resources on their prior authentication unless opted in", () => {
		return client.AddressBookV5.getAddresses({ limit: 1 }).then(() => {
			expect(requests).to.have.length(1)
			expect(requests[0].query).to.deep.equal({ api_key: apiKey, limit: "1" })
			expect(requests[0].headers).not.to.have.property("authorization")
		})
	})

	it("runs the example once with dates and timezone unchanged", () => {
		const main = require("../../examples/Routes/search-routes-v51")
		expect(typeof main).to.equal("function")
		expect(requests).to.have.length(0)
		return main(Object.assign({}, environment, {
			ROUTE4ME_TIMEZONE: "America/New_York", ROUTE4ME_PAGE: "2", ROUTE4ME_PER_PAGE: "5",
		})).then((result) => {
			expectSearch({ filters: { schedule_date: ["2024-11-02", "2024-11-04"] },
				timezone: "America/New_York", order_by: [["route_created_unix", "desc"]], page: 2, per_page: 5 })
			expect(result).to.deep.equal(responsePage)
		})
	})

	it("uses UTC and a small first page by default, including a valid leap day", () => {
		return require("../../examples/Routes/search-routes-v51")(Object.assign({}, environment, {
			ROUTE4ME_SCHEDULE_START: "2024-02-29", ROUTE4ME_SCHEDULE_END: "2024-02-29",
		})).then(() => {
			expectSearch({ filters: { schedule_date: ["2024-02-29", "2024-02-29"] },
				timezone: "UTC", order_by: [["route_created_unix", "desc"]], page: 1, per_page: 10 })
		})
	})

	it("rejects missing, malformed, impossible and reversed example dates before requesting", async () => {
		const main = require("../../examples/Routes/search-routes-v51")
		for (const overrides of [
			{ ROUTE4ME_SCHEDULE_START: undefined },
			{ ROUTE4ME_SCHEDULE_END: undefined },
			{ ROUTE4ME_SCHEDULE_START: "2024-1-1" },
			{ ROUTE4ME_SCHEDULE_START: "2024-02-30" },
			{ ROUTE4ME_SCHEDULE_START: "2025-01-01" },
		]) {
			await main(Object.assign({}, environment, overrides)).then(() => {
				throw new Error("Expected invalid dates")
			}, (error) => expect(error).to.be.instanceOf(Error))
		}
		expect(requests).to.have.length(0)
	})

	it("rejects missing credentials and invalid example pagination before requesting", async () => {
		const main = require("../../examples/Routes/search-routes-v51")
		for (const overrides of [{ ROUTE4ME_API_KEY: "" }, { ROUTE4ME_PAGE: "0" },
			{ ROUTE4ME_PAGE: "1.5" }, { ROUTE4ME_PER_PAGE: "501" }]) {
			await main(Object.assign({}, environment, overrides)).then(() => {
				throw new Error("Expected invalid settings")
			}, (error) => expect(error).to.be.instanceOf(Error))
		}
		expect(requests).to.have.length(0)
	})
})

