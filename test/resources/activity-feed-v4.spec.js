"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const routeId = "241466F15515D67D3F951E2DA38DE76D"

describe(helper.toSuiteName(__filename), () => {
	let client
	let req
	const feed = { results: [{ activity_type: "insert-destination" }], total: 1 }

	beforeEach(() => {
		req = null
		client = new route4me.Route4Me(testApiKey, { promise: true })
		saMock.clearRoutes()
		saMock.get("*", (r) => { req = r; return { body: feed } })
		saMock.post("*", (r) => { req = r; return { body: { status: true } } })
	})

	afterEach(() => saMock.clearRoutes())

	it("returns the complete V4 feed without requiring filter parameters", () =>
		client.ActivityFeed.getFeed().then((result) => {
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/activity_feed.php", null, null)
		}))

	it("passes the previous page cursor without an offset", () => {
		const previous = { next_page_cursor: "cursor-123" }
		return client.ActivityFeed.getFeed({ start_cursor: previous.next_page_cursor }).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/activity_feed.php", { start_cursor: "cursor-123" }, null)
		})
	})

	it("sends route, type, pagination and time filters without modifying caller input", () => {
		const parameters = Object.freeze({
			route_id: routeId,
			activity_type: "insert-destination",
			member_id: 123,
			limit: 40,
			offset: 0,
			start: 0,
			end: 1735689600,
		})
		return client.ActivityFeed.getFeed(parameters).then((result) => {
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/activity_feed.php", {
				route_id: routeId,
				activity_type: "insert-destination",
				member_id: "123",
				limit: "40",
				offset: "0",
				start: "0",
				end: "1735689600",
			}, null)
			expect(parameters).not.to.have.property("api_key")
		})
	})

	it("supports callback-only use and the configured V4 host", (done) => {
		const callbackClient = new route4me.Route4Me(testApiKey, { baseUrl: "https://feed.example.invalid" })
		callbackClient.ActivityFeed.getFeed((err, result) => {
			expect(err).is.null
			expect(result).to.deep.equal(feed)
			helper.expectRequest(req, "GET", "https://feed.example.invalid/api.v4/activity_feed.php", null, null)
			done()
		})
	})

	it("filters by a raw activity type without requiring a separate wrapper", () =>
		client.ActivityFeed.getFeed({ activity_type: "user_message" }).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/activity_feed.php",
				{ activity_type: "user_message" }, null)
		}))

	it("keeps the existing list method on its original endpoint", () =>
		client.ActivityFeed.list("NoteInsert", { limit: 5 }).then(() => {
			helper.expectRequest(req, "GET", client.baseUrl() + "/api/get_activities.php",
				{ activity_type: "note-insert", limit: "5" }, null)
		}))

	it("propagates feed request failures", () => {
		saMock.get("*", () => ({ status: 503, body: { error: "Unavailable" } }))
		return client.ActivityFeed.getFeed().then(() => {
			throw new Error("Expected the failed request to reject")
		}, (err) => {
			expect(err).to.be.instanceOf(route4me.Route4MeApiError)
		})
	})

	it("imports the message example without side effects and sends only the requested message", () => {
		const logSpecificMessage = require("../../examples/Activities/log-specific-message")
		expect(req).is.null
		return logSpecificMessage(client, routeId, "Delivery completed").then((accepted) => {
			expect(accepted).is.true
			helper.expectRequest(req, "POST", client.baseUrl() + "/api.v4/activity_feed.php", null, {
				activity_type: "user_message",
				activity_message: "Delivery completed",
				route_id: routeId,
			})
		})
	})
})
