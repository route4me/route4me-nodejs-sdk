"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const helper = require("../helper")
const route4me = require("../../dist")
const { getOwnerPreferredUnit } = require("../../examples/Account/account")

const testApiKey = "11111111111111111111111111111111"

describe(helper.toSuiteName(__filename), () => {
	const client = new route4me.Route4Me(testApiKey)
	const resource = client.Account
	const options = Object.freeze({ limit: 10, offset: 0 })
	const license = Object.freeze({ member_id: 123, session_guid: "example-session",
		device_id: "example-device", device_type: "android", subscription_name: "example-plan",
		token: "example-token", payload: "example-receipt", format: "json" })
	const webinar = Object.freeze({ email_address: "member@example.com", first_name: "Example",
		last_name: "Member", phone_number: "5550100", company_name: "Example company",
		member_id: 123, webinar_date: "2030-01-01" })
	let req
	let response

	beforeEach(() => {
		req = null
		response = { status: true }
		const methods = ["get", "post"]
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

	const cases = [
		{ name: "getCapabilities", args: [], method: "GET", path: "/api/member/capabilities.php",
			response: { features: { optimization: true }, commercial: false, LicensedModules: [] } },
		{ name: "getUsers", args: [options], method: "GET", path: "/api/member/view_users.php",
			query: { limit: "10", offset: "0" }, response: [{ member_id: 123 }] },
		{ name: "getProfile", args: [], method: "GET", path: "/api/v5.0/profile-api", v5: true,
			response: { member_id: 123, root_member_id: 100, preferred_units: "mi" } },
		{ name: "purchaseUserLicense", args: [license], method: "POST",
			path: "/api/member/user_license.php", query: { device_id: "example-device" }, body: license },
		{ name: "registerForWebinar", args: [webinar], method: "POST",
			path: "/actions/webinar_register.php", body: webinar },
	]

	cases.forEach((tc) => {
		it(`${tc.name} sends the verified contract without changing caller data`, (done) => {
			response = tc.response || { status: true }
			const before = JSON.stringify(tc.args)
			resource[tc.name](...tc.args, (err, result) => {
				expect(err).not.exist
				expect(result).to.deep.equal(response)
				const baseUrl = tc.v5 ? client.baseUrl5() : client.baseUrl()
				if (tc.v5) {
					expect(req.url).to.equal("https://wh.route4me.com/modules/api/v5.0/profile-api")
					expect(req.method).to.equal("GET")
					expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
					expect(req.query).to.deep.equal({})
				} else {
					helper.expectRequest(req, tc.method, baseUrl + tc.path, tc.query || {}, tc.body || null)
				}
				expect(JSON.stringify(tc.args)).to.equal(before)
				done()
			})
		})
	})

	it("accepts a user-list callback without pagination", (done) => {
		response = []
		resource.getUsers((err, result) => {
			expect(err).not.exist
			expect(result).to.deep.equal([])
			helper.expectRequest(req, "GET", client.baseUrl() + "/api/member/view_users.php", {}, null)
			done()
		})
	})

	it("supports a user list without options in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		response = []
		const result = await promiseClient.Account.getUsers()
		expect(result).to.deep.equal([])
		helper.expectRequest(req, "GET", client.baseUrl() + "/api/member/view_users.php", {}, null)
	})

	it("uses the configured V5 host for account profiles in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, {
			promise: true, baseUrl5: "https://account.example.invalid/custom-prefix",
		})
		response = { member_id: 123, preferred_units: "km" }
		const result = await promiseClient.Account.getProfile()
		expect(result).to.deep.equal(response)
		expect(req.url).to.equal("https://account.example.invalid/custom-prefix/api/v5.0/profile-api")
		expect(req.headers.authorization).to.equal(`Bearer ${testApiKey}`)
		expect(req.query).to.deep.equal({})
	})

	it("preserves webinar response data in promise mode", async () => {
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		response = { status: true, registration_id: "example-registration" }
		const result = await promiseClient.Account.registerForWebinar(webinar)
		expect(result).to.deep.equal(response)
		helper.expectRequest(req, "POST", client.baseUrl() + "/actions/webinar_register.php", {}, webinar)
	})

	it("reads the root owner's units when the signed-in member has a different preference", async () => {
		saMock.clearRoutes()
		const requests = []
		saMock.get("*", r => {
			requests.push(r)
			if (requests.length === 1) {
				return { body: { member_id: 23, root_member_id: 17, preferred_units: "mi" } }
			}
			return { body: { member_id: 17, preferred_units: "km" } }
		})
		const promiseClient = new route4me.Route4Me(testApiKey, { promise: true })
		expect(await getOwnerPreferredUnit(promiseClient)).to.equal("km")
		expect(requests).to.have.length(2)
		expect(requests[0].url).to.equal(promiseClient.baseUrl5() + "/api/v5.0/profile-api")
		expect(requests[0].headers.authorization).to.equal("Bearer " + testApiKey)
		expect(requests[1].url).to.equal(promiseClient.baseUrl() + "/api.v4/user.php")
		expect(String(requests[1].query.member_id)).to.equal("17")
	})

	it("stops after the profile lookup if a root member ID is unavailable", async () => {
		const client = {
			Account: { getProfile: async () => ({ member_id: 23, preferred_units: "mi" }) },
			Members: { get() { throw new Error("Unexpected member request") } },
		}
		let error
		try { await getOwnerPreferredUnit(client) } catch (err) { error = err }
		expect(error).to.be.an.instanceof(Error)
		expect(error.message).to.equal("The profile has no valid root member ID")
	})

	it("preserves a decimal owner ID and propagates failure to read the owner", async () => {
		const id = "9007199254740993"
		const denied = new Error("Owner lookup denied")
		const client = {
			Account: { getProfile: async () => ({ root_member_id: id, preferred_units: "mi" }) },
			Members: {
				async get(value) {
					expect(value).to.equal(id)
					throw denied
				},
			},
		}
		let error
		try { await getOwnerPreferredUnit(client) } catch (err) { error = err }
		expect(error).to.equal(denied)
	})

	it("reports a missing owner preference without substituting the sub-user's units", async () => {
		const client = {
			Account: { getProfile: async () => ({ root_member_id: 17, preferred_units: "mi" }) },
			Members: { get: async () => ({ member_id: 17 }) },
		}
		let error
		try { await getOwnerPreferredUnit(client) } catch (err) { error = err }
		expect(error).to.be.an.instanceof(Error)
		expect(error.message).to.equal("The account owner has no preferred unit")
	})
})
