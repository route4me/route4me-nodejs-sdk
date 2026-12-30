"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	const depot = Object.freeze({ address: "Example depot", lat: 33.9, lng: -83.3,
		is_depot: true, alias: "Depot A" })
	const newDepots = Object.freeze([depot])

	beforeEach(() => {
		req = null
		response = { status: true }
		saMock.post("*", (r) => {
			req = r
			req.method = "POST"
			return { body: response }
		})
	})

	afterEach(() => saMock.clearRoutes())

	const modes = [false, true]
	modes.forEach((reoptimize) => {
		it(`sends reoptimize ${reoptimize} in the JSON body without changing input`, (done) => {
			const data = Object.freeze({ optimization_problem_id: "example-optimization",
				new_depots: newDepots, target_date_string: "2027-01-15", timezone_offset_minutes: -300, reoptimize })
			const client = new route4me.Route4Me(testApiKey)
			client.Optimizations.addDepotsToHybrid(data, (err, result) => {
				expect(err).not.exist
				expect(result).to.deep.equal({ status: true })
				helper.expectRequest(req, "POST",
					"https://api.route4me.com/api/change_hybrid_optimization_depot.php", {}, data)
				expect(data.new_depots).to.equal(newDepots)
				expect(data.reoptimize).to.equal(reoptimize)
				done()
			})
		})
	})

	it("supports promise mode and the configured V4 host", async () => {
		const client = new route4me.Route4Me(testApiKey, {
			promise: true, baseUrl: "https://depot.example.invalid",
		})
		const data = { optimization_problem_id: "example-optimization", new_depots: newDepots }
		response = { status: true, affected: 1 }
		const result = await client.Optimizations.addDepotsToHybrid(data)
		expect(result).to.deep.equal(response)
		helper.expectRequest(req, "POST",
			"https://depot.example.invalid/api/change_hybrid_optimization_depot.php", {}, data)
	})

	it("rejects a 400 response for an invalid optimization", async () => {
		const client = new route4me.Route4Me(testApiKey, { promise: true })
		saMock.clearRoutes()
		saMock.post("*", () => ({ status: 400, body: { errors: ["Unknown optimization"] } }))
		await client.Optimizations.addDepotsToHybrid({
			optimization_problem_id: "missing-optimization", new_depots: newDepots,
		}).then(() => {
			throw new Error("Expected a failed request")
		}, err => expect(err).to.be.instanceOf(route4me.Route4MeApiError))
	})
})
