"use strict"

const assert = require("assert")
const mock = require("superagent-mocker")(require("superagent"))
const sdk = require("..")
const { buildPage } = require("../build-config/benchmarks/pagination-sample")

describe("Offline pagination workload fixture", () => {
	it("rejects a misaligned offset and an offset past the final page", () => {
		assert.throws(() => buildPage(10, 1, 20, 223))
		assert.throws(() => buildPage(10, 20, 20, 223))
	})

	it("delivers two distinct consecutive pages through the public SDK", async () => {
		const key = "0".repeat(32)
		const client = sdk(key, { promise: true })
		const pageSize = 10
		const total = 20
		const seed = 223
		const offsets = []
		mock.get("*", req => {
			const offset = Number(req.query.offset)
			assert.strictEqual(req.url, client.baseUrl() + "/api.v4/optimization_problem.php")
			assert.deepStrictEqual(req.query, { limit: String(pageSize), offset: String(offset), api_key: key })
			offsets.push(offset)
			return { body: buildPage(pageSize, offset, total, seed) }
		})

		try {
			const first = await client.Optimizations.list([], { limit: pageSize, offset: 0 })
			const second = await client.Optimizations.list([], { limit: pageSize, offset: pageSize })
			assert.deepStrictEqual(offsets, [0, 10])
			assert.strictEqual(first.total, total)
			assert.strictEqual(second.total, total)
			assert.strictEqual(first.optimizations.length, pageSize)
			assert.strictEqual(second.optimizations.length, pageSize)
			const ids = first.optimizations.concat(second.optimizations).map(record => record.optimization_problem_id)
			assert.deepStrictEqual(ids, Array.from({ length: total }, (_, index) => "synthetic-223-" + index))
			assert.deepStrictEqual(buildPage(pageSize, 0, total, seed), first)
		} finally {
			mock.clearRoutes()
		}
	})
})
