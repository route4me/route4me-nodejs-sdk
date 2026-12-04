"use strict"

const { run } = require("./paired")
const { sizes, repetitions } = require("./json-workload")

if (require.main === module) run(process.argv.slice(2), {
	command: "json-serialization.js", child: "json-sample.js", defaultSeed: 222,
	names: ["route-update-json"], sizes, sizeField: "targetBytes",
	metricNames: ["meanSerializationWallMs", "serializationCpuMsPerByte", "peakRssKiB"],
	metadata: { repetitionsBySize: sizes.map(bytes => ({ bytes, ...repetitions(bytes) })) },
	repetitions,
})
