"use strict"

const run = require("../run-vehicle-profile")

async function createProfile(vehicles, args) {
	const [ownerId, name] = args
	if (args.length !== 2 || !/^[1-9]\d*$/.test(ownerId) || !Number.isSafeInteger(Number(ownerId)) || !name) {
		throw new RangeError("Supply a positive root member ID and a name for the new profile.")
	}
	// Replace the example measurements with those of your vehicle before use.
	return vehicles.createProfile({
		root_member_id: Number(ownerId), name, is_predefined: false,
		height: 2.4, height_unit: "m", width: 2, width_unit: "m", length: 5, length_unit: "m",
		weight: 3000, weight_unit: "kg", max_weight_per_axle: 1800, max_weight_per_axle_unit: "kg",
	})
}

module.exports = createProfile
if (require.main === module) run(createProfile)
