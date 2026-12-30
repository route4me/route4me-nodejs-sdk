"use strict"

const run = require("../run-example")

async function addDeleteSchedule(client, [routeId, removal, ...extra] = []) {
	if (typeof routeId !== "string" || !/^[A-Za-z0-9_-]+$/.test(routeId) ||
		removal !== "--delete-all-route-schedules" || extra.length) {
		throw new RangeError("Supply a disposable route ID followed by --delete-all-route-schedules.")
	}

	const schedules = client.Schedules
	const created = await schedules.addSchedule({
		name: "Example schedule",
		schedule_blacklist: [],
		schedule: JSON.stringify({ enabled: true, mode: "daily", daily: { every: 2 }, from: "2027-01-01", timestamp: 1798761600 }),
		timezone: "UTC",
	})
	const schedule = created && Array.isArray(created.data) && created.data[0]
	if (!schedule || typeof schedule.schedule_uid !== "string" || !schedule.schedule_uid.trim()) {
		throw new Error("The schedule creation response did not contain a schedule UID.")
	}

	const attached = await schedules.addRouteSchedule({ route_id: routeId, schedule_uid: schedule.schedule_uid })
	const routeSchedule = await schedules.getRouteSchedule(routeId)
	const removed = await schedules.deleteRouteSchedules(routeId)
	return { created, attached, routeSchedule, removed }
}

if (require.main === module) run(addDeleteSchedule, { failureMessage: "The schedule example failed." })
module.exports = addDeleteSchedule
