"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const sinon = require("sinon")
const helper = require("../helper")

const directory = "../../examples/AddressBookV5/"
const filenames = ["get-address-job-status", "get-addresses-by-payload", "get-paginated-addresses", "get-paginated-addresses-by-payload"]
const environment = {
	ROUTE4ME_API_KEY: "11111111111111111111111111111111",
	ROUTE4ME_ADDRESS_JOB_ID: "job-123",
	ROUTE4ME_ADDRESS_QUERY: "Delivery depot",
	ROUTE4ME_OFFSET: "0",
	ROUTE4ME_LIMIT: "5",
	ROUTE4ME_PAGE: "2",
	ROUTE4ME_PER_PAGE: "5",
}
const base = "https://wh.route4me.com/modules/api/v5.0/address-book/addresses"
const response = { results: [{ address_id: 123 }], total: 1 }

describe("standalone Address Book V5 examples", () => {
	let requests
	let responseBody

	beforeEach(() => {
		requests = []
		responseBody = response
		saMock.get("*", (req) => { req.method = "GET"; requests.push(req); return { body: responseBody, statusCode: 200 } })
		saMock.post("*", (req) => { req.method = "POST"; requests.push(req); return { body: responseBody, statusCode: 200 } })
	})

	afterEach(() => {
		saMock.clearRoutes()
	})

	it("imports all four examples without sending a request", () => {
		filenames.forEach((filename) => expect(typeof require(directory + filename)).to.equal("function"))
		expect(requests).to.have.length(0)
	})

	it("checks an existing address job once and returns the decoded status", () => {
		responseBody = { status: "processing", code: 200 }
		return require(directory + filenames[0])(environment).then((result) => {
			expect(requests).to.have.length(1)
			expect(requests[0].url).to.equal("https://wh.route4me.com/modules/api/v5.0/address-book/job-tracker/status/job-123")
			expect(requests[0].method).to.equal("GET")
			expect(requests[0].query).to.deep.equal({})
			expect(result).to.deep.equal(responseBody)
		})
	})

	it("sends all-address filters, field selection and zero offset in the POST body", () => {
		return require(directory + filenames[1])(environment).then((result) => {
			helper.expectRequest(requests[0], "POST", base + "/index/all", null, {
				fields: ["address_id", "address_alias", "address_1"], filter: { query: "Delivery depot" }, offset: 0, limit: 5,
			})
			expect(result).to.deep.equal(response)
		})
	})

	it("sends pagination and the search phrase in the GET query", () => {
		return require(directory + filenames[2])(environment).then((result) => {
			helper.expectRequest(requests[0], "GET", base + "/index/pagination", { query: "Delivery depot", page: "2", per_page: "5" }, null)
			expect(result).to.deep.equal(response)
		})
	})

	it("sends pagination, field selection and nested filters in the POST body", () => {
		return require(directory + filenames[3])(environment).then((result) => {
			helper.expectRequest(requests[0], "POST", base + "/index/pagination", null, {
				fields: ["address_id", "address_alias", "address_1"], filter: { query: "Delivery depot" }, page: 2, per_page: 5,
			})
			expect(result).to.deep.equal(response)
		})
	})

	it("uses one small page by default", () => {
		return require(directory + filenames[2])({ ROUTE4ME_API_KEY: environment.ROUTE4ME_API_KEY }).then(() => {
			expect(requests).to.have.length(1)
			helper.expectRequest(requests[0], "GET", base + "/index/pagination", { query: "", page: "1", per_page: "10" }, null)
		})
	})

	it("rejects missing credentials before any of the four operations", () => {
		const missing = Object.assign({}, environment, { ROUTE4ME_API_KEY: "" })
		return Promise.all(filenames.map((filename) => require(directory + filename)(missing).then(() => {
			throw new Error("Expected missing API key")
		}, (error) => expect(error.message).to.equal("Set ROUTE4ME_API_KEY")))).then(() => {
			expect(requests).to.have.length(0)
		})
	})

	it("requires an existing address job ID", () => {
		return require(directory + filenames[0])({ ROUTE4ME_API_KEY: environment.ROUTE4ME_API_KEY }).then(() => {
			throw new Error("Expected missing job ID")
		}, (error) => {
			expect(error.message).to.contain("ROUTE4ME_ADDRESS_JOB_ID")
			expect(requests).to.have.length(0)
		})
	})

	it("rejects invalid pagination settings without making a request", () => {
		return Promise.all(["0", "-1", "1.5", "unknown"].map((value) => {
			return require(directory + filenames[2])(Object.assign({}, environment, { ROUTE4ME_PAGE: value })).then(() => {
				throw new Error("Expected invalid page")
			}, (error) => expect(error.message).to.contain("ROUTE4ME_PAGE"))
		})).then(() => expect(requests).to.have.length(0))
	})

	it("reports CLI failures without printing request details or credentials", () => {
		const common = require(directory + "common")
		const previousExitCode = process.exitCode
		const output = sinon.stub(console, "error")
		return common.run(() => Promise.reject(new Error(environment.ROUTE4ME_API_KEY))).then(() => {
			expect(process.exitCode).to.equal(1)
			expect(output.calledOnce).to.equal(true)
			expect(output.firstCall.args[0]).not.to.contain(environment.ROUTE4ME_API_KEY)
		}).finally(() => {
			output.restore()
			process.exitCode = previousExitCode
		})
	})
})
