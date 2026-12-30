"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const logCustomActivity = require("../../examples/Activities/log-custom-activity")

describe("Standalone custom activity example", () => {
	const args = Object.freeze([" synthetic-route ", " Delivery & São + 0001 "])
	const body = {
		activity_type: "user_message", activity_message: " Delivery & São + 0001 ", route_id: "synthetic-route",
	}
	afterEach(() => saMock.clearRoutes())

	for (const status of [true, false]) {
		it("sends one V4 activity request and preserves the raw status=" + status + " response", async () => {
			const client = new Route4Me("offline-custom-activity-key", { promise: true })
			const response = { status, data: { id: "0001", count: 0, missing: null }, extra: ["unchanged"] }
			let captured
			let calls = 0
			saMock.post("*", req => {
				calls++
				captured = req
				captured.method = "POST"
				return { body: response }
			})
			assert.deepStrictEqual(await logCustomActivity(client, args), response)
			helper.expectRequest(captured, "POST", client.baseUrl() + "/api.v4/activity_feed.php", {}, body)
			assert.strictEqual(calls, 1, "Logging must not create or optimize a route")
		})
	}

	it("waits for the activity response without requiring any Routes methods", async () => {
		let complete
		let settled = false
		const response = { status: true, activity_id: "synthetic-activity" }
		const client = { ActivityFeed: { logcustomactivity: data => {
			assert.deepStrictEqual(data, body)
			return new Promise(resolve => { complete = resolve })
		} } }
		const pending = logCustomActivity(client, args).then(result => { settled = true; return result })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		complete(response)
		assert.strictEqual(await pending, response)
	})

	it("preserves a delayed request failure", async () => {
		const failure = new Error("The offline activity request failed")
		let fail
		const client = { ActivityFeed: { logcustomactivity: () => new Promise((resolve, reject) => { fail = reject }) } }
		const rejected = assert.rejects(logCustomActivity(client, args), error => error === failure)
		await Promise.resolve()
		fail(failure)
		await rejected
	})

	it("rejects missing or invalid arguments before calling the SDK", async () => {
		for (const inputs of [[], ["route"], [" ", "message"], ["route", " "],
			[123, "message"], ["route", 123], ["route", "message", "extra"]]) {
			await assert.rejects(logCustomActivity({}, inputs), RangeError)
		}
	})
})
