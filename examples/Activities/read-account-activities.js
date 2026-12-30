"use strict"

// Share the read operation while keeping the feed filter visible in each example.
function readAccountActivities(query) {
	return function read(client, args = []) {
		if (args.length) throw new RangeError("This account-wide activity example takes no arguments.")
		return client.ActivityFeed.getactivities_example(query)
	}
}

module.exports = readAccountActivities
