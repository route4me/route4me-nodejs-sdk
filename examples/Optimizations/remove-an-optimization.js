"use strict"

const { runExample, UsageError } = require("./run-example")

async function removeOptimizations(optimizations, ids) {
	if (!ids.length || ids.some(id => !id)) throw new UsageError("Supply the optimization IDs to delete.")
	const result = await optimizations.remove(ids)
	return { removed: result.removed }
}

module.exports = removeOptimizations
if (require.main === module) runExample(removeOptimizations)
