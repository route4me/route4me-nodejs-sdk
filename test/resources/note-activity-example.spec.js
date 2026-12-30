"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const searchNoteInserted = require("../../examples/Activities/search-note-inserted")

describe("Route note activity search example", () => {
	const routeId = "synthetic-route & /+"
	const feed = {
		results: [{ activity_id: "0001", activity_type: "note-insert", route_id: routeId }],
		total: 1, metadata: { next: null, pending: false, offset: 0 },
	}
	let captured
	let requests
	let reply

	function makeClient(options) {
		const client = new Route4Me("offline-note-activity-key", Object.assign({ promise: true }, options))
		client.Routes.routeexamples_optiomization = () => assert.fail("Searching notes must not create a route")
		return client
	}

	beforeEach(() => {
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
		for (const method of ["post", "put", "del"]) {
			saMock[method]("*", () => assert.fail("Searching notes must not send a write request"))
		}
	})
	afterEach(() => saMock.clearRoutes())

	for (const body of [feed, { results: [], total: 0, metadata: { next: null } }]) {
		it("returns the full " + (body.total ? "populated" : "empty") + " feed for the selected existing route", async () => {
			reply = { body }
			const client = makeClient()
			const args = Object.freeze([" " + routeId + " "])
			assert.deepStrictEqual(await searchNoteInserted(client, args), body)
			helper.expectRequest(captured, "GET", client.baseUrl() + "/api/get_activities.php", {
				activity_type: "note-insert", route_id: routeId,
			}, null)
			assert.deepStrictEqual(args, [" " + routeId + " "])
			assert.strictEqual(requests, 1)
		})
	}

	it("preserves the legacy validator context and its result", async () => {
		const transformed = { accepted: feed, extra: false }
		let validations = 0
		const client = makeClient({ validate: (body, context) => {
			validations += 1
			assert.deepStrictEqual(body, feed)
			assert.strictEqual(context, "ActivityFeed.getactivities_examplesResult")
			return transformed
		} })
		assert.strictEqual(await searchNoteInserted(client, [routeId]), transformed)
		assert.strictEqual(validations, 1)
		assert.strictEqual(requests, 1)
	})

	it("waits for the selected activity request to complete", async () => {
		let complete
		let settled = false
		const client = { ActivityFeed: { getactivities_example: (...actual) => {
			assert.deepStrictEqual(actual, [{ activity_type: "note-insert", route_id: routeId }])
			return new Promise(resolve => { complete = resolve })
		} } }
		const pending = searchNoteInserted(client, [routeId]).then(result => { settled = true; return result })
		await Promise.resolve()
		assert.strictEqual(settled, false)
		complete(feed)
		assert.strictEqual(await pending, feed)
	})

	it("propagates the original SDK rejection", async () => {
		const failure = new Error("Synthetic note activity failure")
		const client = { ActivityFeed: { getactivities_example: () => Promise.reject(failure) } }
		await assert.rejects(searchNoteInserted(client, [routeId]), error => error === failure)
	})

	it("propagates a failed mocked activity request", async () => {
		reply = { status: 503, statusCode: 503, body: { error: "Synthetic unavailable response" } }
		await assert.rejects(searchNoteInserted(makeClient(), [routeId]),
			error => error instanceof Route4Me.Route4MeApiError)
		assert.strictEqual(requests, 1)
	})

	it("rejects missing or invalid route arguments before accessing the SDK", async () => {
		for (const args of [undefined, [], [""], [" "], [123], [null], [routeId, "extra"]]) {
			await assert.rejects(searchNoteInserted({}, args), RangeError)
		}
		assert.strictEqual(requests, 0)
	})
})
