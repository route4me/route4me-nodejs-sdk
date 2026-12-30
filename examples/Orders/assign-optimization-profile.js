"use strict"

// Importing this example does not make a request.
function assignOptimizationProfile(client, groupId, profileId, callback) {
	return client.Orders.assignOptimizationProfile(groupId, profileId, callback)
}

module.exports = assignOptimizationProfile

if (require.main === module) {
	const groupId = process.argv[2]
	const profileId = process.argv[3]
	const key = process.env.ROUTE4ME_API_KEY
	if (!key || !groupId || !profileId || process.argv.length !== 4) {
		console.error("Set ROUTE4ME_API_KEY and run: node examples/Orders/assign-optimization-profile.js GROUP_ID PROFILE_ID")
		process.exitCode = 1
	} else {
		const route4me = require("../../dist")
		assignOptimizationProfile(route4me(key, { promise: true }), groupId, profileId)
			.then(reply => console.log(JSON.stringify(reply, null, 2)))
			.catch(() => {
				console.error("The order-group profile assignment failed.")
				process.exitCode = 1
			})
	}
}
