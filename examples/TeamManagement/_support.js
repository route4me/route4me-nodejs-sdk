"use strict"

function required(environment, name) {
	const value = environment[name]
	if ("string" !== typeof value || !value.trim()) throw new Error(`Set ${name}`)
	return value
}

function memberId(environment) {
	const value = required(environment, "ROUTE4ME_MEMBER_ID")
	if (!/^[1-9][0-9]*$/.test(value) || !Number.isSafeInteger(Number(value))) {
		throw new Error("ROUTE4ME_MEMBER_ID must be a positive safe integer")
	}
	return Number(value)
}

function jsonInput(environment, name) {
	const value = required(environment, name)
	try {
		return JSON.parse(value)
	} catch (error) {
		throw new Error(`${name} must contain valid JSON`)
	}
}

function isObject(value) {
	return value && "object" === typeof value && !Array.isArray(value)
}

function userInput(environment) {
	const value = jsonInput(environment, "ROUTE4ME_USER_JSON")
	if (!isObject(value) || !Object.keys(value).length) {
		throw new Error("ROUTE4ME_USER_JSON must be a nonempty object")
	}
	return value
}

function textFields(data, fields) {
	if (fields.some(field => "string" !== typeof data[field] || !data[field].trim())) {
		throw new Error(`Supply nonempty text fields: ${fields.join(", ")}`)
	}
}

function teamUser(data) {
	textFields(data, ["member_first_name", "member_last_name", "member_email", "member_type"])
	return data
}

function usersInput(environment) {
	const users = jsonInput(environment, "ROUTE4ME_USERS_JSON")
	if (!Array.isArray(users) || !users.length || !users.every(isObject)) {
		throw new Error("ROUTE4ME_USERS_JSON must be a nonempty array of user objects")
	}
	users.forEach(user => {
		teamUser(user)
		textFields(user, ["new_password"])
	})
	return users
}

function createClient(apiKey) {
	const { Route4Me } = require("../../dist")
	return new Route4Me(apiKey, { promise: true })
}

// CLI output never contains user records, API keys, passwords or server errors.
function cli(main, output = console, state = process) {
	return Promise.resolve().then(() => main()).then(() => {
		output.log("Operation completed")
	}).catch(error => {
		if (error && Number.isInteger(error.statusCode)) output.error(`HTTP ${error.statusCode}`)
		output.error("Operation failed. Check the required environment variables, input and account permissions.")
		state.exitCode = 1
	})
}

module.exports = { required, memberId, userInput, usersInput, textFields, teamUser, createClient, cli }
