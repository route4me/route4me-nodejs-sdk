"use strict"

const { run } = require("./paired")

if (require.main === module) run(process.argv.slice(2), {
	command: "debug-collections.js", child: "collection-sample.js", childArgs: ["observe-debug"], defaultSeed: 220,
	names: ["route-resequence-debug-off", "route-resequence-debug-on"],
	sizes: [1, 100, 10000], sizeField: "inputRecords",
	metricNames: ["meanRepeatedWallMs", "repeatedCpuMsPerInputRecord", "emittedDebugBytes", "peakRssKiB"],
	metadata: { comparison: "debug-off-and-on", warmupOperations: 100 },
	repetitions: size => ({ warmup: 100, iterations: Math.max(10, Math.ceil(10000 / size)) }),
})
