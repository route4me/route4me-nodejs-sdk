"use strict"

const run = require("../run-vehicle-profile")

async function updateProfile(vehicles, args) {
	const [id, name] = args
	if (args.length !== 2 || !id || !name) throw new RangeError("Supply a profile ID and the new name.")
	return vehicles.updateCapacityProfiles(id, { name })
}

module.exports = updateProfile
if (require.main === module) run(updateProfile)
