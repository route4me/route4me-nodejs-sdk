"use strict"

const Route4Me = require("..")

function profileFields(profile) {
	if (profile.vehicle_capacity_profile_id == null) return { id: profile.vehicle_profile_id, name: profile.name }
	return {
		id: profile.vehicle_capacity_profile_id,
		name: profile.name,
		maxWeight: profile.max_weight,
	}
}

async function run(operation) {
	const key = process.env.ROUTE4ME_API_KEY
	if (!key) {
		console.error("Set ROUTE4ME_API_KEY before running this example.")
		process.exitCode = 1
		return
	}
	try {
		const client = Route4Me(key, { promise: true })
		const result = await operation(client.VehiclesV5, process.argv.slice(2))
		const data = result && (result.data || result)
		if (Array.isArray(data)) console.table(data.map(profileFields))
		else if (data && (data.vehicle_profile_id != null || data.vehicle_capacity_profile_id != null)) console.log(profileFields(data))
		else console.log("The vehicle profile request completed.")
	} catch (err) {
		console.error(err instanceof RangeError ? err.message : "The vehicle profile request failed.")
		process.exitCode = 1
	}
}

module.exports = run
