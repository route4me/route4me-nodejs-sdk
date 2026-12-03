"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)

const helper = require("../helper")
const route4me = require("../../dist")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	afterEach(() => {
		saMock.clearRoutes()
	})

	describe("address pagination", () => {
		const response = { data: [{ address_id: 123 }], total: 1 }

		function validatePagination(data, context) {
			if ("AddressBookV5.ResponsePagination" !== context) {
				return new Error(`Unexpected pagination response context: ${context}`)
			}
			return data
		}

		beforeEach(() => {
			saMock.get("*", () => ({ body: response }))
			saMock.post("*", () => ({ body: response }))
		})

		it("uses the same response validator for query and body pagination", (done) => {
			const client = new route4me.Route4Me(testApiKey, { validate: validatePagination })
			client.AddressBookV5.getAddressesPaginated({ page: 1 }, (getError, getResult) => {
				expect(getError).to.be.null
				expect(getResult).to.deep.equal(response)
				client.AddressBookV5.getAddressesPaginatedByBodyPayload({ page: 1 }, (error, result) => {
					expect(error).to.be.null
					expect(result).to.deep.equal(getResult)
					done()
				})
			})
		})

		it("validates body pagination when options are omitted", (done) => {
			const client = new route4me.Route4Me(testApiKey, { validate: validatePagination })
			client.AddressBookV5.getAddressesPaginatedByBodyPayload((error, result) => {
				expect(error).to.be.null
				expect(result).to.deep.equal(response)
				done()
			})
		})

		it("validates body pagination in promise mode", () => {
			const client = new route4me.Route4Me(testApiKey, {
				promise: true,
				validate: validatePagination,
			})
			return client.AddressBookV5.getAddressesPaginatedByBodyPayload({ page: 1 }).then((result) => {
				expect(result).to.deep.equal(response)
			})
		})

		it("continues to report errors returned by the response validator", (done) => {
			const validationError = new Error("Invalid pagination response")
			const client = new route4me.Route4Me(testApiKey, {
				validate(data, context) {
					expect(context).to.equal("AddressBookV5.ResponsePagination")
					return validationError
				},
			})
			client.AddressBookV5.getAddressesPaginatedByBodyPayload({}, (error, result) => {
				expect(error).to.equal(validationError)
				expect(result).to.be.undefined
				done()
			})
		})
	})

	describe("territories", () => {
		const territory = { territory_id: "123", territory_name: "Delivery area" }

		function validateTerritories(data, context) {
			const expectedContext = Array.isArray(data) ? "Territories.Territories" : "Territories.Territory"
			if (expectedContext !== context) {
				return new Error(`Unexpected territory response context: ${context}`)
			}
			return data
		}

		it("validates the callback-only get overload as a list", (done) => {
			saMock.get("*", () => ({ body: [territory] }))
			const client = new route4me.Route4Me(testApiKey, { validate: validateTerritories })
			client.Territories.list((listError, listResult) => {
				expect(listError).to.be.null
				expect(listResult).to.deep.equal([territory])
				client.Territories.get((error, result) => {
					expect(error).to.be.null
					expect(result).to.deep.equal(listResult)
					done()
				})
			})
		})

		it("keeps the single-territory response context when an ID is supplied", (done) => {
			saMock.get("*", () => ({ body: territory }))
			const client = new route4me.Route4Me(testApiKey, { validate: validateTerritories })
			client.Territories.get(territory.territory_id, (error, result) => {
				expect(error).to.be.null
				expect(result).to.deep.equal(territory)
				done()
			})
		})
	})
})
