"use strict"

const { runExample, UsageError } = require("./run-example")

async function getOptimizationsByText(optimizations, args = []) {
	const [query] = args
	if (args.length !== 1 || typeof query !== "string" || !query.trim()) {
		throw new UsageError("Supply one nonblank search phrase. Quote a phrase containing spaces.")
	}
	return optimizations.listFiltered({ query, limit: 10, offset: 0 })
}

module.exports = getOptimizationsByText
if (require.main === module) runExample(getOptimizationsByText)
