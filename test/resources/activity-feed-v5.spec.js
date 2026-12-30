"use strict"

const request = require("superagent")
const sinon = require("sinon")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	let client
	let req
	const feed = { results: [{ activity_id: "event-123" }], total: 1, next_page_cursor: "next" }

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
			helper.expectRequest(req, "GET", "https://wh.route4me.com/modules/api/v5.0/activity-feed", null, null)
		}))

	it("never serializes a JSON null body for the feed", async () => {
		const send = sinon.spy(request.Request.prototype, "send")
		try {
			await client.ActivityFeed.getFeedV5()
			expect(send.called).to.equal(false)
		} finally {
			send.restore()
		}
	})

	it("sends time filters and limit in the query without mutating caller input", () => {
		const parameters = Object.freeze({ start: 0, end: 10, limit: 40 })
		return client.ActivityFeed.getFeedV5(parameters).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/activity-feed",
				{ start: "0", end: "10", limit: "40" }, null)
			expect(parameters).not.to.have.property("api_key")
		})
	})

	it("supports callback-only use with a custom V5 host", (done) => {
		const callbackClient = new route4me.Route4Me(testApiKey, { baseUrl5: "https://feed.example.invalid/modules" })
		callbackClient.ActivityFeed.getFeedV5((err, result) => {
			expect(err).is.null
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", "https://feed.example.invalid/modules/api/v5.0/activity-feed", null, null)
			done()
		})
	})

	it("supports explicit pagination with a callback", (done) => {
		const callbackClient = new route4me.Route4Me(testApiKey)
		callbackClient.ActivityFeed.getFeedV5({ start_cursor: "next", limit: 40 }, (err, result) => {
			expect(err).is.null
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", callbackClient.baseUrl5() + "/api/v5.0/activity-feed",
				{ start_cursor: "next", limit: "40" }, null)
			done()
		})
	})

	it("rejects oversized pages and incomplete time ranges before sending", () =>
		Promise.all([{ limit: 101 }, { start: 0 }, { end: 10 }].map(params =>
			client.ActivityFeed.getFeedV5(params).then(() => {
				throw new Error("Expected invalid filter rejection")
			}, () => expect(req).is.null))))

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
		return getAccountActivities(client, feed).then((result) => {
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/activity-feed",
				{ start_cursor: "next", limit: "40" }, null)
		})
	})
})
