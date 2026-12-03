"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	let client
	let req
	const feed = { results: [{ activity_id: "event-123" }], total: 1 }

	beforeEach(() => {
		req = null
		client = new route4me.Route4Me(testApiKey, { promise: true })
		saMock.clearRoutes()
		saMock.get("*", (r) => { req = r; return { body: feed } })
	})

	afterEach(() => saMock.clearRoutes())

	it("uses the documented V5 feed endpoint and preserves pagination metadata", () =>
		client.ActivityFeed.getFeedV5().then((result) => {
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", "https://wh.route4me.com/modules/api/v5.0/activity/feed", null, null)
		}))

	it("sends zero offset and limit in the query without mutating caller input", () => {
		const parameters = Object.freeze({ offset: 0, limit: 40 })
		return client.ActivityFeed.getFeedV5(parameters).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/activity/feed",
				{ offset: "0", limit: "40" }, null)
			expect(parameters).not.to.have.property("api_key")
		})
	})

	it("supports callback-only use with a custom V5 host", (done) => {
		const callbackClient = new route4me.Route4Me(testApiKey, { baseUrl5: "https://feed.example.invalid/modules" })
		callbackClient.ActivityFeed.getFeedV5((err, result) => {
			expect(err).is.null
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", "https://feed.example.invalid/modules/api/v5.0/activity/feed", null, null)
			done()
		})
	})

	it("supports explicit pagination with a callback", (done) => {
		const callbackClient = new route4me.Route4Me(testApiKey)
		callbackClient.ActivityFeed.getFeedV5({ offset: 40, limit: 40 }, (err, result) => {
			expect(err).is.null
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", callbackClient.baseUrl5() + "/api/v5.0/activity/feed",
				{ offset: "40", limit: "40" }, null)
			done()
		})
	})

	it("propagates API failures", () => {
		saMock.get("*", () => ({ status: 503, body: { error: "Unavailable" } }))
		return client.ActivityFeed.getFeedV5().then(() => {
			throw new Error("Expected the failed request to reject")
		}, (err) => {
			expect(err).to.be.instanceOf(route4me.Route4MeApiError)
		})
	})

	it("imports the account-activities example without sending a request", () => {
		const getAccountActivities = require("../../code-examples/activity-feed-v5")
		expect(req).is.null
		return getAccountActivities(client).then((result) => {
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/activity/feed",
				{ offset: "0", limit: "40" }, null)
		})
	})
})
