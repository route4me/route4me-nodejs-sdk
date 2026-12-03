"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")
const example = require("../../examples/Orders/assign-optimization-profile")

describe("Order-group optimization profile assignment", () => {
	const key = "example-key"
	const path = "/api/v5.0/orders/aggregation/assign-optimization-profile"
	let calls
	let status
	let response

	beforeEach(() => {
		calls = []
		status = 200
		response = { status: true }
		for (const method of ["get", "post"]) {
			mock[method]("*", req => {
				calls.push({ method, req })
				return { status, body: response }
			})
		}
	})
	afterEach(() => mock.clearRoutes())

	function expectAssignment(baseUrl, groupId, profileId) {
		assert.strictEqual(calls.length, 1)
		const { method, req } = calls[0]
		assert.strictEqual(method, "post")
		assert.strictEqual(req.url, baseUrl + path)
		assert.deepStrictEqual(req.query, {})
		assert.strictEqual(req.headers.authorization, "Bearer " + key)
		assert.strictEqual(req.headers["content-type"], "application/json")
		assert.deepStrictEqual(req.body, { group_id: groupId, optimization_profile_id: profileId })
	}

	it("sends the example's IDs as JSON on the production endpoint with a callback", done => {
		const client = route4me(key)
		example(client, "group-1", "profile-2", (err, value) => {
			if (err) return done(err)
			assert.deepStrictEqual(value, response)
			expectAssignment("https://wh.route4me.com/modules", "group-1", "profile-2")
			done()
		})
	})

	it("uses the configured V5 base and preserves opaque IDs in promise mode", async () => {
		const baseUrl5 = "https://groups.example/modules"
		const ids = Object.freeze(["group / ? & +", "profile \" Unicode \u03b1"])
		const client = route4me(key, { baseUrl5, promise: true })
		assert.deepStrictEqual(await client.Orders.assignOptimizationProfile(...ids), response)
		expectAssignment(baseUrl5, ids[0], ids[1])
		assert.deepStrictEqual(ids, ["group / ? & +", "profile \" Unicode \u03b1"])
	})

	it("returns a false status and additional fields without inventing a response schema", async () => {
		response = { status: false, details: { message: "No assignment made" } }
		const client = route4me(key, {
			promise: true,
			validate: (data, context) => {
				assert.strictEqual(context, null)
				return data
			},
		})
		assert.deepStrictEqual(await example(client, "group-1", "profile-2"), response)
	})

	const invalidIds = [undefined, null, "", 1, {}, []]
	invalidIds.forEach((id, index) => {
		it("rejects invalid IDs before transport, case " + (index + 1), async () => {
			const orders = route4me(key, { promise: true }).Orders
			await assert.rejects(orders.assignOptimizationProfile(id, "profile-2"), TypeError)
			await assert.rejects(orders.assignOptimizationProfile("group-1", id), TypeError)
			assert.strictEqual(calls.length, 0)
		})
	})

	it("reports invalid input asynchronously through the callback", done => {
		let returned = false
		route4me(key).Orders.assignOptimizationProfile("group-1", "", err => {
			assert(err instanceof TypeError)
			assert.strictEqual(returned, true)
			assert.strictEqual(calls.length, 0)
			done()
		})
		returned = true
	})

	const modes = [false, true]
	modes.forEach(promise => {
		it("propagates HTTP errors in " + (promise ? "promise" : "callback") + " mode", done => {
			status = 404
			response = { message: "Group not found" }
			const orders = route4me(key, { promise }).Orders
			const check = err => {
				assert.strictEqual(err.name, "Route4MeApiError")
				assert.strictEqual(calls.length, 1)
				done()
			}
			if (promise) {
				orders.assignOptimizationProfile("missing", "profile-2")
					.then(() => done(new Error("Expected HTTP error")), check).catch(done)
			} else {
				orders.assignOptimizationProfile("missing", "profile-2", check)
			}
		})
	})

	it("leaves V4 order requests using their existing query authentication", async () => {
		response = { order_id: 1 }
		await route4me(key, { promise: true }).Orders.get(1)
		assert.deepStrictEqual(calls[0].req.query, { order_id: "1", api_key: key })
		assert.strictEqual(calls[0].req.headers.authorization, undefined)
	})
})
