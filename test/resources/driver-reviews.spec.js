"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me } = require("../../dist")

const apiKey = "11111111111111111111111111111111"
const review = Object.freeze({ tracking_number: "EXAMPLE-TRACKING", rating: 3, review: "On time" })
const changes = Object.freeze({ tracking_number: "EXAMPLE-TRACKING", rating: 4, review: "Updated review" })
const settings = Object.freeze({ logo_picture: "data:image/png;base64,aW1hZ2U=", question: "How was the delivery?", logo_background_color: "#FFFFFF" })

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	beforeEach(() => {
		req = null
		status = 200
		response = { data: { rating_id: "review-123" }, meta: { current_page: 1 } }
		const verbs = ["get", "post", "put", "patch"]
		verbs.forEach((verb) => {
			saMock[verb]("*", (r) => {
				req = r
				req.method = verb.toUpperCase()
				return { status, body: response }
			})
		})
	})
	afterEach(() => saMock.clearRoutes())

	function expectReviewRequest(client, method, suffix, query, body) {
		expect(req.url).to.equal(client.baseUrl5() + "/api/v5.0/driver-reviews" + suffix)
		expect(req.method).to.equal(method)
		expect(req.headers.authorization).to.equal(`Bearer ${apiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal(query || {})
		expect(req.query).not.to.have.property("api_key")
		expect(req.body).to.deep.equal(body || null)
	}

	const operations = [
		{ name: "list", method: "GET", suffix: "", args: [] },
		{ name: "get", method: "GET", suffix: "/review-123", args: ["review-123"] },
		{ name: "create", method: "POST", suffix: "", args: [review], body: review },
		{ name: "update", method: "PUT", suffix: "/review-123", args: ["review-123", review], body: review },
		{ name: "patch", method: "PATCH", suffix: "/review-123", args: ["review-123", changes], body: changes },
		{ name: "get-settings-by-member", method: "GET", suffix: "/settings/get-by-member", args: [] },
		{ name: "upload-settings", method: "POST", suffix: "/settings/upload", args: [settings], body: settings },
	]
	operations.forEach((operation) => {
		const example = require(`../../examples/DriverReviews/${operation.name}`)
		const modes = [false, true]
		modes.forEach((promise) => {
			it(`${operation.name} example supports ${promise ? "promise" : "callback"} callers`, (done) => {
				const client = new Route4Me(apiKey, { promise })
				const check = (result) => {
					expect(result).to.deep.equal(response)
					expectReviewRequest(client, operation.method, operation.suffix, {}, operation.body)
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

	it("copies frozen list filters and preserves large member IDs, dates and pagination", () => {
		const filters = Object.freeze({ rating: 4, member_id: "9007199254740993", start: "2026-01-01", end: "2026-01-31", page: 2, per_page: 25 })
		const client = new Route4Me(apiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.DriverReviews.list(filters).then(() => {
			expectReviewRequest(client, "GET", "", { rating: "4", member_id: "9007199254740993", start: "2026-01-01", end: "2026-01-31", page: "2", per_page: "25" })
			expect(filters).not.to.have.property("api_key")
		})
	})

	it("omits null filters and keeps zero-valued ratings", (done) => {
		const client = new Route4Me(apiKey)
		client.DriverReviews.list({ rating: 0, member_id: null, start: undefined, page: null }, (error) => {
			expect(error).to.be.null
			expectReviewRequest(client, "GET", "", { rating: "0" })
			done()
		})
	})

	it("encodes a review ID as one URL segment", () => {
		const client = new Route4Me(apiKey, { promise: true })
		return client.DriverReviews.get("review ?#%").then(() => expectReviewRequest(client, "GET", "/review%20%3F%23%25"))
	})

	const invalidIds = [undefined, "", "..", "a/b", "a\\b", "a;b"]
	invalidIds.forEach((id, index) => {
		it(`rejects invalid review ID case ${index + 1} before sending`, (done) => {
			new Route4Me(apiKey).DriverReviews.get(id, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
				done()
			})
		})
	})

	const invalidFilters = [{ page: 0 }, { rating: 1.5 }, { member_id: {} }, { start: new Date() }, []]
	invalidFilters.forEach((filters, index) => {
		it(`rejects malformed list filter case ${index + 1}`, () => {
			return new Route4Me(apiKey, { promise: true }).DriverReviews.list(filters).then(() => {
				throw new Error("Expected invalid filters to reject")
			}, (error) => {
				expect(error).to.be.an.instanceof(Error)
				expect(req).to.be.null
			})
		})
	})

	it("rejects a missing JSON body through the callback", (done) => {
		new Route4Me(apiKey).DriverReviews.create(null, (error) => {
			expect(error).to.be.an.instanceof(Error)
			expect(req).to.be.null
			done()
		})
	})

	it("preserves query-key authentication on existing resources", (done) => {
		new Route4Me(apiKey).AvoidanceZones.list((error) => {
			expect(error).to.be.null
			expect(req.query.api_key).to.equal(apiKey)
			expect(req.headers).not.to.have.property("authorization")
			done()
		})
	})

	const errorModes = [false, true]
	errorModes.forEach((promise) => {
		it(`propagates API errors in ${promise ? "promise" : "callback"} mode`, (done) => {
			status = 403
			response = { message: "Driver rating module required" }
			const client = new Route4Me(apiKey, { promise })
			const check = (error) => {
				expect(error.name).to.equal("Route4MeApiError")
				expectReviewRequest(client, "GET", "")
				done()
			}
			if (promise) client.DriverReviews.list().then(() => done(new Error("Expected API error")), check).catch(done)
			else client.DriverReviews.list(check)
		})
	})
})
