"use strict"

const Route4Me = require("../..")

async function updateSchedule(schedules, id, json) {
	if (!id || !id.trim()) throw new TypeError("Supply a schedule ID.")
	const payload = JSON.parse(json)
	if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
		throw new TypeError("Supply a schedule JSON object.")
	}
	return schedules.updateSchedule(id, payload)
}

async function main() {
	const apiKey = process.env.ROUTE4ME_API_KEY
	const id = process.argv[2]
	if (!apiKey || !id || process.stdin.isTTY) {
		console.error("Set ROUTE4ME_API_KEY and pipe schedule JSON into node examples/Schedules/update-schedule.js <schedule-id>.")
		process.exitCode = 1
		return
	}
	try {
		process.stdin.setEncoding("utf8")
		let json = ""
		for await (const chunk of process.stdin) json += chunk
		const client = Route4Me(apiKey, { promise: true })
		await updateSchedule(client.Schedules, id, json)
		console.log("The schedule update completed.")
	} catch (err) {
		console.error(err instanceof SyntaxError ? "The input must be valid JSON." : "The schedule update failed.")
		process.exitCode = 1
	}
}

module.exports = updateSchedule
if (require.main === module) main()
