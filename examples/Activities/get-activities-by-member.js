"use strict"

const run = require("../run-example")

// Usage: node examples/Activities/get-activities-by-member.js MEMBER_ID
async function getActivitiesByMember(client, [memberId, ...extra]) {
	if (extra.length) throw new RangeError("Supply exactly one member ID.")
	const id = Number(memberId)
	if (typeof memberId !== "string" || !/^\d+$/.test(memberId) || !Number.isSafeInteger(id) || id < 1) {
		throw new RangeError("Supply a positive integer member ID.")
	}
	return client.ActivityFeed.getactivities_example({ member_id: id, offset: 0, limit: 10 })
}

if (require.main === module) run(getActivitiesByMember)
module.exports = getActivitiesByMember
