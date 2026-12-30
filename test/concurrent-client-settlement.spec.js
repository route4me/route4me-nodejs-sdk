"use strict"

const assert = require("assert")
const mock = require("superagent-mocker")(require("superagent"))
const sdk = require("../dist")

describe("Concurrent client request settlement", () => {
	const endpoint = "https://api.route4me.com/api.v4/optimization_problem.php"
	const keys = { a: "1".repeat(32), b: "2".repeat(32) }
	let previousTimeout

	beforeEach(() => {
		previousTimeout = mock.timeout
		mock.timeout = 0
		mock.clearRoutes()
	})

	afterEach(() => {
		mock.clearRoutes()
		mock.timeout = previousTimeout
	})

	function page(owner, offset) {
		return {
			owner, offset, total: 30,
			optimizations: [{ optimization_problem_id: `${owner}-${offset}`, state: 1,
				parameters: { route_name: `Synthetic ${owner}`, route_time: 0 } }],
			metadata: { enabled: false, missing: null, labels: [owner, "complete response"] },
		}
	}

	for (const mode of ["callback", "promise"]) {
		it(`isolates overlapping ${mode} clients through a failure and subsequent reads`, async () => {
			const requests = []
			const validations = { a: [], b: [] }
			const clients = {}
			for (const owner of ["a", "b"]) {
				clients[owner] = sdk(keys[owner], {
					promise: mode === "promise",
					validate(body, context) {
						validations[owner].push({ body, context })
						return body
					},
				})
			}
			const failureBody = { owner: "b", offset: 10, errors: ["Synthetic unavailable page"] }
			mock.get("*", req => {
				requests.push({ method: req.method, url: req.url, query: req.query,
					body: req.body, contentType: req.headers["content-type"] })
				const owner = Object.keys(keys).find(name => keys[name] === req.query.api_key)
				const offset = Number(req.query.offset)
				if (owner === "b" && offset === 10) {
					return { status: 503, statusCode: 503, body: failureBody }
				}
				return { status: 200, statusCode: 200, body: page(owner, offset) }
			})

			const calls = []
			let pending = 0
			let settled = 0
			function start(owner, offset) {
				const states = Object.freeze([1, 2])
				const options = Object.freeze({ limit: 10, offset })
				const call = { owner, offset, states, options, callbacks: 0 }
				calls.push(call)
				pending++
				function finish(error, value) {
					pending--
					settled++
					return { owner, offset, status: error ? "rejected" : "fulfilled", error, value }
				}
				if (mode === "promise") {
					const result = clients[owner].Optimizations.list(states, options)
					assert.ok(result instanceof Promise)
					return result.then(value => finish(null, value), error => finish(error))
				}
				return new Promise(resolve => {
					const returned = clients[owner].Optimizations.list(states, options, (error, value) => {
						call.callbacks++
						resolve(finish(error, value))
					})
					assert.strictEqual(returned, undefined)
				})
			}

			// Dispatch together without relying on response order or elapsed time.
			const first = [start("a", 0), start("b", 0), start("a", 10), start("b", 10)]
			const pendingAfterDispatch = pending
			const settledAfterDispatch = settled
			const results = await Promise.all(first)
			assert.strictEqual(pendingAfterDispatch, 4)
			assert.strictEqual(settledAfterDispatch, 0)
			assert.strictEqual(pending, 0)
			assert.strictEqual(settled, 4)
			assert.deepStrictEqual(results.map(({ owner, offset, status }) => ({ owner, offset, status })), [
				{ owner: "a", offset: 0, status: "fulfilled" },
				{ owner: "b", offset: 0, status: "fulfilled" },
				{ owner: "a", offset: 10, status: "fulfilled" },
				{ owner: "b", offset: 10, status: "rejected" },
			])
			for (const result of results.slice(0, 3)) {
				assert.strictEqual(result.error, null)
				assert.deepStrictEqual(result.value, page(result.owner, result.offset))
			}
			const failed = results[3]
			assert.strictEqual(failed.value, undefined)
			assert.ok(failed.error instanceof sdk.Route4MeApiError)
			assert.strictEqual(failed.error.innerError.status, 503)
			assert.deepStrictEqual(failed.error.innerError.response.body, failureBody)

			// Both clients remain usable after every initial request has settled.
			const recovery = await Promise.all([start("a", 20), start("b", 20)])
			for (const result of recovery) {
				assert.strictEqual(result.status, "fulfilled")
				assert.strictEqual(result.error, null)
				assert.deepStrictEqual(result.value, page(result.owner, 20))
			}
			await new Promise(resolve => setImmediate(resolve))
			assert.strictEqual(pending, 0)
			assert.strictEqual(settled, 6)
			assert.strictEqual(requests.length, 6)
			for (const call of calls) {
				assert.strictEqual(call.callbacks, mode === "callback" ? 1 : 0)
				assert.deepStrictEqual(call.states, [1, 2])
				assert.deepStrictEqual(call.options, { limit: 10, offset: call.offset })
				const matching = requests.filter(req => req.query.api_key === keys[call.owner]
					&& req.query.offset === String(call.offset))
				assert.deepStrictEqual(matching, [{ method: "GET", url: endpoint,
					query: { states: "1,2", limit: "10", offset: String(call.offset), api_key: keys[call.owner] },
					body: null, contentType: "application/json" }])
			}
			for (const owner of ["a", "b"]) {
				const offsets = owner === "a" ? [0, 10, 20] : [0, 20]
				assert.deepStrictEqual(validations[owner].sort((a, b) => a.body.offset - b.body.offset),
					offsets.map(offset => ({ body: page(owner, offset), context: "Optimizations.Optimizations" })))
			}
		})
	}
})
