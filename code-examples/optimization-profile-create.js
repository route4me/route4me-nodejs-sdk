"use strict"

/**
 * Create one profile using an explicitly supplied client and profile settings.
 * Importing this example does not create a client or send a request.
 *
 * const client = require("../dist")(process.env.ROUTE4ME_API_KEY, { promise: true })
 * const profile = { profile_name: "Morning deliveries", is_default: false }
 * const result = await createOptimizationProfile(client, profile)
 *
 * The caller owns the profile settings and receives the full API response.
 */
module.exports = function createOptimizationProfile(client, profile) {
	return client.OptimizationProfiles.create(profile)
}
