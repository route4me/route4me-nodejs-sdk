"use strict"

const run = require("../run-example")

function isCalendarDate(value) {
	if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
	const date = new Date(value + "T00:00:00Z")
	return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

// Set ROUTE4ME_API_KEY, then run from the repository root:
// node examples/RouteExamples/get-schedule-calendar.js YYYY-MM-DD YYYY-MM-DD TIMEZONE_OFFSET_MINUTES
// For example: 2026-12-01 2026-12-07 -300. Reads orders, contacts and route counts.
async function getScheduleCalendar(client, [dateFrom, dateTo, timezoneOffset, ...extra] = []) {
	if (extra.length || !isCalendarDate(dateFrom) || !isCalendarDate(dateTo) || dateFrom > dateTo) {
		throw new RangeError("Supply an ordered pair of valid YYYY-MM-DD calendar dates and a timezone offset in minutes.")
	}
	if (typeof timezoneOffset !== "string" || !/^[+-]?\d+$/.test(timezoneOffset)
		|| !Number.isSafeInteger(Number(timezoneOffset))) {
		throw new RangeError("Supply a signed integer timezone offset in minutes, including zero for UTC.")
	}
	return client.Routes.get_schedule_calendar({
		date_from_string: dateFrom,
		date_to_string: dateTo,
		timezone_offset_minutes: Number(timezoneOffset),
		orders: true,
		ab: true,
		routes_count: true,
	})
}

if (require.main === module) run(getScheduleCalendar, { failureMessage: "The schedule calendar request failed." })
module.exports = getScheduleCalendar
