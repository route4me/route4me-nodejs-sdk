"use strict"

// Legacy V4 example. Prefer create-team-user.js for new integrations.
const input = require("./_support")

async function main(environment = process.env) {
	const apiKey = input.required(environment, "ROUTE4ME_API_KEY")
	const user = input.userInput(environment)
	input.textFields(user, ["firstName", "lastName", "email", "type"])
	if (!("string" === typeof user.dateOfBirth && user.dateOfBirth.trim()) && !Number.isFinite(user.dateOfBirth)) {
		throw new Error("Supply dateOfBirth in the legacy user object")
	}
	user.password = input.required(environment, "ROUTE4ME_NEW_USER_PASSWORD")
	return input.createClient(apiKey).Members.create(user)
}

if (require.main === module) input.cli(main)
module.exports = main
