"use strict"

const { runExample, UsageError } = require("./run-example")
const { isCalendarDate } = require("../../src/utils")

async function getOptimizationsFromDateRange(optimizations, args = []) {
	const [startDate, endDate] = args
	if (args.length !== 2 || !isCalendarDate(startDate) || !isCalendarDate(endDate) || startDate > endDate) {
		throw new UsageError("Supply start and end dates as YYYY-MM-DD in chronological order.")
	}
	return optimizations.listFiltered({ start_date: startDate, end_date: endDate, limit: 10, offset: 0 })
}

module.exports = getOptimizationsFromDateRange
if (require.main === module) runExample(getOptimizationsFromDateRange)
