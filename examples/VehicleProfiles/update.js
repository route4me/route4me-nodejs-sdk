"use strict"

const run = require("../run-vehicle-profile")

async function updateProfile(vehicles, args) {
	const [id, name] = args
	if (args.length !== 2 || !id || !name) throw new RangeError("Supply a profile ID and the new name.")
	// A name-only PATCH can clear hazmat_types. Read and include them before updating a hazmat profile.
	return vehicles.updateProfile(id, { name })
}

module.exports = updateProfile
if (require.main === module) run(updateProfile)
