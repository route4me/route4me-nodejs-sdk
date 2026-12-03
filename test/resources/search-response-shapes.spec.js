"use strict"

const assert = require("assert")
const request = require("superagent")
const mock = require("superagent-mocker")(request)
const route4me = require("../../dist")

describe("Existing V4 search response shapes", () => {
	let response
	let requests

	beforeEach(() => {
		requests = []
		mock.get("*", req => {
			requests.push(req)
			return { body: response }
		})
	})
	afterEach(() => mock.clearRoutes())

	function receive(mode, operation) {
		if (mode === "promise") return operation()
		return new Promise((resolve, reject) => {
			operation((error, result) => error ? reject(error) : resolve(result))
		})
	}

	for (const mode of ["callback", "promise"]) {
		describe(mode, () => {
			let client
			beforeEach(() => {
				client = route4me("test-key", { baseUrl: "https://search.example", promise: mode === "promise" })
			})

			it("preserves the address-book projection envelope and returned column order", async () => {
				response = {
					results: [["42", "Example"], ["43", "Second"]],
					fields: ["address_id", "first_name"],
					total: 12,
					index_query: "synthetic-query",
				}
				// A synthetic response order different from the request proves that the
				// SDK preserves the returned metadata and rows, without remapping them.
				const options = Object.freeze({ fields: "first_name,address_id" })
				const result = await receive(mode, cb => client.AddressBook.search("example", options, cb))
				assert.deepStrictEqual(result, response)
				assert.strictEqual(result.fields[0], "address_id")
				assert.strictEqual(result.results[0][0], "42")
				assert.strictEqual(result.fields[1], "first_name")
				assert.strictEqual(result.results[0][1], "Example")
				assert.strictEqual(requests[0].query.fields, "first_name,address_id")
				assert.strictEqual(requests[0].url, "https://search.example/api.v4/address_book.php")
			})

			it("preserves object-shaped address-book records and metadata without fields", async () => {
				response = { results: [{ address_id: 42, first_name: "Example" }], total: 1, index_query: "example" }
				const result = await receive(mode, cb => client.AddressBook.search("example", {}, cb))
				assert.deepStrictEqual(result, response)
				assert.strictEqual(Array.isArray(result.results[0]), false)
				assert.strictEqual(requests[0].query.fields, undefined)
			})

			it("keeps address-book column metadata when a projected search is empty", async () => {
				response = { results: [], fields: ["first_name"], total: 0, index_query: "example" }
				const result = await receive(mode, cb => client.AddressBook.search("example", { fields: "first_name" }, cb))
				assert.deepStrictEqual(result, response)
			})

			it("returns only order results while forwarding the requested fields", async () => {
				// Object records are established by Orders_response.json. This fixture
				// does not invent a positional-row format for V4 order projections.
				response = {
					results: [{ order_id: 7, address_1: "Example" }, { order_id: 8, address_1: "Second" }],
					fields: ["order_id", "address_1"],
					total: 9,
				}
				const options = Object.freeze({ fields: "order_id,address_1" })
				const result = await receive(mode, cb => client.Orders.search("example", options, cb))
				assert.deepStrictEqual(result, response.results)
				assert.strictEqual(result[0].order_id, 7)
				assert.strictEqual(result[1].order_id, 8)
				assert.strictEqual("total" in result, false)
				assert.strictEqual("fields" in result, false)
				assert.strictEqual(requests[0].query.fields, "order_id,address_1")
				assert.strictEqual(requests[0].url, "https://search.example/api.v4/order.php")
			})

			it("returns an empty order array without retaining envelope metadata", async () => {
				response = { results: [], fields: ["order_id"], total: 0 }
				const result = await receive(mode, cb => client.Orders.search("example", { fields: "order_id" }, cb))
				assert.deepStrictEqual(result, [])
				assert.strictEqual("total" in result, false)
				assert.strictEqual("fields" in result, false)
			})
		})
	}
})
