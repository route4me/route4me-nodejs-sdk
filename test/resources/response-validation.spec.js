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

	describe("batch address updates", () => {
		// Batch create and update share inline_response_200_1 in the public contract:
		// https://github.com/route4me/route4me-json-schemas/blob/e050bf4101aa27336a69f1fcf2c259b69ece9d36/API5/address-book.json
		const response = { results: [{ address_id: 123 }, { address_id: 456 }] }
		const update = { address_ids: [123, 456], address_group: "North" }

		function validateMultipleAddresses(data, context) {
			if ("AddressBookV5.ResponseMultipleAddress" !== context) {
				return new Error(`Unexpected batch address response context: ${context}`)
			}
			return data
		}

		beforeEach(() => {
			saMock.post("*", () => ({ body: response }))
			saMock.put("*", () => ({ body: response }))
		})

		it("uses the existing batch-create response context without unwrapping results", (done) => {
			const client = new route4me.Route4Me(testApiKey, { validate: validateMultipleAddresses })
			client.AddressBookV5.addMultipleAddresses([], (createError, createResult) => {
				expect(createError).to.be.null
				expect(createResult).to.deep.equal(response)
				client.AddressBookV5.updateAddressesByIds(update, (error, result) => {
					expect(error).to.be.null
					expect(result).to.deep.equal(createResult)
					done()
				})
			})
		})

		it("validates batch-update responses in promise mode", () => {
			const client = new route4me.Route4Me(testApiKey, {
				promise: true,
				validate: validateMultipleAddresses,
			})
			return client.AddressBookV5.updateAddressesByIds(update).then((result) => {
				expect(result).to.deep.equal(response)
			})
		})

		it("preserves errors returned by the batch response validator", (done) => {
			const validationError = new Error("Invalid batch address response")
			const client = new route4me.Route4Me(testApiKey, {
				validate(data, context) {
					expect(context).to.equal("AddressBookV5.ResponseMultipleAddress")
					return validationError
				},
			})
			client.AddressBookV5.updateAddressesByIds(update, (error, result) => {
				expect(error).to.equal(validationError)
				expect(result).to.be.undefined
				done()
			})
		})

		it("keeps the single-address response context for an update by ID", (done) => {
			const address = { address_id: 123 }
			saMock.put("*", () => ({ body: address }))
			const client = new route4me.Route4Me(testApiKey, {
				validate(data, context) {
					expect(context).to.equal("AddressBookV5.ResponseAddress")
					return data
				},
			})
			client.AddressBookV5.updateAddressById(address.address_id, { address_group: "North" }, (error, result) => {
				expect(error).to.be.null
				expect(result).to.deep.equal(address)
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
