"use strict"

const assert = require("assert")
const crypto = require("crypto")
const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const v8 = require("v8")
const { measure } = require("./sample")
const { sizes, repetitions, build } = require("./json-workload")

async function run(args) {
	const [packageRoot, workload, sizeText, seedText, warmupText, iterationsText] = args
	const [targetBytes, seed, warmup, iterations] = [sizeText, seedText, warmupText, iterationsText].map(Number)
	if (args.length !== 6 || workload !== "route-update-json" || !sizes.includes(targetBytes)
		|| !Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff
		|| warmup !== repetitions(targetBytes).warmup || iterations !== repetitions(targetBytes).iterations) {
		throw new Error("Invalid JSON sample arguments")
	}
	const guard = require("../../test/offline-guard")
	const sdk = require(packageRoot)
	const key = "0".repeat(32)
	const client = sdk(key)
	const setup = measure(() => build(targetBytes, seed))
	const { payload, expectedBody } = setup.value
	const pristine = build(targetBytes, seed).payload
	assert.strictEqual(expectedBody.length, targetBytes)
	assert.ok(payload.addresses.length > 0)
	const expectedPath = "/api.v4/route.php?route_id=synthetic-route&api_key=" + key
	const originalRequest = https.request
	let active
	let last
	let requests = 0

	// Keep the SDK and SuperAgent intact. Only replace the native HTTP sink.
	https.request = options => {
		if (active) throw new Error("Only one native request is allowed per operation")
		requests++
		const req = new EventEmitter()
		const headers = {}
		let chunks = []
		let byteLength = 0
		const capture = { req, options, headers, body: null, ended: false, responded: false }
		active = capture
		req.setNoDelay = () => req
		req.setHeader = (name, value) => { headers[name.toLowerCase()] = value }
		req.getHeader = name => headers[name.toLowerCase()]
		function append(chunk, encoding) {
			if (chunk == null) return
			const enc = typeof encoding === "string" ? encoding : "utf8"
			const length = typeof chunk === "string" ? Buffer.byteLength(chunk, enc) : chunk.length
			if (!Number.isSafeInteger(length) || byteLength + length > targetBytes) {
				throw new Error("Serialized body exceeds this workload's byte limit")
			}
			// Count UTF-8 conversion and byte capture in the measured interval.
			chunks.push(Buffer.from(chunk, enc))
			byteLength += length
		}
		req.write = (chunk, encoding, callback) => {
			append(chunk, encoding)
			const cb = typeof encoding === "function" ? encoding : callback
			if (cb) cb()
			return true
		}
		req.end = (chunk, encoding, callback) => {
			if (capture.ended) throw new Error("The native request ended twice")
			append(chunk, encoding)
			capture.body = chunks.length === 1 ? chunks[0] : Buffer.concat(chunks, byteLength)
			chunks = []
			capture.ended = true
			const cb = typeof encoding === "function" ? encoding : callback
			if (cb) cb()
			return req
		}
		req.abort = req.destroy = () => {
			req.emit("error", new Error("The synthetic request was aborted"))
			return req
		}
		capture.respond = () => {
			assert.ok(capture.ended && !capture.responded)
			capture.responded = true
			const res = new PassThrough()
			res.statusCode = 200
			res.statusMessage = "OK"
			res.headers = { "content-type": "application/json" }
			res.req = req
			req.emit("response", res)
			res.end("{}")
		}
		return req
	}

	async function operation() {
		active = null
		last = null
		let complete
		let fail
		const response = new Promise((resolve, reject) => { complete = resolve; fail = reject })
		// Prevent an unhandled rejection if a synchronous preparation error also occurs.
		response.catch(() => {})
		try {
			const measured = measure(() => client.Routes.update("synthetic-route", payload,
				(error, result) => error ? fail(error) : complete(result)))
			assert.ok(active && active.ended, "Expected synchronous JSON byte capture")
			last = active
			// Response parsing, callbacks, assertions and event-loop draining are untimed.
			active.respond()
			assert.deepStrictEqual(await response, {})
			await new Promise(resolve => setImmediate(resolve))
			return measured.timing
		} catch (error) {
			if (active && !active.responded) active.req.emit("error", error)
			throw error
		}
	}

	async function phase(count) {
		const total = { wallMs: 0, userCpuMs: 0, systemCpuMs: 0 }
		for (let index = 0; index < count; index++) {
			const timing = await operation()
			for (const key of Object.keys(total)) total[key] += timing[key]
		}
		return total
	}

	function verify() {
		assert.strictEqual(last.options.method, "PUT")
		assert.strictEqual(last.options.host, "api.route4me.com")
		assert.strictEqual(last.options.path, expectedPath)
		assert.strictEqual(last.headers["content-type"], "application/json")
		assert.strictEqual(Number(last.headers["content-length"]), targetBytes)
		assert.deepStrictEqual(last.body, expectedBody, "Serialized UTF-8 bytes differ")
		assert.deepStrictEqual(JSON.parse(last.body.toString("utf8")), JSON.parse(expectedBody.toString("utf8")))
		assert.deepStrictEqual(payload, pristine, "The SDK changed caller-owned input")
	}

	try {
		const memoryBefore = process.memoryUsage()
		const first = await phase(1)
		const memoryAfterFirst = process.memoryUsage()
		verify()
		const warming = await phase(warmup)
		verify()
		const repeated = await phase(iterations)
		const memoryAfterRepeated = process.memoryUsage()
		verify()
		assert.strictEqual(requests, 1 + warmup + iterations)
		const cpuMs = repeated.userCpuMs + repeated.systemCpuMs
		const observation = {
			pid: process.pid, workload, targetBytes, serializedBytes: last.body.length,
			addressRecords: payload.addresses.length, seed, warmupOperations: warmup, measuredOperations: iterations,
			capturedRequests: requests, setup: setup.timing, first, warmup: warming, repeated,
			meanSerializationWallMs: repeated.wallMs / iterations,
			serializationCpuMsPerByte: cpuMs / (iterations * targetBytes),
			serializedBytesPerSecond: repeated.wallMs > 0 ? iterations * targetBytes * 1000 / repeated.wallMs : null,
			memoryBefore, memoryAfterFirst, memoryAfterRepeated, peakRssKiB: process.resourceUsage().maxRSS,
			requestDigest: crypto.createHash("sha256").update(last.body).digest("hex"),
			node: process.version, v8: process.versions.v8, execArgv: process.execArgv,
			heapSizeLimitBytes: v8.getHeapStatistics().heap_size_limit,
		}
		process.once("beforeExit", () => {
			const connectionAttempts = guard.getConnectionAttempts()
			if (connectionAttempts) throw new Error("The SDK attempted an outbound connection during the JSON sample")
			process.stdout.write(JSON.stringify({ ...observation, connectionAttempts }))
		})
	} finally {
		https.request = originalRequest
	}
}

if (require.main === module) run(process.argv.slice(2)).catch(error => {
	process.stderr.write(`JSON workload failed: ${error.name}\n`)
	process.exitCode = 1
})
