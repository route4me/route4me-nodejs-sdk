"use strict"

const { runExample, UsageError } = require("./run-example")

async function listOptimizations(optimizations, args) {
	const [limit = "20", offset = "0"] = args
	if (args.length > 2 || !/^[1-9]\d*$/.test(limit) || !/^\d+$/.test(offset)
		|| !Number.isSafeInteger(Number(limit)) || !Number.isSafeInteger(Number(offset))) {
		throw new UsageError("Supply an optional positive page size and non-negative offset.")
	}
	const page = await optimizations.list([], { limit: Number(limit), offset: Number(offset) })
	return page.optimizations.map(item => item.optimization_problem_id)
}

module.exports = listOptimizations
if (require.main === module) runExample(listOptimizations)
