"use strict"

// Legacy V4 listing. Prefer list-team-users.js for new integrations.
const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	return input.createClient(apiKey).Members.list()
}

if (require.main === module) input.cli(main)
module.exports = main
