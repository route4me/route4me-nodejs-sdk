"use strict"

const assert = require("assert")
const crypto = require("crypto")
const v8 = require("v8")
const { measure } = require("./sample")
const { names, build } = require("./collection-workloads")

function run(args) {
	const [packageRoot, workload, sizeText, seedText, warmupText, iterationsText] = args
	const observeGc = args.length === 7 && args[6] === "observe-gc"
	const debugMode = args.length === 7 && args[6] === "observe-debug"
		? (workload === "route-resequence-debug-off" ? "off" : workload === "route-resequence-debug-on" ? "on" : null) : null
	const fixtureWorkload = debugMode ? "route-resequence" : workload
	const [size, seed, warmup, iterations] = [sizeText, seedText, warmupText, iterationsText].map(Number)
	if ((!observeGc && !debugMode && args.length !== 6) || !names.includes(fixtureWorkload)
		|| ![size, seed, warmup, iterations].every(Number.isSafeInteger)
		|| size < 1 || size > 10000 || seed < 0 || seed > 0xffffffff || warmup < 1 || iterations < 1) {
		throw new Error("Invalid collection sample arguments")
	}
	const guard = require("../../test/offline-guard")
	// SDK import/client construction are deliberately outside the operation timings.
	const sdk = require(packageRoot)
	const client = sdk("0".repeat(32))
	const setup = measure(() => build(fixtureWorkload, size, seed))
	const fixture = setup.value
	const pristine = build(fixtureWorkload, size, seed)
	const resource = client[fixture.resource]
	if (!resource || !resource.r || typeof resource.r._makeRequest !== "function"
		|| typeof resource[fixture.method] !== "function") {
		throw new Error("The staged SDK lacks the expected collection path or request seam")
	}
	let captured
	let preparations = 0
	// Stop before RequestManager, serialization, callbacks, promises and HTTP transport.
	resource.r._makeRequest = options => { captured = options; preparations++; return options }
	const operation = fixtureWorkload === "route-resequence"
		? () => resource.resequence("synthetic-route", fixture.input.order)
		: () => resource.list(fixture.input.ids, fixture.input.options)
	function verify() {
		assert.ok(captured, "The resource must reach the request capture")
		assert.deepStrictEqual({ method: captured.method, path: captured.path, qs: captured.qs,
			body: captured.body, validationContext: captured.validationContext }, fixture.expected)
		assert.deepStrictEqual(fixture.input, pristine.input, "The SDK changed caller-owned input")
	}
	function repeat(count) {
		for (let index = 0; index < count; index++) operation()
	}

	const debugOutput = debugMode ? require("./debug-output").start(packageRoot, debugMode, "0".repeat(32)) : null
	try {
		const gcObserver = observeGc ? require("./gc-observer").start() : null
		if (gcObserver) gcObserver.snapshot("before")
		const memoryBefore = process.memoryUsage()
		const first = measure(operation)
		assert.strictEqual(first.value, captured)
		first.value = undefined
		verify()
		const memoryAfterFirst = process.memoryUsage()
		if (gcObserver) gcObserver.snapshot("after-first")
		const warming = measure(() => repeat(warmup))
		verify()
		if (gcObserver) gcObserver.snapshot("after-warmup")
		const repeated = measure(() => repeat(iterations))
		const memoryAfterRepeated = process.memoryUsage()
		verify()
		assert.strictEqual(preparations, 1 + warmup + iterations)
		if (debugOutput) debugOutput.verify(preparations)
		if (gcObserver) gcObserver.snapshot("after-repeated")
		const gcResult = gcObserver ? gcObserver.finish() : null
		const cpuMs = repeated.timing.userCpuMs + repeated.timing.systemCpuMs
		const observation = {
			pid: process.pid, workload, inputRecords: size, outputRecords: fixture.outputRecords, seed,
			warmupOperations: warmup, measuredOperations: iterations, capturedRequestPreparations: preparations,
			setup: setup.timing, first: first.timing, warmup: warming.timing, repeated: repeated.timing,
			meanRepeatedWallMs: repeated.timing.wallMs / iterations,
			repeatedCpuMsPerInputRecord: cpuMs / (iterations * size),
			repeatedInputRecordsPerSecond: iterations * size * 1000 / repeated.timing.wallMs,
			memoryBefore, memoryAfterFirst, memoryAfterRepeated,
			peakRssKiB: process.resourceUsage().maxRSS,
			requestDigest: crypto.createHash("sha256").update(JSON.stringify(fixture.expected)).digest("hex"),
			node: process.version, v8: process.versions.v8, execArgv: process.execArgv,
			heapSizeLimitBytes: v8.getHeapStatistics().heap_size_limit,
		}
		if (debugOutput) Object.assign(observation, debugOutput.stats())
		function publish(result) {
			process.once("beforeExit", () => {
				const connectionAttempts = guard.getConnectionAttempts()
				if (connectionAttempts) throw new Error("The SDK attempted an outbound connection during the collection sample")
				process.stdout.write(JSON.stringify({ ...result, connectionAttempts }))
			})
		}
		if (gcResult) return gcResult.then(gc => publish({
			observationMode: "instrumented-gc", timingComparable: false,
			pid: observation.pid, workload, inputRecords: size, outputRecords: fixture.outputRecords, seed,
			warmupOperations: warmup, measuredOperations: iterations, capturedRequestPreparations: preparations,
			gcCount: gc.count, gcDurationMs: gc.durationMs, gc,
			peakRssKiB: process.resourceUsage().maxRSS, requestDigest: observation.requestDigest,
			node: observation.node, v8: observation.v8, execArgv: observation.execArgv,
			heapSizeLimitBytes: observation.heapSizeLimitBytes,
		}))
		publish(observation)
	} finally {
		if (debugOutput) debugOutput.stop()
	}
}

if (require.main === module) {
	const pending = run(process.argv.slice(2))
	if (pending) pending.catch(error => {
		process.stderr.write(`GC observation failed: ${error.name}\n`)
		process.exitCode = 1
	})
}
