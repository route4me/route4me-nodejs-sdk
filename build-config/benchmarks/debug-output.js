"use strict"

const assert = require("assert")
const { createRequire } = require("module")

function start(packageRoot, mode, syntheticKey) {
	const stagedRequire = createRequire(require.resolve(packageRoot))
	const debug = stagedRequire("debug")
	const debugVersion = stagedRequire("debug/package.json").version
	const previousNamespaces = debug.disable()
	debug.enable(mode === "on" ? "route4me" : "")
	const previousWrite = process.stderr.write
	let writes = 0
	let matchedWrites = 0
	let bytes = 0
	let maxWriteBytes = 0
	let containsKey = false
	let stopped = false
	process.stderr.write = function (chunk, encoding, callback) {
		const enc = typeof encoding === "string" ? encoding : "utf8"
		const text = typeof chunk === "string" ? chunk : Buffer.from(chunk).toString(enc)
		const length = typeof chunk === "string" ? Buffer.byteLength(chunk, enc) : chunk.length
		writes++
		bytes += length
		maxWriteBytes = Math.max(maxWriteBytes, length)
		if (text.includes("route resequence BODY:")) matchedWrites++
		if (text.includes(syntheticKey)) containsKey = true
		const cb = typeof encoding === "function" ? encoding : callback
		if (cb) setImmediate(cb)
		return true
	}
	return {
		verify(expectedCalls) {
			assert.strictEqual(containsKey, false, "Debug output contained the synthetic account key")
			assert.strictEqual(writes, mode === "on" ? expectedCalls : 0)
			assert.strictEqual(matchedWrites, writes, "Unexpected debug output reached the sink")
		},
		stats() {
			return { debugMode: mode, debugVersion, debugWrites: writes, emittedDebugBytes: bytes,
				maxDebugWriteBytes: maxWriteBytes }
		},
		stop() {
			if (stopped) return
			stopped = true
			process.stderr.write = previousWrite
			debug.enable(previousNamespaces)
		},
	}
}

module.exports = { start }
