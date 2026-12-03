"use strict"

const run = require("../run-vehicle-profile")

async function createProfile(vehicles, args) {
	const [ownerId, name] = args
	if (args.length !== 2 || !/^[1-9]\d*$/.test(ownerId) || !Number.isSafeInteger(Number(ownerId)) || !name) {
		throw new RangeError("Supply a positive root member ID and a name for the new profile.")
	}
	return vehicles.createProfile({ root_member_id: Number(ownerId), name, is_predefined: false })
}

module.exports = createProfile
if (require.main === module) run(createProfile)
