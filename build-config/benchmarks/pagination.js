"use strict"

const { run } = require("./paired")

const pageCounts = [1, 10, 100]
const pageSizes = [10, 100, 1000]

function repetitions() {
	return { warmup: 1, iterations: 3 }
}

if (require.main === module) run(process.argv.slice(2), {
	command: "pagination.js", child: "pagination-sample.js", defaultSeed: 223,
	names: pageCounts.map(count => "pages-" + count), sizes: pageSizes, sizeField: "pageSize",
	metricNames: ["meanTraversalWallMs", "meanFirstPageWallMs", "meanPageWaitMs",
		"meanConsumptionMsPerPage", "cpuMsPerRequest", "peakRssKiB"],
	metadata: { pageCounts, repetitions: repetitions() },
	repetitions,
})

module.exports = { pageCounts, pageSizes, repetitions }
