"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getActivitiesByMember = require("../../examples/Activities/get-activities-by-member")
const getRouteTeamActivities = require("../../examples/Activities/get-route-team-activities")
const searchDestinationUpdates = require("../../examples/Activities/search-destination-updated")

describe("Scoped activity read examples", () => {
	const feed = {
		results: [{ activity_id: "0001", activity_type: "user_message", extra: { missing: null, active: false } }],
		total: 20, metadata: { offset: 0, next: 10 },
	}
	const operations = [
		{
			operation: getActivitiesByMember, args: ["17"],
			parameters: { member_id: 17, offset: 0, limit: 10 },
			query: { member_id: "17", offset: "0", limit: "10" },
			invalid: [[], [""], [" "], ["-1"], ["0"], ["1.5"], ["1e2"], ["9007199254740992"], ["17", "extra"]],
		},
		{
			operation: getRouteTeamActivities, args: [" synthetic-route "],
			parameters: { route_id: "synthetic-route", team: "true", limit: 10, offset: 0 },
			query: { route_id: "synthetic-route", team: "true", limit: "10", offset: "0" },
			invalid: [[], [""], [" "], [17], ["synthetic-route", "extra"]],
		},
	]
	let captured
	let requests
	let reply

	function makeClient(options) {
		const client = new Route4Me("offline-scoped-activity-key", Object.assign({ promise: true }, options))
		client.Members.get = () => assert.fail("Reading activities must not look up a member")
		client.Routes.routeexamples_optiomization = () => assert.fail("Reading activities must not create a route")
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
		saMock.post("*", () => assert.fail("Reading activities must not send a write request"))
	})
	afterEach(() => saMock.clearRoutes())

	it("searches for the SDK destination update event and returns the full feed", async () => {
		const client = makeClient()
		assert.deepStrictEqual(await searchDestinationUpdates(client), feed)
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api/get_activities.php", {
			activity_type: "update-destinations",
		}, null)
		assert.strictEqual(requests, 1)
	})

	it("rejects an extra destination search argument before reading the feed", () => {
		assert.throws(() => searchDestinationUpdates({}, ["extra"]), RangeError)
		assert.strictEqual(requests, 0)
	})

	for (const { operation, args, parameters, query, invalid } of operations) {
		it(operation.name + " sends only the selected filters and returns the complete feed", async () => {
			const client = makeClient()
			const inputs = Object.freeze(args.slice())
			assert.deepStrictEqual(await operation(client, inputs), feed)
			helper.expectRequest(captured, "GET", client.baseUrl() + "/api/get_activities.php", query, null)
			assert.deepStrictEqual(inputs, args)
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " preserves the existing custom validator context and result", async () => {
			const transformed = { acceptedFeed: feed, custom: true }
			let validations = 0
			const client = makeClient({ validate: (body, context) => {
				validations += 1
				assert.deepStrictEqual(body, feed)
				assert.strictEqual(context, "ActivityFeed.getactivities_examplesResult")
				return transformed
			} })
			assert.strictEqual(await operation(client, args), transformed)
			assert.strictEqual(validations, 1)
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " waits for the selected read to complete", async () => {
			let complete
			let settled = false
			const client = { ActivityFeed: { getactivities_example: actual => {
				assert.deepStrictEqual(actual, parameters)
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = operation(client, args).then(result => { settled = true; return result })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(feed)
			assert.strictEqual(await pending, feed)
		})

		it(operation.name + " propagates an SDK request failure", async () => {
			reply = { status: 503, statusCode: 503, body: { error: "Synthetic activity failure" } }
			await assert.rejects(operation(makeClient(), args), error => error instanceof Route4Me.Route4MeApiError)
			assert.strictEqual(requests, 1)
		})

		it(operation.name + " rejects invalid inputs before accessing the SDK", async () => {
			for (const inputs of invalid) await assert.rejects(operation({}, inputs), RangeError)
			assert.strictEqual(requests, 0)
		})
	}
})
