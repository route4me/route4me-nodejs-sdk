"use strict"

const assert = require("assert")
const get = require("../../examples/Optimizations/get-an-optimization")
const list = require("../../examples/Optimizations/list-optimizations")
const update = require("../../examples/Optimizations/update-an-optimization")
const remove = require("../../examples/Optimizations/remove-an-optimization")
const { runExample } = require("../../examples/Optimizations/run-example")

describe("Runnable optimization examples", () => {
	it("reads the selected optimization", async () => {
		const resource = { get: async id => ({ optimization_problem_id: id, state: 4 }) }
		assert.deepStrictEqual(await get(resource, ["demo"]), { id: "demo", state: 4 })
	})

	it("lists unfiltered pages with defaults and explicit pagination", async () => {
		const calls = []
		const resource = { list: async (states, options) => {
			calls.push([states, options])
			return { optimizations: [{ optimization_problem_id: "one" }] }
		} }
		assert.deepStrictEqual(await list(resource, []), ["one"])
		assert.deepStrictEqual(await list(resource, ["5", "10"]), ["one"])
		assert.deepStrictEqual(calls, [[[], { limit: 20, offset: 0 }], [[], { limit: 5, offset: 10 }]])
	})

	it("reoptimizes only when the caller selects it", async () => {
		const calls = []
		const resource = { update: async (...args) => calls.push(args) }
		await update(resource, ["one", "First name"])
		await update(resource, ["two", "Second name", "--reoptimize"])
		assert.deepStrictEqual(calls, [
			["one", { parameters: { route_name: "First name" } }, false],
			["two", { parameters: { route_name: "Second name" } }, true]
		])
	})

	it("removes only the IDs passed to the example", async () => {
		const resource = { remove: async ids => {
			assert.deepStrictEqual(ids, ["one", "two"])
			return { removed: 2 }
		} }
		assert.deepStrictEqual(await remove(resource, ["one", "two"]), { removed: 2 })
	})

	it("rejects missing or invalid inputs before using the SDK", async () => {
		await assert.rejects(get({}, []), /optimization ID/)
		await assert.rejects(list({}, ["0"]), /page size/)
		await assert.rejects(list({}, ["2", "-1"]), /offset/)
		await assert.rejects(update({}, ["one"]), /route name/)
		await assert.rejects(update({}, ["one", "Name", "--unknown"]), /reoptimize/)
		await assert.rejects(remove({}, []), /IDs to delete/)
	})

	it("reports a missing key before calling the example", async () => {
		const previousKey = process.env.ROUTE4ME_API_KEY
		const previousExitCode = process.exitCode
		const previousError = console.error
		let message
		try {
			delete process.env.ROUTE4ME_API_KEY
			console.error = text => { message = text }
			await runExample(() => { throw new Error("Unexpected example execution") })
			assert.strictEqual(process.exitCode, 1)
			assert.match(message, /Set ROUTE4ME_API_KEY/)
		} finally {
			if (previousKey !== undefined) process.env.ROUTE4ME_API_KEY = previousKey
			process.exitCode = previousExitCode
			console.error = previousError
		}
	})
})
