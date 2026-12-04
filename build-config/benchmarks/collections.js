"use strict"

const os = require("os")
const path = require("path")
const { execFileSync } = require("child_process")
const { input, summarize } = require("./startup")
const { names } = require("./collection-workloads")

const sizes = [1, 10, 100, 1000, 10000]
const warmupOperations = 100
const metricNames = ["meanRepeatedWallMs", "repeatedCpuMsPerInputRecord", "peakRssKiB"]

function sample(target, workload, size, seed) {
	const iterations = Math.max(10, Math.ceil(10000 / size))
	const output = execFileSync(process.execPath, [path.join(__dirname, "collection-sample.js"),
		target.root, workload, String(size), String(seed), String(warmupOperations), String(iterations)], {
		cwd: target.root, env: {}, encoding: "utf8", timeout: 30000,
	})
	return JSON.parse(output)
}

function comparison(rows, metric) {
	const baseline = rows.filter(row => row.role === "baseline")
	const candidate = rows.filter(row => row.role === "candidate")
	const differences = []
	const percentages = []
	for (const before of baseline) {
		const after = candidate.find(row => row.pair === before.pair)
		if (!after || before.requestDigest !== after.requestDigest) throw new Error("Paired workload requests differ")
		differences.push(after[metric] - before[metric])
		if (before[metric] !== 0) percentages.push(100 * (after[metric] - before[metric]) / before[metric])
	}
	return {
		baseline: summarize(baseline.map(row => row[metric])),
		candidate: summarize(candidate.map(row => row[metric])),
		pairedCandidateMinusBaseline: summarize(differences),
		pairedPercentChange: percentages.length ? summarize(percentages) : null,
		percentChangePairs: percentages.length,
	}
}

function main(args) {
	if (args.length < 4 || args.length > 6) {
		throw new Error("Usage: collections.js BASELINE_DIR BASELINE_REVISION CANDIDATE_DIR CANDIDATE_REVISION [PAIRS] [SEED]")
	}
	const pairs = args.length >= 5 ? Number(args[4]) : 20
	const seed = args.length >= 6 ? Number(args[5]) : 220
	if (!Number.isSafeInteger(pairs) || pairs < 20 || pairs > 200) throw new Error("Use 20 to 200 pairs")
	if (!Number.isSafeInteger(seed) || seed < 0 || seed > 0xffffffff) throw new Error("Seed must be an unsigned 32-bit integer")
	if (!args[1].trim() || !args[3].trim()) throw new Error("Both staged revisions must be identified")
	const targets = { baseline: input(args[0], args[1]), candidate: input(args[2], args[3]) }
	const observations = []
	let failure = null
	for (const workload of names) {
		for (const size of sizes) {
			for (let pair = 1; pair <= pairs && !failure; pair++) {
				const order = pair % 2 ? ["baseline", "candidate"] : ["candidate", "baseline"]
				for (const role of order) {
					try {
						observations.push({ pair, role, ...sample(targets[role], workload, size, seed) })
					} catch (error) {
						failure = { workload, size, pair, role, code: error.code || error.name,
							status: error.status, signal: error.signal }
						break
					}
				}
			}
		}
	}
	const summary = []
	if (!failure) {
		try {
			for (const workload of names) {
				for (const size of sizes) {
					const rows = observations.filter(row => row.workload === workload && row.inputRecords === size)
					const metrics = {}
					for (const metric of metricNames) metrics[metric] = comparison(rows, metric)
					summary.push({ workload, inputRecords: size, metrics })
				}
			}
		} catch (error) {
			failure = { stage: "paired comparison", code: error.name }
		}
	}
	const packages = {}
	for (const role of ["baseline", "candidate"]) {
		const { revision, version, entry } = targets[role]
		packages[role] = { revision, version, entry }
	}
	console.log(JSON.stringify({
		workloadVersion: 1, node: process.version, v8: process.versions.v8,
		platform: process.platform, architecture: process.arch, osRelease: os.release(),
		cpuModel: os.cpus()[0].model, pairs, seed, sizes, warmupOperations, packages,
		summary: failure ? [] : summary, observations, failure,
	}, null, 2))
	if (failure) process.exitCode = 1
}

if (require.main === module) main(process.argv.slice(2))
