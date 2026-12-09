"use strict"

const assert = require("assert")
const crypto = require("crypto")
const fs = require("fs")
const { createRequire } = require("module")
const v8 = require("v8")
const { pageCounts, pageSizes, repetitions } = require("./pagination")

const endpoint = "https://api.route4me.com/api.v4/optimization_problem.php"

function buildPage(pageSize, offset, totalRecords, seed) {
	if (!pageSizes.includes(pageSize) || ![offset, totalRecords, seed].every(Number.isSafeInteger)
		|| offset < 0 || offset % pageSize !== 0 || totalRecords % pageSize !== 0
		|| totalRecords < pageSize || totalRecords > 100000 || offset + pageSize > totalRecords
		|| seed < 0 || seed > 0xffffffff) throw new RangeError("Invalid synthetic pagination bounds")
	const optimizations = Array.from({ length: pageSize }, (_, position) => {
		const index = offset + position
		return {
			optimization_problem_id: `synthetic-${seed}-${index}`,
			state: index % 6 + 1,
			parameters: { route_name: `Route ${seed} / ${index} São`, route_time: 0 },
			metadata: { index, missing: null, enabled: false },
		}
	})
	return { optimizations, total: totalRecords }
}

// Build the reference independently of the page generator and the staged SDK.
function expectedRecord(index, seed) {
	return {
		optimization_problem_id: "synthetic-" + seed + "-" + index,
		state: 1 + index % 6,
		parameters: { route_name: "Route " + seed + " / " + index + " São", route_time: 0 },
		metadata: { index, missing: null, enabled: false },
	}
}

function recordLine(record) {
	return JSON.stringify(record) + "\n"
}

function requestLine(method, url, query) {
	return JSON.stringify([method, url, query.limit, query.offset]) + "\n"
}

function reference(pageSize, pageCount, seed) {
	const totalRecords = pageSize * pageCount
	const records = crypto.createHash("sha256")
	const requests = crypto.createHash("sha256")
	let syntheticResponseBytes = 0
	for (let page = 0; page < pageCount; page++) {
		requests.update(requestLine("GET", endpoint, { limit: String(pageSize), offset: String(page * pageSize) }))
		syntheticResponseBytes += Buffer.byteLength('{"optimizations":[') + Buffer.byteLength('],"total":' + totalRecords + "}")
		for (let position = 0; position < pageSize; position++) {
			const record = expectedRecord(page * pageSize + position, seed)
			records.update(recordLine(record))
			syntheticResponseBytes += Buffer.byteLength(JSON.stringify(record)) + (position ? 1 : 0)
		}
	}
	return { records: totalRecords, requests: pageCount, syntheticResponseBytes,
		recordDigest: records.digest("hex"), requestDigest: requests.digest("hex") }
}

