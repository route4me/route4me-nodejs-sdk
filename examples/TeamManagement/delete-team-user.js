"use strict"

// Deletes only the supplied team member ID; never chooses a user from a list.
const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const id = input.memberId(environment)
	return input.createClient(apiKey).TeamManagement.delete(id)
}

if (require.main === module) input.cli(main)
module.exports = main
