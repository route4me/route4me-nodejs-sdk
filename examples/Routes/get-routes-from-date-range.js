"use strict"

const { run } = require("./route-example")

function isCalendarDate(value) {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
	const date = new Date(value + "T00:00:00Z")
	return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}

async function getRoutesFromDateRange(client, [startDate, endDate, ...extra]) {
	if (extra.length || !isCalendarDate(startDate) || !isCalendarDate(endDate)) {
		throw new RangeError("Supply a start date and an end date in YYYY-MM-DD format.")
	}
	if (startDate > endDate) throw new RangeError("The end date must be on or after the start date.")
	return client.Routes.list({ startDate, endDate, offset: 0, limit: 10 })
}

if (require.main === module) run(getRoutesFromDateRange)
module.exports = getRoutesFromDateRange
