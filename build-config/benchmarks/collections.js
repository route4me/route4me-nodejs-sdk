"use strict"

const { run } = require("./paired")
const { names } = require("./collection-workloads")

if (require.main === module) run(process.argv.slice(2), {
	command: "collections.js", child: "collection-sample.js", defaultSeed: 220,
	names, sizes: [1, 10, 100, 1000, 10000], sizeField: "inputRecords",
	metricNames: ["meanRepeatedWallMs", "repeatedCpuMsPerInputRecord", "peakRssKiB"],
	metadata: { warmupOperations: 100 },
	repetitions: size => ({ warmup: 100, iterations: Math.max(10, Math.ceil(10000 / size)) }),
})
