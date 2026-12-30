"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const getOrder = require("../../examples/Orders/get-order")
const listOrders = require("../../examples/Orders/list-order")
const getOrderHistory = require("../../examples/Orders/get-history")
const getArchivedOrders = require("../../examples/Orders/get-archive-of-orders")

describe("Standalone order read examples", () => {
	const order = {
		order_id: 42, address_alias: "São Paulo", is_visited: false,
		custom_fields: { code: "0012", missing: null, quantity: 0 },
	}
	const otherOrder = { order_id: 43, address_alias: "Warehouse" }
	const history = { events: [{ order_id: 42, message: "Created", previous: null }], total: 1 }
	const archive = {
		results: [order], next_cursor: "next/0002", total: 20,
		metadata: { archived: false, extra: [0, null] },
	}
	let client
	let captured
	let requests

	beforeEach(() => {
		saMock.clearRoutes()
		client = new Route4Me("offline-order-example-key", { promise: true })
		captured = undefined
		requests = 0
	})
	afterEach(() => saMock.clearRoutes())

	function respond(method, response) {
		saMock[method.toLowerCase()]("*", req => {
			captured = req
			captured.method = method
			requests += 1
			return { body: response }
		})
	}

	it("gets a complete order using its explicit ID", async () => {
		respond("GET", order)
		const args = Object.freeze(["42"])
		assert.deepStrictEqual(await getOrder(client, args), order)
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api.v4/order.php", { order_id: "42" }, null)
		assert.deepStrictEqual(args, ["42"])
		assert.strictEqual(requests, 1)
	})

	it("requests the first 30 orders without an ID filter and preserves complete records", async () => {
		respond("GET", { results: [order, otherOrder], total: 2 })
		assert.deepStrictEqual(await listOrders(client, Object.freeze([])), [order, otherOrder])
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api.v4/order.php", {}, null)
		assert.strictEqual(requests, 1)
	})

	it("lists the supplied IDs without changing the argument array", async () => {
		respond("GET", { results: [order, otherOrder], total: 2 })
		const args = Object.freeze(["42", "43"])
		assert.deepStrictEqual(await listOrders(client, args), [order, otherOrder])
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api.v4/order.php", { order_id: "42,43" }, null)
		assert.deepStrictEqual(args, ["42", "43"])
		assert.strictEqual(requests, 1)
	})

	it("preserves the SDK array normalization for a single listed order", async () => {
		respond("GET", order)
		assert.deepStrictEqual(await listOrders(client, ["42"]), [order])
		helper.expectRequest(captured, "GET", client.baseUrl() + "/api.v4/order.php", { order_id: "42" }, null)
		assert.strictEqual(requests, 1)
	})

	for (const trackingNumber of [undefined, " 0001 & +/São "]) {
		it("gets raw order history " + (trackingNumber === undefined ? "without" : "with") + " a tracking number", async () => {
			respond("GET", history)
			const args = Object.freeze(trackingNumber === undefined ? ["42"] : ["42", trackingNumber])
			assert.deepStrictEqual(await getOrderHistory(client, args), history)
			const qs = { order_id: "42" }
			if (trackingNumber !== undefined) qs.tracking_number = trackingNumber
			helper.expectRequest(captured, "GET", client.baseUrl5() + "/api/v5.0/orders/history", qs, null)
			assert.deepStrictEqual(args, trackingNumber === undefined ? ["42"] : ["42", trackingNumber])
			assert.strictEqual(requests, 1)
		})
	}

	const archiveCases = [
		{ name: "historical first-page defaults", args: [], body: { cursor: "", per_page: 10, filters: [] } },
		{
			name: "only the supplied options",
			args: ['{"cursor":"next/0002","filters":[{"value":false,"code":"0012"}],"custom":null}'],
			body: { cursor: "next/0002", filters: [{ value: false, code: "0012" }], custom: null },
		},
		{ name: "an explicitly empty options object", args: ["{}"], body: {} },
	]
	for (const { name, args, body } of archiveCases) {
		it("gets the raw archive result with " + name, async () => {
			respond("POST", archive)
			const frozenArgs = Object.freeze(args.slice())
			assert.deepStrictEqual(await getArchivedOrders(client, frozenArgs), archive)
			helper.expectRequest(captured, "POST", client.baseUrl5() + "/api/v5.0/orders/archive", {}, body)
			assert.deepStrictEqual(frozenArgs, args)
			assert.strictEqual(requests, 1, "A next cursor must not trigger another request")
		})
	}

	const operations = [
		{ example: getOrder, method: "get", args: ["42"], expected: [42] },
		{ example: listOrders, method: "list", args: ["42", "43"], expected: [[42, 43]] },
		{ example: getOrderHistory, method: "history", args: ["42", "0001"], expected: [42, "0001"] },
		{ example: getArchivedOrders, method: "archive", args: ["{}"], expected: [{}] },
	]
	for (const { example, method, args, expected } of operations) {
		it(example.name + " waits for completion and preserves the result", async () => {
			let complete
			let settled = false
			const result = { complete: true, extra: [null, false, 0] }
			const stubClient = { Orders: { [method]: (...actual) => {
				assert.deepStrictEqual(actual, expected)
				return new Promise(resolve => { complete = resolve })
			} } }
			const pending = example(stubClient, Object.freeze(args.slice())).then(value => { settled = true; return value })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(result)
			assert.strictEqual(await pending, result)
		})

		it(example.name + " propagates the same rejection", async () => {
			const failure = new Error("Synthetic order read failure")
			const stubClient = { Orders: { [method]: () => Promise.reject(failure) } }
			await assert.rejects(example(stubClient, Object.freeze(args.slice())), error => error === failure)
		})
	}

	const invalidCases = [
		{ example: getOrder, args: [[], [""], ["0"], ["-1"], ["1.5"], ["9007199254740992"], ["42", "extra"]] },
		{ example: listOrders, args: [[""], ["42", "invalid"], ["0"], ["1.5"], ["9007199254740992"]] },
		{ example: getOrderHistory, args: [[], ["invalid"], ["42", ""], ["42", "  "], ["42", "0001", "extra"]] },
		{ example: getArchivedOrders, args: [["{"], ["null"], ["[]"], ["false"], ["1"], ["{}", "extra"]] },
	]
	for (const { example, args } of invalidCases) {
		it(example.name + " rejects invalid arguments before calling the SDK", async () => {
			for (const invalid of args) await assert.rejects(example({}, invalid), RangeError)
		})
	}
})
