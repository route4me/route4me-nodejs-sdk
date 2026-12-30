"use strict"

const run = require("../run-example")

function searchDestinationUpdates(client, args = []) {
	if (args.length) throw new RangeError("This example takes no arguments.")
	const feed = client.ActivityFeed
	return feed.getactivities_example({ activity_type: feed.ActivityTypeEnum.UpdateDestinations })
}

if (require.main === module) run(searchDestinationUpdates)
module.exports = searchDestinationUpdates
