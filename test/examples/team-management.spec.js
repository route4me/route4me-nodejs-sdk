"use strict"

const request = require("superagent")
const saMock = require("superagent-mocker")(request)
const { Route4MeApiError } = require("../../dist")
const support = require("../../examples/TeamManagement/_support")
const examples = {
	"create-member": require("../../examples/TeamManagement/create-member"),
	"get-member": require("../../examples/TeamManagement/get-member"),
	"list-members": require("../../examples/TeamManagement/list-members"),
	"remove-member": require("../../examples/TeamManagement/remove-member"),
	"create-team-user": require("../../examples/TeamManagement/create-team-user"),
	"get-team-user": require("../../examples/TeamManagement/get-team-user"),
	"list-team-users": require("../../examples/TeamManagement/list-team-users"),
	"update-team-user": require("../../examples/TeamManagement/update-team-user"),
	"delete-team-user": require("../../examples/TeamManagement/delete-team-user"),
	"bulk-create-team-users": require("../../examples/TeamManagement/bulk-create-team-users"),
}

const apiKey = "11111111111111111111111111111111"
const password = "offline-example-password"
const teamUser = {
	member_first_name: "Example", member_last_name: "Driver", member_email: "driver@example.invalid",
	member_type: "SUB_ACCOUNT_DRIVER", READONLY_USER: false, driving_rate: 0,
}
const legacyUser = {
	firstName: "Example", lastName: "Driver", email: "driver@example.invalid",
	type: "SUB_ACCOUNT_DRIVER", dateOfBirth: "1990", readonlyUser: false,
}
const users = [Object.assign({}, teamUser, { new_password: password })]

