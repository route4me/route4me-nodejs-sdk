"use strict"

const { Route4Me } = require("../../src")
const periods = ["today", "yesterday", "thismonth", "7days", "14days", "30days", "60days", "90days", "all_time"]

function required(environment, name) {
	const value = environment[name]
	if ("string" !== typeof value || !value.trim()) {
		throw new Error(`Set ${name}`)
	}
	return value
}

function client(environment, history = false) {
	const apiKey = required(environment, "ROUTE4ME_API_KEY")
	const options = { promise: true }
	if (history) {
		// This client is dedicated to history: the existing method appends
		// /get_device_location.php to baseUrl. Other V4 methods use a default client.
		options.baseUrl = "https://api.route4me.com/api/track"
	}
	return new Route4Me(apiKey, options)
}

function period(environment) {
	const value = environment.ROUTE4ME_TIME_PERIOD || "today"
	if (!periods.includes(value)) {
		throw new Error("Choose a documented named period, or use get-history-between-dates.js for a custom range")
	}
	return value
}

function date(environment, name) {
	const value = required(environment, name)
	const dateOnly = /^\d{4}-\d{2}-\d{2}$/.test(value)
	if (!dateOnly && !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
		throw new Error(`${name} must be YYYY-MM-DD or an ISO timestamp with Z or a UTC offset`)
	}
	const calendarDay = value.slice(0, 10)
	const calendarDate = new Date(`${calendarDay}T00:00:00Z`)
	const parsed = dateOnly ? calendarDate : new Date(value)
	if (!Number.isFinite(parsed.valueOf()) || !Number.isFinite(calendarDate.valueOf())
		|| calendarDate.toISOString().slice(0, 10) !== calendarDay) {
		throw new Error(`${name} must contain a valid date`)
	}
	return parsed
}

function run(main) {
	return main().then((response) => {
		console.log(JSON.stringify(response, null, 2))
	}).catch(() => {
		console.error("Tracking request failed. Check the documented settings and account access.")
		process.exitCode = 1
	})
}

module.exports = { required, client, period, date, run }
