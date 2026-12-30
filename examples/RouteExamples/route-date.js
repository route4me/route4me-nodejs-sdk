"use strict"

module.exports = function routeDate(daysFromToday) {
	const date = new Date(Date.now())
	date.setUTCHours(0, 0, 0, 0)
	date.setUTCDate(date.getUTCDate() + daysFromToday)
	return date.getTime() / 1000
}
