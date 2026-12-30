"use strict"

// Updates only the supplied member ID with the fields in ROUTE4ME_USER_JSON.
const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const id = input.memberId(environment)
	const changes = input.userInput(environment)
	return input.createClient(apiKey).TeamManagement.update(id, changes)
}

if (require.main === module) input.cli(main)
module.exports = main
