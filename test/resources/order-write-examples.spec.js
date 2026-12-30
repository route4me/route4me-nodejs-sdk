"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const addCustomFields = require("../../examples/Orders/add-order-custom-fields")
const add = require("../../examples/Orders/add-order")
const update = require("../../examples/Orders/update-order")
const remove = require("../../examples/Orders/remove-order")

describe("Standalone Orders write examples", () => {
	const order = { address_1: "Synthetic address", cached_lat: 0, cached_lng: 0,
		EXT_FIELD_custom_data: [{ code: "0001", enabled: false, missing: null }] }
	const orderJson = JSON.stringify(order)
	const definition = { order_custom_field_name: "synthetic_field", order_custom_field_label: "Synthetic field",
		order_custom_field_type: "dropdown", order_custom_field_type_info: { allowed_values: ["0", "1"] } }
	const definitionJson = JSON.stringify(definition)
	const orderResult = { order_id: 17, ...order, extra: false }
	const fieldResult = { order_custom_field_id: 23, ...definition, extra: false }
	let client
	let captured
	let response
	beforeEach(() => {
		client = new Route4Me("offline-order-example-key", { promise: true })
		captured = null
		response = orderResult
		for (const [register, method] of [["post", "POST"], ["put", "PUT"], ["del", "DELETE"]]) {
			saMock[register]("*", req => {
				captured = req
				captured.method = method
				return { body: response, statusCode: 200, request: { url: req.url } }
			})
		}
	})
	afterEach(() => saMock.clearRoutes())

	it("creates custom-field definitions through the custom-field endpoint", async () => {
		response = fieldResult
		assert.deepStrictEqual(await addCustomFields(client, Object.freeze([definitionJson])), fieldResult)
		helper.expectRequest(captured, "POST", client.baseUrl() + "/api.v4/order_custom_user_fields.php", {}, definition)
	})

	it("creates an order from the complete caller payload", async () => {
		assert.deepStrictEqual(await add(client, Object.freeze([orderJson])), orderResult)
		helper.expectRequest(captured, "POST", client.baseUrl() + "/api.v4/order.php", {}, order)
	})

	it("uses the explicit update ID and preserves the supplied JSON", async () => {
		const payload = JSON.stringify({ order_id: 999, ...order })
		const args = Object.freeze(["17", payload])
		assert.deepStrictEqual(await update(client, args), orderResult)
		helper.expectRequest(captured, "PUT", client.baseUrl() + "/api.v4/order.php",
			{ redirect: "0" }, { order_id: 17, ...order })
		assert.strictEqual(args[1], payload)
		assert.strictEqual(JSON.parse(payload).order_id, 999)
	})

	it("deletes exactly the requested IDs and returns boolean success", async () => {
		response = { status: true }
		assert.strictEqual(await remove(client, Object.freeze(["17", "18"])), true)
		helper.expectRequest(captured, "DELETE", client.baseUrl() + "/api.v4/order.php",
			{ redirect: "0" }, { order_ids: [17, 18] })
	})

	it("preserves deletion failure status as an SDK error", async () => {
		response = { status: false }
		await assert.rejects(remove(client, ["17"]), error => error.name === "Route4MeApiError")
	})

	const operations = [
		[addCustomFields, "createOrderCustomFields", [definitionJson], fieldResult],
		[add, "create", [orderJson], orderResult],
		[update, "update", ["17", orderJson], orderResult],
		[remove, "remove", ["17"], true],
	]
	for (const [example, method, args, result] of operations) {
		it("waits for " + method + " before completing", async () => {
			let complete
			let settled = false
			const delayed = { Orders: { [method]: () => new Promise(resolve => { complete = resolve }) } }
			const pending = example(delayed, args).then(value => { settled = true; return value })
			await Promise.resolve()
			assert.strictEqual(settled, false)
			complete(result)
			assert.strictEqual(await pending, result)
		})
		it("propagates " + method + " failures", async () => {
			const failure = new Error("Offline order write failed")
			const rejecting = { Orders: { [method]: () => Promise.reject(failure) } }
			await assert.rejects(example(rejecting, args), error => error === failure)
		})
	}

	it("rejects missing, malformed and nonobject JSON before sending", async () => {
		for (const payload of [undefined, "", "{", "null", "[]", "{}", "false", "17", '"text"']) {
			await assert.rejects(add(client, [payload]), RangeError)
			await assert.rejects(addCustomFields(client, [payload]), RangeError)
			await assert.rejects(update(client, ["17", payload]), RangeError)
		}
		assert.strictEqual(captured, null)
	})

	it("requires valid explicit IDs before updating or deleting", async () => {
		await assert.rejects(remove(client, []), RangeError)
		for (const id of [undefined, "", "0", "-1", "1.5", "1e2", "9007199254740992"]) {
			await assert.rejects(update(client, [id, orderJson]), RangeError)
			await assert.rejects(remove(client, ["17", id]), RangeError)
		}
		assert.strictEqual(captured, null)
	})

	it("rejects extra payload arguments instead of silently ignoring them", async () => {
		await assert.rejects(add(client, [orderJson, "extra"]), RangeError)
		await assert.rejects(addCustomFields(client, [definitionJson, "extra"]), RangeError)
		await assert.rejects(update(client, ["17", orderJson, "extra"]), RangeError)
		assert.strictEqual(captured, null)
	})
})
