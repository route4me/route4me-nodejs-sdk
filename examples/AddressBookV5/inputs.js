"use strict"

const common = require("./common")

function json(environment, name) {
	try {
		return JSON.parse(environment[name])
	} catch (error) {
		throw new common.InputError(`Set ${name} to valid JSON`)
	}
}

function isObject(value) {
	return null !== value && "object" === typeof value && !Array.isArray(value) && Object.keys(value).length > 0
}

function object(environment, name) {
	const value = json(environment, name)
	if (!isObject(value)) {
		throw new common.InputError(`${name} must be a nonempty JSON object`)
	}
	return value
}

function addresses(environment) {
	const value = json(environment, "ROUTE4ME_ADDRESSES")
	if (!Array.isArray(value) || !value.length || !value.every(isObject)) {
		throw new common.InputError("ROUTE4ME_ADDRESSES must be a nonempty array of address objects")
	}
	return value
}

function strings(environment, name) {
	const value = environment[name]
	if ("string" !== typeof value || !value.trim()) {
		throw new common.InputError(`Set ${name} to comma-separated IDs`)
	}
	const items = value.split(",").map((item) => item.trim())
	if (items.some((item) => !item)) {
		throw new common.InputError(`${name} must not contain empty IDs`)
	}
	return items
}

function ids(environment) {
	const values = strings(environment, "ROUTE4ME_ADDRESS_IDS")
	if (values.some((value) => !/^\d+$/.test(value) || !Number.isSafeInteger(Number(value)) || Number(value) < 1)) {
		throw new common.InputError("ROUTE4ME_ADDRESS_IDS must contain positive safe integer IDs")
	}
	return values.map(Number)
}

function id(environment) {
	return common.integer(environment, "ROUTE4ME_ADDRESS_ID", undefined, 1)
}

function areaFilter(environment) {
	const filter = object(environment, "ROUTE4ME_ADDRESS_FILTER")
	if (!Array.isArray(filter.selected_areas) || !filter.selected_areas.length ||
		!filter.selected_areas.every((area) => isObject(area) &&
			["circle", "polygon", "rect"].includes(area.type) && isObject(area.value))) {
		throw new common.InputError("ROUTE4ME_ADDRESS_FILTER must include nonempty selected_areas with a type and value")
	}
	return filter
}

function display(environment) {
	const value = undefined === environment.ROUTE4ME_ADDRESS_DISPLAY ? "all" : environment.ROUTE4ME_ADDRESS_DISPLAY
	if (!["all", "routed", "unrouted"].includes(value)) {
		throw new common.InputError("ROUTE4ME_ADDRESS_DISPLAY must be all, routed or unrouted")
	}
	return value
}

function pagination(environment) {
	return {
		offset: common.integer(environment, "ROUTE4ME_OFFSET", 0, 0),
		limit: common.integer(environment, "ROUTE4ME_LIMIT", 10, 1),
	}
}

function legacyOptions(environment) {
	const options = pagination(environment)
	const selected = display(environment)
	if ("all" !== selected) {
		options.routed = "routed" === selected
	}
	return options
}

module.exports = { object, addresses, strings, ids, id, areaFilter, display, pagination, legacyOptions }

