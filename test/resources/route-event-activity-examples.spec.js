"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const searchRouteOwnerChanged = require("../../examples/Activities/search-route-owner-changed")
const searchDestinationDeleted = require("../../examples/Activities/search-destination-deleted")
const searchDestinationInserted = require("../../examples/Activities/search-destination-inseted")
const searchDestinationMarkedAsDeparted = require("../../examples/Activities/search-destination-marked-as-departed")

describe("Route event activity search examples", () => {
	const routeId = "synthetic-route & /+"
	const operations = [
		{ operation: searchRouteOwnerChanged, activityType: "route-owner-changed" },
		{ operation: searchDestinationDeleted, activityType: "delete-destination" },
		{ operation: searchDestinationInserted, activityType: "insert-destination" },
		{ operation: searchDestinationMarkedAsDeparted, activityType: "mark-destination-departed" },
	]
	let captured
	let requests
	let reply

	function makeClient(options) {
		const client = new Route4Me("offline-route-event-key", Object.assign({ promise: true }, options))
		for (const method of ["routeexamples_optiomization", "linkAddress", "unlinkAddress"]) {
			client.Routes[method] = () => assert.fail("Activity searches must not change routes")
		}
		client.Optimizations.remove = () => assert.fail("Activity searches must not remove optimizations")
		return client
	}

	beforeEach(() => {
		captured = undefined
		requests = 0
		reply = { body: { results: [], total: 0 } }
		saMock.clearRoutes()
		saMock.get("*", req => {
			captured = req
			captured.method = "GET"
			requests += 1
			return Object.assign({ statusCode: 200, request: { url: req.url } }, reply)
		})
		for (const method of ["post", "put", "del"]) {
			saMock[method]("*", () => assert.fail("Activity searches must not send write requests"))
		}
	})
	afterEach(() => saMock.clearRoutes())

	for (const { operation, activityType } of operations) {
		const query = { activity_type: activityType, route_id: routeId }
		const feed = {
			results: [{ activity_id: "0001", activity_type: activityType, route_id: routeId }],
			total: 1, metadata: { next: null, pending: false, offset: 0 },
		}

		it(operation.name + " reads the exact route and event filters and returns the complete feed", async () => {
			reply = { body: feed }
			const client = makeClient()
			const args = Object.freeze([" " + routeId + " "])
			assert.deepStrictEqual(await operation(client, args), feed)
			helper.expectRequest(captured, "GET", client.baseUrl() + "/api/get_activities.php", query, null)
			assert.deepStrictEqual(args, [" " + routeId + " "])
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " preserves the legacy validator context and its result", async () => {
			const empty = { results: [], total: 0 }
			const transformed = { accepted: empty, extra: false }
			let validations = 0
			const client = makeClient({ validate: (body, context) => {
				validations += 1
				assert.deepStrictEqual(body, empty)
				assert.strictEqual(context, "ActivityFeed.getactivities_examplesResult")
				return transformed
			} })
			assert.strictEqual(await operation(client, [routeId]), transformed)
			assert.strictEqual(validations, 1)
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " waits for the selected activity request to complete", async () => {
			let complete
			let settled = false
			const client = { ActivityFeed: { getactivities_example: (...actual) => {
				assert.deepStrictEqual(actual, [query])
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = operation(client, [routeId]).then(result => { settled = true; return result })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(feed)
			assert.strictEqual(await pending, feed)
		})

		it(operation.name + " propagates a failed mocked activity request", async () => {
			reply = { status: 503, statusCode: 503, body: { error: "Synthetic activity failure" } }
			await assert.rejects(operation(makeClient(), [routeId]),
				error => error instanceof Route4Me.Route4MeApiError)
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " rejects missing or invalid route arguments before accessing the SDK", async () => {
			for (const args of [undefined, [], [""], [" "], [123], [null], [routeId, "extra"]]) {
				await assert.rejects(operation({}, args), RangeError)
			}
			assert.strictEqual(requests, 0)
		})
	}
})
