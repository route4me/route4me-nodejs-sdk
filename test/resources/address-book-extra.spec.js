"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")

describe("address-book complete filters and geocoded saving", () => {
	const client = new route4me.Route4Me("dummy-api-key")
	let req
	let response

	beforeEach(() => {
		req = null
		response = { success: true }
		for (const method of ["get", "post"]) {
			saMock[method]("*", r => {
				req = r
				req.method = method.toUpperCase()
				return { body: response, request: { url: r.url }, statusCode: 200 }
			})
		}
	})

	afterEach(() => saMock.clearRoutes())

	it("forwards display and ignores unsupported dates while preserving caller options", done => {
		const options = Object.freeze({ start: 0, end: 10, display: "all", offset: 0, limit: 5 })
		client.AddressBook.search("customer", options, (err) => {
			expect(err).to.equal(null)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/address_book.php",
				{ query: "customer", display: "all", offset: "0", limit: "5" }, null)
			expect(options).not.to.have.property("api_key")
			done()
		})
	})

	it("keeps the existing routed option precedence through list", done => {
		client.AddressBook.list([12], { routed: false, display: "all", start: 0, end: 0 }, err => {
			expect(err).to.equal(null)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/address_book.php",
				{ address_id: "12", display: "unrouted" }, null)
			done()
		})
	})

	it("omits display for explicit IDs", done => {
		client.AddressBook.list([12], { display: "all" }, err => {
			expect(err).to.equal(null)
			helper.expectRequest(req, "GET", client.baseUrl() + "/api.v4/address_book.php", { address_id: "12" }, null)
			done()
		})
	})

	it("saves a temporary optimization ID as a JSON string", done => {
		client.AddressBook.saveGeocoded("temporary-id-with-letters", (err, result) => {
			expect(err).to.equal(null)
			expect(result).to.equal(true)
			helper.expectRequest(req, "POST", client.baseUrl() + "/api/address_book/save_geocoded.php", null,
				{ optimization_problem_id: "temporary-id-with-letters" })
			done()
		})
	})

	it("supports saving with promises", () => {
		const promiseClient = new route4me.Route4Me("dummy-api-key", { promise: true })
		return promiseClient.AddressBook.saveGeocoded("temporary-id").then(result => {
			expect(result).to.equal(true)
		})
	})

	it("reports failed saving through the normal error path", done => {
		response = { success: false }
		client.AddressBook.saveGeocoded("temporary-id", (err, result) => {
			expect(err).to.be.instanceOf(route4me.Route4MeApiError)
			expect(result).to.equal(undefined)
			done()
		})
	})

	it("rejects a missing optimization ID before sending a request", done => {
		client.AddressBook.saveGeocoded(undefined, err => {
			expect(err).to.be.instanceOf(route4me.Route4MeValidationError)
			expect(req).to.equal(null)
			done()
		})
	})
})
