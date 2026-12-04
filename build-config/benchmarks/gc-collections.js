"use strict"

const { run } = require("./paired")
const { names } = require("./collection-workloads")

if (require.main === module) run(process.argv.slice(2), {
	command: "gc-collections.js", child: "collection-sample.js", childArgs: ["observe-gc"], defaultSeed: 220,
	names, sizes: [1, 100, 10000], sizeField: "inputRecords",
	metricNames: ["gcCount", "gcDurationMs", "peakRssKiB"],
	metadata: { observationMode: "instrumented-gc", timingComparable: false, warmupOperations: 100 },
	repetitions: size => ({ warmup: 100, iterations: Math.max(10, Math.ceil(10000 / size)) }),
})
