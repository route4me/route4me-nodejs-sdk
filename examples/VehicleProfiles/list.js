"use strict"

const run = require("../run-vehicle-profile")

async function listProfiles(vehicles, args) {
	const [page = "1"] = args
	if (args.length > 1 || !/^[1-9]\d*$/.test(page) || !Number.isSafeInteger(Number(page))) {
		throw new RangeError("Supply an optional positive page number.")
	}
	return vehicles.getProfiles({ with_pagination: true, page: Number(page), per_page: 20 })
}

module.exports = listProfiles
if (require.main === module) run(listProfiles)
