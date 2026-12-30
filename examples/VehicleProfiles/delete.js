"use strict"

const run = require("../run-vehicle-profile")

async function deleteProfile(vehicles, args) {
	const [id] = args
	if (args.length !== 1 || !id) throw new RangeError("Supply the vehicle profile ID to delete.")
	return vehicles.deleteProfile(id)
}

module.exports = deleteProfile
if (require.main === module) run(deleteProfile)
