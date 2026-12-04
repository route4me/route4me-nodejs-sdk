"use strict"

const { PerformanceObserver, performance, constants } = require("perf_hooks")
const v8 = require("v8")

function start() {
	const startTime = performance.now()
	let endTime = Infinity
	let count = 0
	let durationMs = 0
	let maxDurationMs = 0
	const byKind = {}
	const snapshots = []
	const kinds = new Map([
		[constants.NODE_PERFORMANCE_GC_MAJOR, "major"],
		[constants.NODE_PERFORMANCE_GC_MINOR, "minor"],
		[constants.NODE_PERFORMANCE_GC_INCREMENTAL, "incremental"],
		[constants.NODE_PERFORMANCE_GC_WEAKCB, "weak-callback"],
	])
	function collect(entries) {
		for (const entry of entries) {
			if (entry.entryType !== "gc" || entry.startTime < startTime
				|| entry.startTime + entry.duration > endTime) continue
			const detail = entry.detail
			const kind = detail && detail.kind !== undefined ? detail.kind : entry.kind
			const key = kinds.get(kind) || "other"
			if (!byKind[key]) byKind[key] = { count: 0, durationMs: 0, maxDurationMs: 0 }
			byKind[key].count++
			byKind[key].durationMs += entry.duration
			byKind[key].maxDurationMs = Math.max(byKind[key].maxDurationMs, entry.duration)
			count++
			durationMs += entry.duration
			maxDurationMs = Math.max(maxDurationMs, entry.duration)
		}
	}
	const observer = new PerformanceObserver(list => collect(list.getEntries()))
	observer.observe({ entryTypes: ["gc"], buffered: true })
	return {
		snapshot(phase) {
			if (snapshots.length === 4) throw new Error("GC snapshot limit exceeded")
			snapshots.push({ phase, memory: process.memoryUsage(), heapSpaces: v8.getHeapSpaceStatistics() })
		},
		async finish() {
			endTime = performance.now()
			try {
				// Deliver buffered notifications; Node 12 has no takeRecords method.
				await new Promise(resolve => setImmediate(resolve))
				await new Promise(resolve => setImmediate(resolve))
				if (typeof observer.takeRecords === "function") collect(observer.takeRecords())
			} finally {
				observer.disconnect()
			}
			return { windowMs: endTime - startTime, count, durationMs, maxDurationMs, byKind, snapshots }
		},
	}
}

module.exports = { start }
