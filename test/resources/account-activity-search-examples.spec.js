"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const Route4Me = require("../..")
const { expectRequest } = require("../helper")
const getActivities = require("../../examples/Activities/get-activities")

const examples = [
	["get-activities", { limit: "10", offset: "0" }],
	["search-area-added", { activity_type: "area-added" }],
	["search-area-removed", { activity_type: "area-removed" }],
	["search-area-updated", { activity_type: "area-updated" }],
	["search-destination-outsequence", { activity_type: "destination-out-sequence" }],
	["search-driver-arrived-early", { activity_type: "driver-arrived-early" }],
	["search-driver-arrived-late", { activity_type: "driver-arrived-late" }],
	["search-driver-arrived-ontime", { activity_type: "driver-arrived-on-time" }],
	["search-geofence-entered", { activity_type: "geofence-entered" }],
	["search-geofence-left", { activity_type: "geofence-left" }],
	["search-insert-destination-all", { activity_type: "insert-destination" }],
	["search-mark-destination-departed-all", { activity_type: "mark-destination-departed" }],
	["search-mark-destination-visited", { activity_type: "mark-destination-visited" }],
	["search-member-created", { activity_type: "member-created" }],
	["search-member-deleted", { activity_type: "member-deleted" }],
	["search-member-modified", { activity_type: "member-modified" }],
	["search-move-destination", { activity_type: "move-destination" }],
	["search-note-inserted-all", { activity_type: "note-insert" }],
	["search-route-deleted", { activity_type: "route-delete" }],
	["search-route-optimized", { activity_type: "route-optimized" }],
]

describe("Account activity feed examples", () => {
	const response = { results: [{ activity_id: "001" }], total: 1, next: null }
	let requests
	let reply

	beforeEach(() => {
		requests = []
		reply = { body: response, statusCode: 200 }
		saMock.clearRoutes()
		saMock.get("*", req => {
			req.method = "GET"
			requests.push(req)
			return Object.assign({ request: { url: req.url } }, reply)
		})
	})

	afterEach(() => saMock.clearRoutes())

	for (const [name, query] of examples) {
		it(name + " reads the expected feed and returns the full response", async () => {
			const read = require("../../examples/Activities/" + name)
			const client = new Route4Me("offline-account-activity-key", { promise: true })
			assert.deepStrictEqual(await read(client), response)
			assert.strictEqual(requests.length, 1)
			expectRequest(requests[0], "GET", client.baseUrl() + "/api/get_activities.php", query, null)
		})
	}

	it("returns the SDK promise while the activity request is still pending", async () => {
		let complete
		const pending = new Promise(resolve => { complete = resolve })
		const client = { ActivityFeed: { getactivities_example: query => {
			assert.deepStrictEqual(query, { limit: 10, offset: 0 })
			return pending
		} } }
		const result = getActivities(client)
		assert.strictEqual(result, pending)
		complete(response)
		assert.strictEqual(await result, response)
	})

	it("preserves the validator context and its result for an empty feed", async () => {
		reply.body = { results: [], total: 0 }
		const accepted = { validated: true }
		const client = new Route4Me("offline-account-activity-key", {
			promise: true,
			validate: (body, context) => {
				assert.strictEqual(context, "ActivityFeed.getactivities_examplesResult")
				assert.deepStrictEqual(body, reply.body)
				return accepted
			},
		})
		assert.strictEqual(await getActivities(client), accepted)
	})

	it("propagates a failed feed request", async () => {
		reply = { status: 503, statusCode: 503, body: { error: "Synthetic failure" } }
		const client = new Route4Me("offline-account-activity-key", { promise: true })
		await assert.rejects(getActivities(client), error => error instanceof Route4Me.Route4MeApiError)
		assert.strictEqual(requests.length, 1)
	})

	it("rejects unexpected arguments before reading an account-wide feed", () => {
		for (const [name] of examples) {
			const read = require("../../examples/Activities/" + name)
			assert.throws(() => read({}, ["unexpected-route-id"]), RangeError)
		}
		assert.strictEqual(requests.length, 0)
	})
})
