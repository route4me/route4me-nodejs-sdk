"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/get-last-activities.js
// Read the first ten activities since the same local time seven calendar days ago.
async function getLastActivities(client, args = []) {
	if (args.length) throw new RangeError("This example takes no arguments.")
	const cutoff = new Date(Date.now())
	cutoff.setDate(cutoff.getDate() - 7)
	const start = Math.floor(cutoff.getTime() / 1000)
	return client.ActivityFeed.getactivities_example({ limit: 10, offset: 0, start })
}

if (require.main === module) run(getLastActivities)
module.exports = getLastActivities
