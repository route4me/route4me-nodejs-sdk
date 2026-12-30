"use strict"

const https = require("https")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const sinon = require("sinon")
const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4Me, Route4MeApiError } = require("../src")
const Tracking = require("../src/resources/tracking")

const environment = { ROUTE4ME_API_KEY: "11111111111111111111111111111111", ROUTE4ME_ROUTE_ID: "814FB49CEA8188D134E9D4D4B8B0DAF7" }
const response = { data: [{ lat: 40.7, lng: -73.9 }] }

describe("standalone tracking history examples", () => {
	let outgoing
	let status
	let transport

	beforeEach(() => {
		saMock.clearRoutes()
		outgoing = []
		status = 200
		transport = sinon.stub(https, "request").callsFake((options) => {
			const req = new EventEmitter()
			req.options = options
			req.headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { req.headers[name.toLowerCase()] = value }
			req.getHeader = (name) => req.headers[name.toLowerCase()]
			req.abort = () => req
			req.end = () => {
				process.nextTick(() => {
					const res = new PassThrough()
					res.statusCode = status
					res.statusMessage = status === 200 ? "OK" : "Error"
					res.headers = { "content-type": "application/json" }
					res.req = req
					req.emit("response", res)
					res.end(JSON.stringify(response))
				})
			}
			outgoing.push(req)
			return req
		})
	})

	afterEach(() => {
		transport.restore()
		saMock.clearRoutes()
	})

	function historyURL() {
		expect(outgoing).to.have.length(1)
		expect(outgoing[0].options.host).to.equal("api.route4me.com")
		expect(outgoing[0].options.method).to.equal("GET")
		const url = new URL(outgoing[0].options.path, "https://api.route4me.com")
		expect(url.pathname).to.equal("/api/track/get_device_location.php")
		expect(url.searchParams.get("route_id")).to.equal("814FB49CEA8188D134E9D4D4B8B0DAF7")
		expect(url.searchParams.get("api_key")).to.equal(environment.ROUTE4ME_API_KEY)
		expect(url.searchParams.get("format")).to.equal("json")
		return url
	}

	it("imports each example without constructing a request", () => {
		expect(typeof require("../examples/Tracking/get-history-by-period")).to.equal("function")
		expect(typeof require("../examples/Tracking/get-history-between-dates")).to.equal("function")
		expect(typeof require("../examples/Tracking/get-vehicle-locations")).to.equal("function")
		expect(outgoing).to.have.length(0)
	})

	;["today", "yesterday", "thismonth", "7days", "14days", "30days", "60days", "90days", "all_time"].forEach((period) => {
		it(`constructs the canonical history request for ${period}`, () => {
			const main = require("../examples/Tracking/get-history-by-period")
			return main(Object.assign({}, environment, { ROUTE4ME_TIME_PERIOD: period })).then((result) => {
				const url = historyURL()
				expect(url.searchParams.get("time_period")).to.equal(period)
				expect(url.searchParams.has("start_date")).to.equal(false)
				expect(url.searchParams.has("end_date")).to.equal(false)
				expect(result).to.deep.equal(response)
			})
		})
	})

	it("converts both date-only inputs to UTC Unix bounds", () => {
		const main = require("../examples/Tracking/get-history-between-dates")
		return main(Object.assign({}, environment, { ROUTE4ME_START_DATE: "2026-12-01", ROUTE4ME_END_DATE: "2026-12-02" })).then((result) => {
			const url = historyURL()
			expect(url.searchParams.get("time_period")).to.equal("custom")
			expect(url.searchParams.get("start_date")).to.equal("1796083200")
			expect(url.searchParams.get("end_date")).to.equal("1796169600")
			expect(result).to.deep.equal(response)
		})
	})

	it("respects explicit UTC offsets and the SDK's whole-second conversion", () => {
		const main = require("../examples/Tracking/get-history-between-dates")
		return main(Object.assign({}, environment, {
			ROUTE4ME_START_DATE: "2026-12-01T01:30:00.250+01:30", ROUTE4ME_END_DATE: "2026-12-02T00:00:00Z",
		})).then(() => {
			const url = historyURL()
			expect(url.searchParams.get("start_date")).to.equal("1796083200")
			expect(url.searchParams.get("end_date")).to.equal("1796169600")
		})
	})

	it("accepts valid leap-day date-only bounds", () => {
		const main = require("../examples/Tracking/get-history-between-dates")
		return main(Object.assign({}, environment, {
			ROUTE4ME_START_DATE: "2024-02-29", ROUTE4ME_END_DATE: "2024-03-01",
		})).then((result) => {
			const url = historyURL()
			expect(url.searchParams.get("time_period")).to.equal("custom")
			expect(url.searchParams.get("start_date")).to.equal(String(Date.UTC(2024, 1, 29) / 1000))
			expect(url.searchParams.get("end_date")).to.equal(String(Date.UTC(2024, 2, 1) / 1000))
			expect(result).to.deep.equal(response)
		})
	})

	it("accepts leap-day timestamps whose offsets cross UTC midnight in either direction", () => {
		const main = require("../examples/Tracking/get-history-between-dates")
		return main(Object.assign({}, environment, {
			ROUTE4ME_START_DATE: "2024-02-29T00:30:00.250+02:00",
			ROUTE4ME_END_DATE: "2024-02-29T23:30:00-02:00",
		})).then((result) => {
			const url = historyURL()
			expect(url.searchParams.get("time_period")).to.equal("custom")
			expect(url.searchParams.get("start_date")).to.equal(String(Date.UTC(2024, 1, 28, 22, 30) / 1000))
			expect(url.searchParams.get("end_date")).to.equal(String(Date.UTC(2024, 2, 1, 1, 30) / 1000))
			expect(result).to.deep.equal(response)
		})
	})

	it("rejects impossible timestamp dates before calling the tracking resource", async () => {
		const main = require("../examples/Tracking/get-history-between-dates")
		const history = sinon.spy(Tracking.prototype, "getRouteTrackingHistory")
		try {
			for (const name of ["ROUTE4ME_START_DATE", "ROUTE4ME_END_DATE"]) {
				for (const value of ["2025-02-30T00:00:00Z", "2025-02-29T23:30:00-02:00", "2026-04-31T12:00:00+05:30"]) {
					const settings = Object.assign({}, environment, {
						ROUTE4ME_START_DATE: "2024-01-01", ROUTE4ME_END_DATE: "2027-12-31", [name]: value,
					})
					await main(settings).then(() => {
						throw new Error("Expected an invalid calendar date")
					}, error => expect(error.message).to.equal(`${name} must contain a valid date`))
				}
			}
			expect(history.callCount).to.equal(0)
			expect(outgoing).to.have.length(0)
		} finally {
			history.restore()
		}
	})

	it("preserves an existing custom tracking prefix", () => {
		return new Route4Me(environment.ROUTE4ME_API_KEY, { promise: true, baseUrl: "https://example.invalid/api/track" }).Tracking.getRouteTrackingHistory("814FB49CEA8188D134E9D4D4B8B0DAF7", "today").then(() => {
			expect(new URL(outgoing[0].options.path, "https://api.route4me.com").pathname).to.equal("/api/track/get_device_location.php")
		})
	})

	;["vehicle-123", "vehicle-123, vehicle-456"].forEach((ids) => {
		it(`uses the V5 vehicle endpoint for ${ids}`, () => {
			const main = require("../examples/Tracking/get-vehicle-locations")
			return main(Object.assign({}, environment, { ROUTE4ME_VEHICLE_IDS: ids })).then((result) => {
				expect(outgoing).to.have.length(1)
				expect(outgoing[0].options.host).to.equal("wh.route4me.com")
				expect(outgoing[0].options.method).to.equal("GET")
				const url = new URL(outgoing[0].options.path, "https://wh.route4me.com")
				expect(url.pathname).to.equal("/modules/api/v5.0/vehicles/location")
				ids.split(",").forEach((id, index) => expect(url.searchParams.get(`ids[${index}]`)).to.equal(id.trim()))
				expect(result).to.deep.equal(response)
			})
		})
	})

	it("requires credentials and operation-specific IDs before a request", () => {
		const period = require("../examples/Tracking/get-history-by-period")
		const vehicles = require("../examples/Tracking/get-vehicle-locations")
		return Promise.all([
			period({ ROUTE4ME_ROUTE_ID: "814FB49CEA8188D134E9D4D4B8B0DAF7" }), period({ ROUTE4ME_API_KEY: environment.ROUTE4ME_API_KEY }),
			vehicles(environment), vehicles(Object.assign({}, environment, { ROUTE4ME_VEHICLE_IDS: "one,,two" })),
		].map(promise => promise.then(() => { throw new Error("Expected missing or invalid setting") }, error => expect(error).to.be.instanceOf(Error))))
			.then(() => expect(outgoing).to.have.length(0))
	})

	it("rejects one-ended, ambiguous, invalid and reversed date ranges", () => {
		const main = require("../examples/Tracking/get-history-between-dates")
		const settings = [
			{ ROUTE4ME_START_DATE: "2026-12-01" },
			{ ROUTE4ME_START_DATE: "2026-12-01T12:00:00", ROUTE4ME_END_DATE: "2026-12-02" },
			{ ROUTE4ME_START_DATE: "2026-02-30", ROUTE4ME_END_DATE: "2026-12-02" },
			{ ROUTE4ME_START_DATE: "2026-12-03", ROUTE4ME_END_DATE: "2026-12-02" },
		]
		return Promise.all(settings.map(setting => main(Object.assign({}, environment, setting)).then(() => {
			throw new Error("Expected invalid range")
		}, error => expect(error).to.be.instanceOf(Error)))).then(() => expect(outgoing).to.have.length(0))
	})

	it("does not treat custom or unknown values as named periods", () => {
		const main = require("../examples/Tracking/get-history-by-period")
		return Promise.all(["custom", "unknown"].map(period => main(Object.assign({}, environment, { ROUTE4ME_TIME_PERIOD: period })).then(() => {
			throw new Error("Expected invalid named period")
		}, error => expect(error).to.be.instanceOf(Error)))).then(() => expect(outgoing).to.have.length(0))
	})

	it("propagates HTTP failures through the exported promise", () => {
		status = 403
		return require("../examples/Tracking/get-history-by-period")(environment).then(() => {
			throw new Error("Expected HTTP failure")
		}, error => expect(error).to.be.instanceOf(Route4MeApiError))
	})
})
