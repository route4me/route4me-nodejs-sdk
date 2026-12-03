"use strict"

// Deletes only the supplied member. Legacy V4; prefer delete-team-user.js.
const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const id = input.memberId(environment)
	return input.createClient(apiKey).Members.remove(id)
}

if (require.main === module) input.cli(main)
module.exports = main
