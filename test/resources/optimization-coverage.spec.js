"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)

const helper = require("../helper")
const { Route4Me } = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response

	beforeEach(() => {
		req = null
		response = { optimization_problem_id: "optimization-123", routes: [{ route_id: "route-123" }] }
		const methods = ["get", "post", "put"]
		methods.forEach((method) => {
			saMock[method]("*", (r) => {
				req = r
				req.method = method.toUpperCase()
				return { body: response }
			})
		})
	})

	afterEach(() => {
		saMock.clearRoutes()
	})

	const cases = [{
		name: "wait for a completed optimization and return its routes",
		method: "get",
		args: ["optimization-123", Object.freeze({ wait_for_final_state: 1 })],
		verb: "GET",
		path: "/api.v4/optimization_problem.php",
		query: { optimization_problem_id: "optimization-123", wait_for_final_state: "1" },
		body: null,
		context: "Optimizations.Optimization",
	}, {
		name: "retrieve a hybrid optimization with a zero timezone offset",
		method: "getHybrid",
		args: [Object.freeze({ target_date_string: "2026-12-03", timezone_offset_minutes: 0 })],
		verb: "GET",
		path: "/api.v4/hybrid_date_optimization.php",
		query: { target_date_string: "2026-12-03", timezone_offset_minutes: "0" },
		body: null,
		context: "Optimizations.Optimization",
	}, {
		name: "send an optimization body to the time prediction endpoint",
		method: "predictTime",
		args: [Object.freeze({ parameters: { algorithm_type: 1 }, addresses: [{ lat: 38, lng: -85 }] })],
		verb: "POST",
		path: "/api.v4/predict-optimization-time.php",
		query: null,
		body: { parameters: { algorithm_type: 1 }, addresses: [{ lat: 38, lng: -85 }] },
		context: null,
		response: { "time-prediction": [] },
	}, {
		name: "update one destination using query IDs and a separate field payload",
		method: "updateDestination",
		args: ["optimization-123", 456, Object.freeze({ first_name: "Updated", time: 0 })],
		verb: "PUT",
		path: "/api.v4/optimization_problem.php",
		query: { optimization_problem_id: "optimization-123" },
		body: { addresses: [{ route_destination_id: 456, first_name: "Updated", time: 0 }] },
		context: "Optimizations.Response",
	}, {
		name: "link an existing order through the address operation",
		method: "linkAddress",
		args: ["optimization-123", [{ order_id: 789, lat: 38, lng: -85 }], true],
		verb: "PUT",
		path: "/api.v4/optimization_problem.php",
		query: { optimization_problem_id: "optimization-123", reoptimize: "1" },
		body: { addresses: [{ order_id: 789, lat: 38, lng: -85 }] },
		context: "Addresses.Addresses",
	}]

	cases.forEach((tc) => {
		[false, true].forEach((promise) => {
			it(`can ${tc.name} in ${promise ? "promise" : "callback"} mode`, (done) => {
				if (tc.response) response = tc.response
				const originalArgs = JSON.stringify(tc.args)
				let context
				const client = new Route4Me(testApiKey, {
					promise,
					validate(data, validationContext) {
						context = validationContext
						return data
					},
				})
				const assertResult = (result) => {
					expect(result).to.deep.equal(response)
					expect(context).to.equal(tc.context)
					helper.expectRequest(req, tc.verb, client.baseUrl() + tc.path, tc.query, tc.body)
					expect(JSON.stringify(tc.args)).to.equal(originalArgs)
				}
				if (promise) {
					client.Optimizations[tc.method](...tc.args).then((result) => {
						assertResult(result)
						done()
					}).catch(done)
				} else {
					client.Optimizations[tc.method](...tc.args, (error, result) => {
						expect(error).to.be.null
						assertResult(result)
						done()
					})
				}
			})
		})
	})

	it("keeps the get(id, callback) overload", (done) => {
		const client = new Route4Me(testApiKey)
		client.Optimizations.get("optimization-123", (error, result) => {
			expect(error).to.be.null
			expect(result).to.deep.equal(response)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/optimization_problem.php",
				{ optimization_problem_id: "optimization-123" }, null)
			done()
		})
	})

	it("keeps get(id) without options in promise mode", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return client.Optimizations.get("optimization-123").then((result) => {
			expect(result).to.deep.equal(response)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/optimization_problem.php",
				{ optimization_problem_id: "optimization-123" }, null)
		})
	})

	it("keeps the explicit optimization ID when query options contain another ID", (done) => {
		const options = Object.freeze({ optimization_problem_id: "other", wait_for_final_state: 0 })
		const client = new Route4Me(testApiKey)
		client.Optimizations.get("optimization-123", options, (error) => {
			expect(error).to.be.null
			expect(req.query.optimization_problem_id).to.equal("optimization-123")
			expect(req.query.wait_for_final_state).to.equal("0")
			expect(options.optimization_problem_id).to.equal("other")
			done()
		})
	})

	it("reports destination response validation errors through the callback", (done) => {
		const validationError = new Error("Invalid destination response")
		const client = new Route4Me(testApiKey, { validate: () => validationError })
		client.Optimizations.updateDestination("optimization-123", 456, { alias: "New" }, (error, result) => {
			expect(error).to.equal(validationError)
			expect(result).to.be.undefined
			done()
		})
	})

	it("rejects missing IDs before an update can create a stop", () => {
		const client = new Route4Me(testApiKey, { promise: true })
		return Promise.all([["", 456], ["optimization-123", undefined], ["optimization-123", 0]].map(([id, addressId]) =>
			client.Optimizations.updateDestination(id, addressId, {}).then(() => {
				throw new Error("Expected missing ID rejection")
			}, (error) => expect(error.message).to.contain("route_destination_id"))))
	})

	it("rejects prediction response validation errors in promise mode", () => {
		const validationError = new Error("Invalid prediction response")
		const client = new Route4Me(testApiKey, { promise: true, validate: () => validationError })
		return client.Optimizations.predictTime({ parameters: {}, addresses: [] }).then(() => {
			throw new Error("Expected prediction validation to reject")
		}, (error) => {
			expect(error).to.equal(validationError)
		})
	})
})
