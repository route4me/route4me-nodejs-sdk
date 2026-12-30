"use strict"

const run = require("../run-vehicle-profile")

async function createProfile(vehicles, args) {
	const [name, weight] = args
	if (args.length !== 2 || !name || !weight || !Number.isFinite(Number(weight)) || Number(weight) <= 0) {
		throw new RangeError("Supply a profile name and a positive maximum weight in kilograms.")
	}
	return vehicles.createCapacityProfiles({ name, max_weight: Number(weight), max_weight_unit: "kg" })
}

module.exports = createProfile
if (require.main === module) run(createProfile)
