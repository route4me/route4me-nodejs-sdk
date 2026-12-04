"use strict"

const fs = require("fs")
const os = require("os")
const path = require("path")
const { execFileSync } = require("child_process")

function input(directory, revision) {
	const root = fs.realpathSync(directory)
	const manifest = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"))
	if (manifest.name !== "route4me-nodejs-sdk") throw new Error("Expected a Route4Me Node.js SDK package directory.")
	return { root, revision, version: manifest.version, entry: path.relative(root, require.resolve(root)) }
}

function sample(target) {
	const child = path.join(__dirname, "sample.js")
	const output = execFileSync(process.execPath, [child, target.root], {
		cwd: target.root,
		env: {},
		encoding: "utf8",
		timeout: 30000,
	})
	return JSON.parse(output)
}

function summarize(values) {
	const sorted = values.slice().sort((a, b) => a - b)
	const middle = Math.floor(sorted.length / 2)
	const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2
	return { median, p95: sorted[Math.ceil(sorted.length * 0.95) - 1] }
}

function main(args) {
	if (args.length !== 4 && args.length !== 5) {
		throw new Error("Usage: startup.js BASELINE_DIR BASELINE_REVISION CANDIDATE_DIR CANDIDATE_REVISION [PAIRS]")
	}
	const pairs = args.length === 5 ? Number(args[4]) : 40
	if (!Number.isSafeInteger(pairs) || pairs < 20) throw new Error("Use at least 20 pairs for p95.")
	const targets = { baseline: input(args[0], args[1]), candidate: input(args[2], args[3]) }
	const observations = []
	let failure = null
	for (let i = 0; i < pairs && !failure; i++) {
		const order = i % 2 === 0 ? ["baseline", "candidate"] : ["candidate", "baseline"]
		for (const role of order) {
			try {
				observations.push({ pair: i + 1, role, ...sample(targets[role]) })
			} catch (error) {
				failure = { pair: i + 1, role, code: error.code || error.name, status: error.status, signal: error.signal }
				break
			}
		}
	}

	const summary = {}
	const packages = {}
	for (const role of ["baseline", "candidate"]) {
		const { revision, version, entry } = targets[role]
		packages[role] = { revision, version, entry }
		if (failure) continue
		const rows = observations.filter(row => row.role === role)
		summary[role] = {
			loadWallMs: summarize(rows.map(row => row.load.wallMs)),
			firstClientWallMs: summarize(rows.map(row => row.firstClient.wallMs)),
			peakRssKiB: summarize(rows.map(row => row.peakRssKiB)),
		}
	}
	console.log(JSON.stringify({
		node: process.version, v8: process.versions.v8, platform: process.platform, architecture: process.arch,
		osRelease: os.release(), cpuModel: os.cpus()[0].model, pairs, packages, summary, observations, failure,
	}, null, 2))
	if (failure) process.exitCode = 1
}

module.exports = { input, summarize }

if (require.main === module) main(process.argv.slice(2))
