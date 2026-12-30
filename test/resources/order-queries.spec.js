"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")

describe("Order filtering, changes and groups", () => {
	const baseUrl = "https://orders.example"
	const baseUrl5 = "https://groups.example/modules"
	const options = { baseUrl, baseUrl5, promise: true }
	const key = "example"
	let calls
	let response

	beforeEach(() => {
		calls = []
		response = { data: { items: [] }, total: 0 }
		for (const method of ["get", "post"]) {
			mock[method]("*", req => {
				calls.push({ method, req })
				return { body: response }
			})
		}
	})
	afterEach(() => mock.clearRoutes())

	it("places order filters and pagination together in the JSON body", async () => {
		const filter = Object.freeze({ filter: { tracking_numbers: ["order & one"] } })
		const page = Object.freeze({ limit: 25, offset: 0 })
		const orders = route4me(key, options).Orders
		assert.deepStrictEqual(await orders.filter(filter, page), response)
		const { method, req } = calls[0]
		assert.strictEqual(method, "post")
		assert.strictEqual(req.url, baseUrl + "/api.v4/order.php")
		assert.deepStrictEqual(req.body, Object.assign({}, filter, page))
		assert.deepStrictEqual(req.query, { api_key: key })
	})

	it("accepts a callback when pagination is omitted", done => {
		route4me(key).Orders.filter({ filter: { tracking_numbers: ["example"] } }, (err, value) => {
			if (err) return done(err)
			assert.deepStrictEqual(value, response)
			assert.deepStrictEqual(calls[0].req.query, { api_key: key })
			done()
		})
	})

	it("pages changes after a positive timestamp", async () => {
		const orders = route4me(key, options).Orders
		assert.deepStrictEqual(await orders.getChanges(123, { cursor: "next", limit: 50 }), response)
		assert.strictEqual(calls[0].method, "get")
		assert.strictEqual(calls[0].req.url, baseUrl + "/api.v4/orders/changes.php")
		assert.deepStrictEqual(calls[0].req.query, { api_key: key, last_known_ts: "123", cursor: "next", limit: "50" })
	})

	it("uses the V5 order group filters and bearer header", async () => {
		const range = Object.freeze(["2025-05-01", "2025-05-31"])
		const statuses = Object.freeze([2, 15, 19])
		assert.deepStrictEqual(await route4me(key, options).Orders.getGroups(range, statuses, { page: 2, per_page: 10 }), response)
		const { method, req } = calls[0]
		assert.strictEqual(method, "post")
		assert.strictEqual(req.url, baseUrl5 + "/api/v5.0/orders/aggregation/combined")
		assert.deepStrictEqual(req.body, { filters: { scheduled_for_range: range, order_status: statuses }, page: 2, per_page: 10 })
		assert.deepStrictEqual(req.query, {})
		assert.strictEqual(req.headers.authorization, "Bearer example")
	})

	it("reports missing statuses to the supplied callback", done => {
		route4me(key).Orders.getGroups(["2025-05-01", "2025-05-31"], err => {
			assert.ok(err instanceof TypeError)
			assert.strictEqual(calls.length, 0)
			done()
		})
	})

	it("rejects malformed request inputs without transport calls", async () => {
		const orders = route4me(key, options).Orders
		await assert.rejects(orders.filter([], {}), /filter object/)
		await assert.rejects(orders.filter({ filter: {} }, { offset: -1 }), /offset/)
		await assert.rejects(orders.filter({}), /filter object/)
		await assert.rejects(orders.getChanges(), /timestamp/)
		await assert.rejects(orders.getChanges(0), /timestamp/)
		await assert.rejects(orders.getChanges(1.5), /timestamp/)
		await assert.rejects(orders.getGroups(["2025-05-01"], []), /two YYYY-MM-DD/)
		assert.strictEqual(calls.length, 0)
	})
})
