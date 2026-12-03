"use strict"

const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const users = input.usersInput(environment)
	const conflicts = environment.ROUTE4ME_CONFLICTS || "fail"
	if (!["fail", "skip", "overwrite"].includes(conflicts)) {
		throw new Error("ROUTE4ME_CONFLICTS must be fail, skip or overwrite")
	}
	return input.createClient(apiKey).TeamManagement.bulkInsert(users, { conflicts })
}

if (require.main === module) input.cli(main)
module.exports = main