async function run(args) {
	const [packageRoot, workload, sizeText, seedText, warmupText, iterationsText] = args
	const [pageSize, seed, warmup, iterations] = [sizeText, seedText, warmupText, iterationsText].map(Number)
	const pageCount = pageCounts.find(count => workload === "pages-" + count)
	const policy = repetitions(pageSize)
	if (args.length !== 6 || !pageCount || !pageSizes.includes(pageSize)
		|| !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff
		|| warmup !== policy.warmup || iterations !== policy.iterations) throw new Error("Invalid pagination sample arguments")

	const guard = require("../../test/offline-guard")
	const stagedRequire = createRequire(require.resolve(packageRoot))
	const superagent = stagedRequire("superagent")
	const mock = require("superagent-mocker")(superagent)
	mock.timeout = 0 // The mock still schedules one zero-delay timer per request.
	const key = "0".repeat(32)
	const expected = reference(pageSize, pageCount, seed)
	let active
	let capturedRequests = 0
	let capturedRecords = 0
	let observedRecords = 0
	let observation

	try {
		const sdk = require(packageRoot)
		const client = sdk(key, { promise: true })
		assert.ok(client.Optimizations && typeof client.Optimizations.list === "function")
		mock.clearRoutes()
		mock.get("*", req => {
			capturedRequests++
			try {
				assert.ok(active, "Unexpected request outside a traversal")
				const offset = active.requests * pageSize
				assert.ok(active.requests < pageCount, "Unexpected extra page request")
				assert.strictEqual(req.method, "GET")
				assert.strictEqual(req.url, endpoint)
				assert.deepStrictEqual(req.query, { limit: String(pageSize), offset: String(offset), api_key: key })
				assert.strictEqual(req.body, null)
				assert.strictEqual(req.headers["content-type"], "application/json")
				active.requestHash.update(requestLine(req.method, req.url, req.query))
				active.requests++
				const fixtureStart = process.hrtime.bigint()
				const body = buildPage(pageSize, offset, expected.records, seed)
				active.syntheticResponseBytes += Buffer.byteLength(JSON.stringify(body))
				active.mockFixtureWallMs += Number(process.hrtime.bigint() - fixtureStart) / 1e6
				capturedRecords += body.optimizations.length
				return { status: 200, statusCode: 200, body }
			} catch (error) {
				if (active) active.failure = error
				return { status: 500, statusCode: 500, body: { error: "Synthetic pagination contract mismatch" } }
			}
		})

		async function traversal() {
			const recordHash = crypto.createHash("sha256")
			active = { requests: 0, syntheticResponseBytes: 0, mockFixtureWallMs: 0,
				requestHash: crypto.createHash("sha256") }
			let records = 0
			let firstPageWallMs
			let pageWaitWallMs = 0
			let consumptionWallMs = 0
			const cpuStart = process.cpuUsage()
			const start = process.hrtime.bigint()
			try {
				for (let pageNumber = 0; pageNumber < pageCount; pageNumber++) {
					const offset = pageNumber * pageSize
					const states = []
					const options = { limit: pageSize, offset }
					const pageStart = process.hrtime.bigint()
					let page = await client.Optimizations.list(states, options)
					pageWaitWallMs += Number(process.hrtime.bigint() - pageStart) / 1e6
					if (pageNumber === 0) firstPageWallMs = Number(process.hrtime.bigint() - start) / 1e6
					const consumptionStart = process.hrtime.bigint()
					if (active.failure) throw active.failure
					assert.deepStrictEqual(states, [])
					assert.deepStrictEqual(options, { limit: pageSize, offset })
					assert.deepStrictEqual(Object.keys(page).sort(), ["optimizations", "total"])
					assert.strictEqual(page.total, expected.records)
					assert.ok(Array.isArray(page.optimizations))
					assert.strictEqual(page.optimizations.length, pageSize)
					for (const record of page.optimizations) {
						recordHash.update(recordLine(record))
						records++
					}
					page = null // Do not retain completed pages or capture history.
					consumptionWallMs += Number(process.hrtime.bigint() - consumptionStart) / 1e6
				}
				const wallMs = Number(process.hrtime.bigint() - start) / 1e6
				const cpu = process.cpuUsage(cpuStart)
				const result = { wallMs, userCpuMs: cpu.user / 1000, systemCpuMs: cpu.system / 1000,
					firstPageWallMs, pageWaitWallMs, consumptionWallMs, mockFixtureWallMs: active.mockFixtureWallMs,
					requests: active.requests, records,
					syntheticResponseBytes: active.syntheticResponseBytes,
					requestDigest: active.requestHash.digest("hex"), recordDigest: recordHash.digest("hex") }
				for (const name of Object.keys(expected)) assert.strictEqual(result[name], expected[name])
				observedRecords += records
				return result
			} catch (error) {
				throw active.failure || error
			} finally {
				active = null
			}
		}

		const memoryBefore = process.memoryUsage()
		const first = await traversal()
		const memoryAfterFirst = process.memoryUsage()
		const warming = []
		for (let index = 0; index < warmup; index++) warming.push(await traversal())
		const measured = []
		for (let index = 0; index < iterations; index++) measured.push(await traversal())
		const memoryAfterRepeated = process.memoryUsage()
		const traversals = 1 + warmup + iterations
		assert.strictEqual(capturedRequests, traversals * pageCount)
		assert.strictEqual(capturedRecords, traversals * expected.records)
		assert.strictEqual(observedRecords, capturedRecords)
		assert.strictEqual(guard.getConnectionAttempts(), 0)
		const cpuMs = measured.reduce((sum, sample) => sum + sample.userCpuMs + sample.systemCpuMs, 0)
		observation = {
			pid: process.pid, workload, pageSize, seed, pageCount,
			requestDigest: expected.requestDigest, recordDigest: expected.recordDigest,
			warmupTraversals: warmup, measuredTraversals: iterations, traversals,
			requestsPerTraversal: pageCount, recordsPerTraversal: expected.records,
			syntheticResponseBytesPerTraversal: expected.syntheticResponseBytes,
			capturedRequests, capturedRecords, observedRecords,
			first, warmup: warming, measured,
			meanTraversalWallMs: measured.reduce((sum, sample) => sum + sample.wallMs, 0) / iterations,
			meanFirstPageWallMs: measured.reduce((sum, sample) => sum + sample.firstPageWallMs, 0) / iterations,
			meanPageWaitMs: measured.reduce((sum, sample) => sum + sample.pageWaitWallMs, 0) / (iterations * pageCount),
			meanConsumptionMsPerPage: measured.reduce((sum, sample) => sum + sample.consumptionWallMs, 0) / (iterations * pageCount),
			meanMockFixtureMsPerPage: measured.reduce((sum, sample) => sum + sample.mockFixtureWallMs, 0) / (iterations * pageCount),
			cpuMsPerRequest: cpuMs / (iterations * pageCount),
			memoryBefore, memoryAfterFirst, memoryAfterRepeated, peakRssKiB: process.resourceUsage().maxRSS,
			node: process.version, v8: process.versions.v8, execArgv: process.execArgv,
			heapSizeLimitBytes: v8.getHeapStatistics().heap_size_limit,
		}
	} finally {
		mock.clearRoutes()
	}

	// This disposable child publishes only after late beforeExit work has finished.
	process.once("exit", code => {
		const connectionAttempts = guard.getConnectionAttempts()
		if (code || connectionAttempts) {
			if (connectionAttempts) {
				fs.writeSync(2, "Pagination workload attempted an outbound connection.\n")
				process.exitCode = 1
			}
			return
		}
		fs.writeSync(1, JSON.stringify({ ...observation, connectionAttempts }))
	})
}

module.exports = { buildPage }

if (require.main === module) run(process.argv.slice(2)).catch(error => {
	process.stderr.write(`Pagination workload failed: ${error.name}\n`)
	process.exitCode = 1
})
