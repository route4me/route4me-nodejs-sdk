"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me } = require("../../dist")
const listWorkflows = require("../../examples/PodWorkflow/list-workflows")
const apiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	let req
	let response
	let status
	beforeEach(() => {
		req = null
		status = 200
		response = { data: [{ workflow_guid: "workflow-123", title: "Example" }], next_page_cursor: "next-page" }
		saMock.get("*", (r) => {
			req = r
			req.method = "GET"
			return { status, body: response }
		})
	})
	afterEach(() => saMock.clearRoutes())

	it("lists workflows with an omitted options object in callback mode", (done) => {
		const client = new Route4Me(apiKey)
		listWorkflows(client, (error, page) => {
			expect(error).to.be.null
			expect(page).to.deep.equal(response)
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/workflows", {}, null)
			done()
		})
	})

	it("supports promise callers and preserves cursor pagination responses", () => {
		const client = new Route4Me(apiKey, { promise: true })
		return listWorkflows(client, { per_page: 25, cursor: "previous-page" }).then((page) => {
			expect(page).to.deep.equal(response)
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/workflows",
				{ per_page: "25", cursor: "previous-page" }, null)
		})
	})

	it("sends search and indexed sort pairs without mutating frozen caller options", () => {
		const orderBy = Object.freeze([Object.freeze(["title", "asc"]), Object.freeze(["last_updated_timestamp", "desc"])])
		const options = Object.freeze({ search_query: "Delivery & signature", order_by: orderBy })
		const client = new Route4Me(apiKey, { promise: true })
		return listWorkflows(client, options).then(() => {
			// The mock exposes the SDK's pre-serialized query without URL-decoding it.
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/workflows", {
				search_query: "Delivery%20%26%20signature",
				"order_by%5B0%5D%5B0%5D": "title", "order_by%5B0%5D%5B1%5D": "asc",
				"order_by%5B1%5D%5B0%5D": "last_updated_timestamp", "order_by%5B1%5D%5B1%5D": "desc",
			}, null)
			expect(options).not.to.have.property("api_key")
			expect(options.order_by).to.deep.equal([["title", "asc"], ["last_updated_timestamp", "desc"]])
		})
	})

	it("propagates API errors to reusable promise callers", () => {
		status = 403
		response = { message: "Forbidden" }
		const client = new Route4Me(apiKey, { promise: true })
		return listWorkflows(client).then(() => {
			throw new Error("Expected API failure to reject")
		}, (error) => {
			expect(error.name).to.equal("Route4MeApiError")
			helper.expectRequest(req, "GET", client.baseUrl5() + "/api/v5.0/workflows", {}, null)
		})
	})
})