describe("runnable team and legacy member examples", () => {
	let env
	let requests
	let status
	let response

	beforeEach(() => {
		requests = []
		status = 200
		response = { status: true, data: { member_id: 123, api_key: "private-response-value" } }
		env = {
			ROUTE4ME_API_KEY: apiKey,
			ROUTE4ME_MEMBER_ID: "123",
			ROUTE4ME_USER_JSON: JSON.stringify(teamUser),
			ROUTE4ME_USERS_JSON: JSON.stringify(users),
			ROUTE4ME_NEW_USER_PASSWORD: password,
		}
		saMock.clearRoutes()
		;["get", "post", "patch", "del"].forEach(method => {
			saMock[method]("*", req => { requests.push(req); return { status, body: response } })
		})
	})

	afterEach(() => saMock.clearRoutes())

	const cases = [
		{ name: "create-member", verb: "POST", path: "/api.v4/user.php", legacy: true,
			body: { member_first_name: "Example", member_email: "driver@example.invalid",
				member_password: password, date_of_birth: "1990", READONLY_USER: "FALSE" } },
		{ name: "get-member", verb: "GET", path: "/api.v4/user.php", query: { member_id: "123" } },
		{ name: "list-members", verb: "GET", path: "/api.v4/user.php" },
		{ name: "remove-member", verb: "DELETE", path: "/api.v4/user.php", body: { member_id: 123 }, result: true },
		{ name: "create-team-user", verb: "POST", path: "/api/v5.0/team/users", v5: true,
			body: Object.assign({}, teamUser, { OWNER_MEMBER_ID: 42, new_password: password }) },
		{ name: "get-team-user", verb: "GET", path: "/api/v5.0/team/users/123", v5: true },
		{ name: "list-team-users", verb: "GET", path: "/api/v5.0/team/users", v5: true },
		{ name: "update-team-user", verb: "PATCH", path: "/api/v5.0/team/users/123", v5: true, body: teamUser },
		{ name: "delete-team-user", verb: "DELETE", path: "/api/v5.0/team/users/123", v5: true },
		{ name: "bulk-create-team-users", verb: "POST", path: "/api/v5.0/team/bulk-insert", v5: true,
			query: { conflicts: "fail" }, body: { users } },
	]

	cases.forEach(testCase => {
		it(`${testCase.name} invokes its existing SDK method once with the supplied inputs`, () => {
			if (testCase.name === "create-team-user") env.ROUTE4ME_USER_JSON = JSON.stringify({ ...teamUser, OWNER_MEMBER_ID: 42 })
			if (testCase.legacy) env.ROUTE4ME_USER_JSON = JSON.stringify(legacyUser)
			const snapshot = Object.assign({}, env)
			return examples[testCase.name](Object.freeze(env)).then(result => {
				expect(result).to.deep.equal(testCase.result || response)
				expect(requests).to.have.length(1)
				const req = requests[0]
				expect(req.method).to.equal(testCase.verb)
				expect(req.url).to.equal((testCase.v5 ? "https://wh.route4me.com/modules" : "https://api.route4me.com") + testCase.path)
				expect(req.query).to.deep.equal(Object.assign({ api_key: apiKey }, testCase.query))
				if (testCase.legacy) expect(req.body).to.include(testCase.body)
				else expect(req.body).to.deep.equal(testCase.body || null)
				expect(env).to.deep.equal(snapshot)
			})
		})
	})

	function rejectsWithoutRequests(main, settings) {
		return main(settings).then(() => {
			throw new Error("Expected missing or invalid example input")
		}, error => {
			expect(error).to.be.instanceOf(Error)
			expect(requests).to.have.length(0)
		})
	}

	it("requires an API key for every script before any request", () => {
		delete env.ROUTE4ME_API_KEY
		return Promise.all(Object.values(examples).map(main => rejectsWithoutRequests(main, env)))
	})

	it("requires an explicit valid target for all get, update and delete examples", () => {
		const targeted = ["get-member", "remove-member", "get-team-user", "update-team-user", "delete-team-user"]
		return Promise.all(targeted.map(name => Promise.all([undefined, "", "0", "-1", "1,2", "../1", "1.5", "9007199254740992"].map(id =>
			rejectsWithoutRequests(examples[name], Object.assign({}, env, { ROUTE4ME_MEMBER_ID: id }))))))
	})

	it("rejects malformed, empty and non-object single-user JSON", () =>
		Promise.all(["create-member", "create-team-user", "update-team-user"].map(name =>
			Promise.all([undefined, "{broken", "null", "[]", "{}"].map(json =>
				rejectsWithoutRequests(examples[name], Object.assign({}, env, { ROUTE4ME_USER_JSON: json })))))))

	it("requires creation fields and a separate password before sending", () => {
		const missingPassword = Object.assign({}, env, { ROUTE4ME_NEW_USER_PASSWORD: undefined })
		const missingLegacyDate = Object.assign({}, env, { ROUTE4ME_USER_JSON: JSON.stringify({ firstName: "Example", lastName: "Driver", email: "driver@example.invalid", type: "SUB_ACCOUNT_DRIVER" }) })
		return Promise.all([
			rejectsWithoutRequests(examples["create-team-user"], missingPassword),
			rejectsWithoutRequests(examples["create-member"], Object.assign({}, missingPassword, { ROUTE4ME_USER_JSON: JSON.stringify(legacyUser) })),
			rejectsWithoutRequests(examples["create-member"], missingLegacyDate),
			rejectsWithoutRequests(examples["create-team-user"], Object.assign({}, env, { ROUTE4ME_USER_JSON: '{"member_first_name":"Example"}' })),
		])
	})

	it("rejects empty or incomplete bulk users and unknown conflict policies", () => {
		const noPassword = Object.assign({}, teamUser)
		return Promise.all([undefined, "[]", "{}", "[null]", JSON.stringify([noPassword])].map(json =>
			rejectsWithoutRequests(examples["bulk-create-team-users"], Object.assign({}, env, { ROUTE4ME_USERS_JSON: json })))
			.concat([rejectsWithoutRequests(examples["bulk-create-team-users"], Object.assign({}, env, { ROUTE4ME_CONFLICTS: "unknown" }))]))
	})

	it("passes an explicitly selected bulk conflict policy without modifying user data", () => {
		env.ROUTE4ME_CONFLICTS = "skip"
		return examples["bulk-create-team-users"](env).then(() => {
			expect(requests[0].query.conflicts).to.equal("skip")
			expect(requests[0].body).to.deep.equal({ users })
		})
	})

	it("returns empty listings intact without treating them as a selected target", () => {
		response = []
		return examples["list-team-users"](env).then(result => {
			expect(result).to.deep.equal([])
			expect(requests).to.have.length(1)
		})
	})

	it("requires an owner for single creation", () => rejectsWithoutRequests(examples["create-team-user"], env))

	it("propagates SDK errors to programmatic callers", () => {
		status = 403
		response = { message: "Forbidden" }
		return examples["get-team-user"](env).then(() => {
			throw new Error("Expected SDK error")
		}, error => expect(error).to.be.instanceOf(Route4MeApiError))
	})

	it("prints no response fields when a CLI operation succeeds", () => {
		const messages = []
		const state = {}
		const output = { log: message => messages.push(message), error: message => messages.push(message) }
		return support.cli(() => examples["get-team-user"](env), output, state).then(() => {
			expect(messages).to.deep.equal(["Operation completed"])
			expect(state.exitCode).to.be.undefined
		})
	})

	it("prints a fixed failure message without credentials or raw error details", () => {
		const messages = []
		const state = {}
		const output = { log: message => messages.push(message), error: message => messages.push(message) }
		return support.cli(() => Promise.reject(new Error(`private-response-value ${password} ${apiKey}`)), output, state).then(() => {
			expect(messages).to.deep.equal(["Operation failed. Check the required environment variables, input and account permissions."])
			expect(state.exitCode).to.equal(1)
		})
	})

	it("replaces JSON parse errors without including the rejected input", () => {
		env.ROUTE4ME_USER_JSON = "malformed-private-input"
		return examples["update-team-user"](env).then(() => {
			throw new Error("Expected JSON validation error")
		}, error => {
			expect(error.message).to.equal("ROUTE4ME_USER_JSON must contain valid JSON")
			expect(requests).to.have.length(0)
		})
	})
})
