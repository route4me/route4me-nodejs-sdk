"use strict"

// Each invocation runs in a fresh process with the offline transport guard preloaded.
function measure(operation) {
	const cpuStart = process.cpuUsage()
	const start = process.hrtime.bigint()
	const value = operation()
	const wallMs = Number(process.hrtime.bigint() - start) / 1e6
	const cpu = process.cpuUsage(cpuStart)
	return { value, timing: { wallMs, userCpuMs: cpu.user / 1000, systemCpuMs: cpu.system / 1000 } }
}

function run(packageRoot) {
	const guard = require("../../test/offline-guard")
	const key = "0".repeat(32)
	const before = Object.keys(require.cache).length
	const sdk = measure(() => require(packageRoot))
	const firstClient = measure(() => sdk.value(key))

	if (!firstClient.value.Routes) throw new Error("The package did not construct a Routes client.")

	const observation = {
		pid: process.pid,
		load: sdk.timing,
		firstClient: firstClient.timing,
		addedModules: Object.keys(require.cache).length - before,
		memoryAfter: process.memoryUsage(),
		peakRssKiB: process.resourceUsage().maxRSS,
	}

	process.once("beforeExit", () => {
		const connectionAttempts = guard.getConnectionAttempts()
		if (connectionAttempts) throw new Error("The SDK attempted an outbound connection during startup.")
		process.stdout.write(JSON.stringify({ ...observation, connectionAttempts }))
	})
}

module.exports = { measure }

if (require.main === module) run(process.argv[2])
