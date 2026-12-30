"use strict"

const { runExample, UsageError } = require("./run-example")

async function updateOptimization(optimizations, args) {
	const [id, routeName, option] = args
	if (!id || !routeName || args.length > 3 || (option !== undefined && option !== "--reoptimize")) {
		throw new UsageError("Supply an optimization ID and route name, optionally followed by --reoptimize.")
	}
	const data = { parameters: { route_name: routeName } }
	await optimizations.update(id, data, option === "--reoptimize")
	return "Updated optimization " + id
}

module.exports = updateOptimization
if (require.main === module) runExample(updateOptimization)
