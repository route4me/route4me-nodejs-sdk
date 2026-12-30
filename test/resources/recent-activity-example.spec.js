"use strict"

const assert = require("assert")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getLastActivities = require("../../examples/Activities/get-last-activities")

describe("Recent activity example", () => {
	const reference = new Date(2026, 2, 10, 12, 34, 56, 789)
	const expectedStart = Math.floor(new Date(2026, 2, 3, 12, 34, 56, 789).getTime() / 1000)
	const feed = {
		results: [{ activity_id: "0001", extra: { missing: null, active: false } }],
		total: 20, metadata: { next: 10 },
	}
	let nowStub
	let captured
	let requests
	let reply

	beforeEach(() => {
		nowStub = sinon.stub(Date, "now").returns(reference.getTime())
		captured = undefined
		requests = 0
		reply = { body: feed }
		saMock.clearRoutes()
		saMock.get("*", req => {
			captured = req
			captured.method = "GET"
			requests += 1
			return Object.assign({ statusCode: 200, request: { url: req.url } }, reply)
		})
	})
	afterEach(() => {
		nowStub.restore()
		saMock.clearRoutes()
	})

	function makeClient(options) {
		return new Route4Me("offline-recent-activity-key", Object.assign({ promise: true }, options))
	}

	it("sends the Unix cutoff for seven local calendar days ago and preserves the complete feed", async () => {
		const client = makeClient()
		const args = Object.freeze([])
		assert.deepStrictEqual(await getLastActivities(client, args), feed)
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api/get_activities.php", {
			limit: "10", offset: "0", start: String(expectedStart),
		}, null)
		assert.deepStrictEqual(args, [])
		assert.strictEqual(requests, 1)
	})

	it("keeps the local time when the seven-day cutoff crosses a year boundary", async () => {
		nowStub.returns(new Date(2026, 0, 3, 12, 34, 56, 789).getTime())
		const previousYearStart = Math.floor(new Date(2025, 11, 27, 12, 34, 56, 789).getTime() / 1000)
		const client = makeClient()
		assert.deepStrictEqual(await getLastActivities(client), feed)
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api/get_activities.php", {
			limit: "10", offset: "0", start: String(previousYearStart),
		}, null)
		assert.strictEqual(requests, 1)
	})

	it("preserves the legacy validator context and its returned value", async () => {
		const validated = { feed, accepted: true }
		let validations = 0
		const client = makeClient({ validate: (body, context) => {
			validations += 1
			assert.deepStrictEqual(body, feed)
			assert.strictEqual(context, "ActivityFeed.getactivities_examplesResult")
			return validated
		} })
		assert.strictEqual(await getLastActivities(client), validated)
		assert.strictEqual(validations, 1)
	})

	it("waits for the activity request before completing", async () => {
		let complete
		let settled = false
		const client = { ActivityFeed: { getactivities_example: data => {
			assert.deepStrictEqual(data, { limit: 10, offset: 0, start: expectedStart })
			return new Promise(resolve => { complete = resolve })
		} } }
		const pending = getLastActivities(client).then(result => { settled = true; return result })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		complete(feed)
		assert.strictEqual(await pending, feed)
	})

	it("propagates SDK request failures", async () => {
		reply = { status: 503, statusCode: 503, body: { error: "Synthetic activity failure" } }
		await assert.rejects(getLastActivities(makeClient()), error => error instanceof Route4Me.Route4MeApiError)
		assert.strictEqual(requests, 1)
	})

	it("rejects unexpected arguments before accessing the SDK", async () => {
		await assert.rejects(getLastActivities({}, ["extra"]), RangeError)
		assert.strictEqual(requests, 0)
	})
})
