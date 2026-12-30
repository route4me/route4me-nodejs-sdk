"use strict"

const { runExample, UsageError } = require("./run-example")

async function getOptimization(optimizations, args) {
	if (args.length !== 1 || !args[0]) throw new UsageError("Supply an optimization ID.")
	const result = await optimizations.get(args[0])
	return { id: result.optimization_problem_id, state: result.state }
}

module.exports = getOptimization
if (require.main === module) runExample(getOptimization)
