"use strict"

const { Spec } = require("mocha").reporters

module.exports = class RuntimeReporter extends Spec {
	constructor(runner, options) {
		super(runner, options)
		runner.once("end", () => {
			const { passes, failures, pending } = runner.stats
			console.log(`Node ${process.version}: ${passes + failures} executed, ${pending} skipped, ${failures} failed`)
		})
	}
}
