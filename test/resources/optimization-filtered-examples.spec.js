"use strict"

const assert = require("assert")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const Route4Me = require("../..")
const byText = require("../../examples/Optimizations/get-optimizations-by-text")
const byDates = require("../../examples/Optimizations/get-optimizations-from-date-range")
const { UsageError } = require("../../examples/Optimizations/run-example")

const apiKey = "offline-optimization-filter-key"
const query = "  O'Hare + São / A&B?x=1#東京  "
const response = {
	optimizations: [{ optimization_problem_id: "0001", custom_data: { missing: null, enabled: false, count: 0 } }],
	total: 1, metadata: { next: "cursor/0002", extra: false },
}
const emptyResponse = { optimizations: [], total: 0, metadata: { next: null, extra: false } }

function invoke(client, promiseMode, method, ...args) {
	if (promiseMode) return client.Optimizations[method](...args)
	return new Promise((resolve, reject) => {
		const returned = client.Optimizations[method](...args, (error, value) => {
			if (error) reject(error)
			else resolve(value)
		})
		assert.strictEqual(returned, undefined, "The callback SDK mode must remain callback based")
	})
}

describe("Filtered optimization lists and examples", () => {
	let captured
	let reply

	beforeEach(() => {
		captured = []
		reply = { body: response }
		saMock.clearRoutes()
		saMock.get("*", req => {
			req.method = "GET"
			captured.push(req)
			return reply
		})
		for (const method of ["post", "put", "del"]) {
			saMock[method]("*", () => assert.fail("Filtered listing must only send a GET"))
		}
	})
	afterEach(() => saMock.clearRoutes())

	function expectQuery(client, expected) {
		assert.strictEqual(captured.length, 1)
		helper.expectRequest(captured[0], "GET", client.baseUrl() + "/api.v4/optimization_problem.php", expected, null)
		assert.strictEqual(captured[0].query.api_key, apiKey)
	}

	for (const promiseMode of [false, true]) {
		describe(promiseMode ? "promise SDK mode" : "callback SDK mode", () => {
			it("preserves search text, zero pagination, input ownership and the existing validation context", async () => {
				const contexts = []
				const client = new Route4Me(apiKey, { promise: promiseMode, validate: (body, context) => {
					contexts.push(context)
					return body
				} })
				const filters = Object.freeze({ query, limit: 0, offset: 0,
					states: Object.freeze([1]), optimization_problem_id: "ignored", api_key: "ignored" })
				assert.deepStrictEqual(await invoke(client, promiseMode, "listFiltered", filters), response)
				expectQuery(client, { query, limit: "0", offset: "0" })
				assert.deepStrictEqual(filters, { query, limit: 0, offset: 0,
					states: [1], optimization_problem_id: "ignored", api_key: "ignored" })
				assert.deepStrictEqual(contexts, ["Optimizations.Optimizations"])
			})

			it("passes both leap-day bounds and explicit pagination without date conversion", async () => {
				const client = new Route4Me(apiKey, { promise: promiseMode })
				const filters = Object.freeze({ start_date: "2024-02-29", end_date: "2024-03-01", limit: 10, offset: 20 })
				assert.deepStrictEqual(await invoke(client, promiseMode, "listFiltered", filters), response)
				expectQuery(client, { start_date: "2024-02-29", end_date: "2024-03-01", limit: "10", offset: "20" })
				assert.deepStrictEqual(filters, { start_date: "2024-02-29", end_date: "2024-03-01", limit: 10, offset: 20 })
			})

			it("allows text together with a complete same-day range and leaves omitted pagination absent", async () => {
				const client = new Route4Me(apiKey, { promise: promiseMode })
				await invoke(client, promiseMode, "listFiltered", {
					query, start_date: "2000-02-29", end_date: "2000-02-29", ignored: "unused",
				})
				expectQuery(client, { query, start_date: "2000-02-29", end_date: "2000-02-29" })
			})

			it("preserves the complete empty page without requesting another page", async () => {
				reply = { body: emptyResponse }
				const client = new Route4Me(apiKey, { promise: promiseMode })
				assert.deepStrictEqual(await invoke(client, promiseMode, "listFiltered", { query }), emptyResponse)
				expectQuery(client, { query })
			})

			it("reports an API failure through the selected SDK mode", async () => {
				reply = { status: 403, statusCode: 403, body: { error: "Synthetic filtered-list failure" } }
				const client = new Route4Me(apiKey, { promise: promiseMode })
				await assert.rejects(invoke(client, promiseMode, "listFiltered", { query }),
					error => error instanceof Route4Me.Route4MeApiError)
				expectQuery(client, { query })
			})

			it("keeps legacy list ignoring text/date fields", async () => {
				const client = new Route4Me(apiKey, { promise: promiseMode })
				const options = Object.freeze({ query, start_date: "2024-02-29", end_date: "2024-03-01", limit: 0, offset: 0 })
				assert.deepStrictEqual(await invoke(client, promiseMode, "list", [1, 3], options), response)
				expectQuery(client, { states: "1,3", limit: "0", offset: "0" })
				assert.deepStrictEqual(options, { query, start_date: "2024-02-29", end_date: "2024-03-01", limit: 0, offset: 0 })
			})
		})
	}

	it("delivers invalid-filter errors asynchronously to a callback without sending a request", async () => {
		const client = new Route4Me(apiKey, { promise: false })
		let returned
		await new Promise((resolve, reject) => {
			let inCall = true
			returned = client.Optimizations.listFiltered({ query: " " }, (error, result) => {
				try {
					assert.strictEqual(inCall, false)
					assert.ok(error instanceof Error)
					assert.strictEqual(result, undefined)
					resolve()
				} catch (failure) { reject(failure) }
			})
			inCall = false
		})
		assert.strictEqual(returned, undefined)
		assert.strictEqual(captured.length, 0)
	})

	it("rejects absent or malformed filters through a promise without sending a request", async () => {
		const client = new Route4Me(apiKey, { promise: true })
		const invalid = [undefined, null, [], "text", {}, { limit: 10 }, { query: "" }, { query: 17 },
			{ start_date: "2024-02-29" }, { end_date: "2024-03-01" },
			{ start_date: "2025-02-29", end_date: "2025-03-01" },
			{ start_date: "2024-03-02", end_date: "2024-03-01" },
			{ query, start_date: "2024-02-29" },
			{ query: " ", start_date: "2024-02-29", end_date: "2024-03-01" },
			{ start_date: "2024-02-29T00:00:00Z", end_date: "2024-03-01" }]
		for (const filters of invalid) {
			let pending
			assert.doesNotThrow(() => { pending = client.Optimizations.listFiltered(filters) })
			assert.ok(pending && typeof pending.then === "function")
			await assert.rejects(pending, Error)
		}
		assert.strictEqual(captured.length, 0)
	})

	const examples = [
		{ name: "text", operation: byText, args: [query], filters: { query, limit: 10, offset: 0 },
			wire: { query, limit: "10", offset: "0" }, invalid: [undefined, [], [""], [" "], [17], [query, "extra"]] },
		{ name: "date range", operation: byDates, args: ["2024-02-29", "2024-03-01"],
			filters: { start_date: "2024-02-29", end_date: "2024-03-01", limit: 10, offset: 0 },
			wire: { start_date: "2024-02-29", end_date: "2024-03-01", limit: "10", offset: "0" },
			invalid: [undefined, [], ["2024-02-29"], ["2024-02-29", "2024-03-01", "extra"],
				["2024-03-02", "2024-03-01"], ["1900-02-29", "1900-03-01"],
				["2024-04-31", "2024-05-01"], ["2024-2-29", "2024-03-01"],
				["2024-02-29T00:00:00Z", "2024-03-01"], ["2024-02-29", "2024-03-01\n"],
				[" 2024-02-29", "2024-03-01"], [20240229, "2024-03-01"]] },
	]

	for (const example of examples) {
		describe(example.name + " example", () => {
			for (const body of [response, emptyResponse]) {
				it("requests and preserves the full " + (body.total ? "populated" : "empty") + " page", async () => {
					reply = { body }
					const client = new Route4Me(apiKey, { promise: true })
					const args = Object.freeze(example.args.slice())
					assert.deepStrictEqual(await example.operation(client.Optimizations, args), body)
					expectQuery(client, example.wire)
					assert.deepStrictEqual(args, example.args)
				})
			}

			it("awaits filtered listing and returns the same full result", async () => {
				let complete
				let settled = false
				const optimizations = { listFiltered: filters => {
					assert.deepStrictEqual(filters, example.filters)
					return new Promise(resolve => { complete = resolve })
				} }
				const pending = example.operation(optimizations, Object.freeze(example.args.slice()))
					.then(value => { settled = true; return value })
				await Promise.resolve()
				assert.strictEqual(settled, false)
				complete(response)
				assert.strictEqual(await pending, response)
			})

			it("preserves the original SDK rejection", async () => {
				const failure = new Error("Synthetic filtered example failure")
				const optimizations = { listFiltered: () => Promise.reject(failure) }
				await assert.rejects(example.operation(optimizations, example.args), error => error === failure)
			})

			it("rejects malformed arguments before accessing the SDK", async () => {
				for (const args of example.invalid) await assert.rejects(example.operation({}, args), UsageError)
				assert.strictEqual(captured.length, 0)
			})
		})
	}
})
