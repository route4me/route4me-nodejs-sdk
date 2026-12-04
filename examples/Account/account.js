"use strict"

const Route4Me = require("../../src").Route4Me

// Set ROUTE4ME_API_KEY, then explicitly run one operation:
// node examples/Account/account.js capabilities
// node examples/Account/account.js users
// node examples/Account/account.js profile
// node examples/Account/account.js owner-unit
// For license and webinar, set ROUTE4ME_REQUEST_JSON to the documented payload.
// Payloads can contain session or purchase credentials; keep them out of arguments and logs.
async function getOwnerPreferredUnit(client) {
	const profile = await client.Account.getProfile()
	const ownerId = profile && profile.root_member_id
	if (!(Number.isSafeInteger(ownerId) && ownerId > 0)
		&& !(typeof ownerId === "string" && /^[1-9]\d*$/.test(ownerId))) {
		throw new Error("The profile has no valid root member ID")
	}
	const owner = await client.Members.get(ownerId)
	if (!owner || typeof owner.preferred_units !== "string" || !owner.preferred_units.trim()) {
		throw new Error("The account owner has no preferred unit")
	}
	return owner.preferred_units
}

async function main() {
	const operation = process.argv[2]
	if (!["capabilities", "users", "profile", "owner-unit", "license", "webinar"].includes(operation)) {
		throw new Error("Choose capabilities, users, profile, owner-unit, license or webinar")
	}
	const apiKey = process.env.ROUTE4ME_API_KEY
	if (!apiKey) {
		throw new Error("Set ROUTE4ME_API_KEY before running this example")
	}
	const client = new Route4Me(apiKey, { promise: true })
	const resource = client.Account
	if ("owner-unit" === operation) {
		console.log(await getOwnerPreferredUnit(client))
	} else if ("profile" === operation) {
		const profile = await resource.getProfile()
		console.log(JSON.stringify({ member_id: profile.member_id,
			root_member_id: profile.root_member_id, preferred_units: profile.preferred_units }, null, 2))
	} else if ("capabilities" === operation) {
		const capabilities = await resource.getCapabilities()
		console.log(JSON.stringify({ features: capabilities.features,
			LicensedModules: capabilities.LicensedModules, commercial: capabilities.commercial }, null, 2))
	} else if ("users" === operation) {
		const users = await resource.getUsers({ limit: 10, offset: 0 })
		console.log(JSON.stringify({ user_count: Array.isArray(users) ? users.length : null }))
	} else {
		if (!process.env.ROUTE4ME_REQUEST_JSON) {
			throw new Error("Set ROUTE4ME_REQUEST_JSON to the documented operation payload")
		}
		const payload = JSON.parse(process.env.ROUTE4ME_REQUEST_JSON)
		if (!payload || "object" !== typeof payload || Array.isArray(payload)) {
			throw new Error("ROUTE4ME_REQUEST_JSON must contain a JSON object")
		}
		const response = "license" === operation
			? await resource.purchaseUserLicense(payload)
			: await resource.registerForWebinar(payload)
		console.log(JSON.stringify({ operation, status: response && response.status }))
	}
}

if (require.main === module) {
	main().catch(() => {
		// Provider errors can echo submitted credentials, so do not print their raw text.
		console.error("Account operation failed. Check the selected operation and its required settings.")
		process.exitCode = 1
	})
}

module.exports = { getOwnerPreferredUnit }
