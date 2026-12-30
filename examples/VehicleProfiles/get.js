"use strict"

const run = require("../run-vehicle-profile")

async function getProfile(vehicles, args) {
	const [id] = args
	if (args.length !== 1 || !id) throw new RangeError("Supply a vehicle profile ID.")
	return vehicles.getProfile(id)
}

module.exports = getProfile
if (require.main === module) run(getProfile)
