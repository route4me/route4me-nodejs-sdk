"use strict"

const request = require("superagent")
const sinon = require("sinon")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const { Route4Me, Route4MeApiError, Route4MeError } = require("../../dist")

const testApiKey = "11111111111111111111111111111111"
const baseUrl = "https://wh.route4me.com/modules"

describe(helper.toSuiteName(__filename), () => {
	let req
	let status
	let response
	let client

	beforeEach(() => {
		req = null
		status = 200
		response = { data: { id: "customer-123", name: "Example Customer", status: 0, facility_ids: [14, 26] } }
		client = new Route4Me(testApiKey, { promise: true })
		saMock.clearRoutes()
		;["get", "post", "put", "del"].forEach((method) => {
			saMock[method]("*", (r) => { req = r; return { status, body: response } })
		})
	})

	afterEach(() => saMock.clearRoutes())

	function expectCustomerRequest(method, suffix, body, host) {
		expect(req.method).to.equal(method)
		expect(req.url).to.equal((host || baseUrl) + "/api/v5.0/customers" + suffix)
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.headers["content-type"]).to.equal("application/json")
		expect(req.query).to.deep.equal({})
		expect(req.body).to.deep.equal(body === null ? {} : body)
	}

	it("creates a customer without changing nested or falsey caller data", () => {
		const contacts = Object.freeze([Object.freeze({ email: "customer@example.invalid" })])
		const customer = Object.freeze({ name: "Example Customer", external_id: "external-1",
			status: 0, accountable_person_id: 123, contacts, priority_id: null })
		return client.Customers.create(customer).then((result) => {
			expect(result).to.deep.equal(response)
			expectCustomerRequest("POST", "", customer)
			expect(customer.contacts).to.equal(contacts)
			expect(customer).not.to.have.property("api_key")
		})
	})

	it("retrieves the complete customer response by ID", () =>
		client.Customers.get("customer-123").then((result) => {
			expect(result).to.deep.equal(response)
			expectCustomerRequest("GET", "/customer-123", null)
		}))

	it("updates customer fields with PUT at the ID path", () => {
		const changes = Object.freeze({ name: "Updated Customer", status: 0, contacts: Object.freeze([]) })
		return client.Customers.update("customer-123", changes).then((result) => {
			expect(result).to.deep.equal(response)
			expectCustomerRequest("PUT", "/customer-123", changes)
			expect(changes).not.to.have.property("customer_id")
		})
	})

	it("deletes only the specified customer and accepts an empty 204 body", () => {
		status = 204
		response = null
		return client.Customers.remove("customer-123").then((result) => {
			expect(result).to.equal(null)
			expectCustomerRequest("DELETE", "/customer-123", null)
		})
	})

	it("encodes the customer ID as one path segment on a configured V5 host", () => {
		client = new Route4Me(testApiKey, { promise: true, baseUrl5: "https://example.invalid/modules" })
		return client.Customers.get("customer/one?#").then(() => {
			expectCustomerRequest("GET", "/customer%2Fone%3F%23", null, "https://example.invalid/modules")
		})
	})

	it("rejects missing customer IDs before constructing requests", () => {
		;[undefined, null, "", " ", {}, NaN].forEach((id) => {
			expect(() => client.Customers.get(id)).to.throw(Route4MeError)
			expect(() => client.Customers.update(id, {})).to.throw(Route4MeError)
			expect(() => client.Customers.remove(id)).to.throw(Route4MeError)
		})
		expect(req).to.be.null
	})

	;[
		{ method: "create", args: [{ name: "Example Customer", accountable_person_id: 123 }], verb: "POST", suffix: "" },
		{ method: "get", args: ["customer-123"], verb: "GET", suffix: "/customer-123" },
		{ method: "update", args: ["customer-123", { name: "Updated Customer" }], verb: "PUT", suffix: "/customer-123" },
		{ method: "remove", args: ["customer-123"], verb: "DELETE", suffix: "/customer-123" },
	].forEach((operation) => {
		it(`supports ${operation.method} callbacks`, (done) => {
			const callbackClient = new Route4Me(testApiKey)
			callbackClient.Customers[operation.method](...operation.args, (err, result) => {
				expect(err).to.be.null
				expect(result).to.deep.equal(response)
				const body = operation.method === "create" ? operation.args[0]
					: operation.method === "update" ? operation.args[1] : null
				expectCustomerRequest(operation.verb, operation.suffix, body)
				done()
			})
		})

		it(`propagates ${operation.method} HTTP failures`, () => {
			status = 403
			response = { message: "Forbidden" }
			return client.Customers[operation.method](...operation.args).then(() => {
				throw new Error("Expected failed request to reject")
			}, (err) => expect(err).to.be.instanceOf(Route4MeApiError))
		})
	})

	it("keeps the existing query authentication for other resources", () =>
		client.TeamManagement.get(123).then(() => {
			expect(req.query.api_key).to.equal(testApiKey)
			expect(req.headers).not.to.have.property("authorization")
		}))

	it("skips send on customer reads and deletes", async () => {
		const send = sinon.spy(request.Request.prototype, "send")
		try {
			await client.Customers.get("customer-123")
			await client.Customers.remove("customer-123")
			expect(send.called).to.equal(false)
		} finally {
			send.restore()
		}
	})

	it("stops before PUT if the current facility IDs are unavailable", (done) => {
		response = { data: { name: "Example" } }
		const examples = require("../../code-examples/customers")
		examples.updateCustomer(new Route4Me(testApiKey), "customer-123", err => {
			expect(err.message).to.contain("facility_ids")
			expect(req.method).to.equal("GET")
			done()
		})
	})

	it("imports all customer examples without requests and forwards supplied IDs", () => {
		const examples = require("../../code-examples/customers")
		expect(req).to.be.null
		return examples.createCustomer(client, 321).then(() => {
			expect(req.body.accountable_person_id).to.equal(321)
			return examples.getCustomer(client, "customer-123")
		}).then(() => {
			expectCustomerRequest("GET", "/customer-123", null)
			return examples.updateCustomer(client, "customer-123")
		}).then(() => {
			expectCustomerRequest("PUT", "/customer-123", { name: "Updated Example Customer", facility_ids: [14, 26] })
			return examples.removeCustomer(client, "customer-123")
		}).then(() => expectCustomerRequest("DELETE", "/customer-123", null))
	})
})
