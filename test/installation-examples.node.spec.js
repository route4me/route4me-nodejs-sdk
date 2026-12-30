"use strict"

const assert = require("assert")
const fs = require("fs")
const path = require("path")
const vm = require("vm")
const Bluebird = require("bluebird")
const mock = require("superagent-mocker")(require("superagent"))
const sdk = require("..")
const manifest = require("../package.json")

const guide = fs.readFileSync(path.join(__dirname, "../book/en/intro/install.md"), "utf8").replace(/\r\n/g, "\n")
const fences = Array.from(guide.matchAll(/^```(\w+)[ \t]*\n([\s\S]*?)^```[ \t]*$/gm))
const examples = fences.filter(match => match[1] === "javascript").map(match => match[2])

describe("Installation examples", () => {
	it("installs the published package and the custom promise library shown in the guide", () => {
		const commands = fences.filter(match => match[1] === "shell")
			.flatMap(match => match[2].trim().split("\n").map(line => line.trim()))
		assert.ok(commands.includes("npm install " + manifest.name))
		assert.ok(commands.includes("npm install bluebird"))
		assert.strictEqual(examples.length, 3)
	})

	function acceptsClient(source) {
		const direct = /^\s*(?:exports\.\w+|module\.exports)\s*=\s*(?:async\s+)?function\s*\w*\s*\(client[,)]/m
		if (direct.test(source)) return true
		const named = /^\s*(?:async\s+)?function\s+(\w+)\s*\(client[,)]/gm
		const exported = /^\s*module\.exports\s*=\s*(\w+)\s*;?\s*$/m.exec(source)
		if (exported) return Array.from(source.matchAll(named)).some(match => match[1] === exported[1])
		return named.test(source) && /^\s*module\.exports\s*=\s*\{/m.test(source)
	}

	it("recognizes injected clients without exempting standalone examples", () => {
		assert.ok(acceptsClient("module.exports = function exportRoute(client, id) {}"))
		assert.ok(acceptsClient("function create(client, id) {}\nmodule.exports = { create }"))
		assert.ok(acceptsClient("function exportTrackingHistory(client, id) {}\nmodule.exports = exportTrackingHistory"))
		assert.ok(!acceptsClient("function helper(client) {}\nmodule.exports = anotherFunction"))
		assert.ok(!acceptsClient("function create(id) {}\nmodule.exports = { create }"))
	})

	it("uses the published SDK package in every standalone code example", () => {
		const directory = path.join(__dirname, "../code-examples")
		const files = fs.readdirSync(directory).filter(name => name.endsWith(".js"))
		assert.ok(files.length)
		for (const file of files) {
			const source = fs.readFileSync(path.join(directory, file), "utf8")
			const imports = Array.from(source.matchAll(/^\s*(?:const|let|var)\s+\w+\s*=\s*require\(\s*["'](route4me[^"']*)["']\s*\)/gm))
			if (!imports.length && acceptsClient(source)) continue
			assert.deepStrictEqual(imports.map(match => match[1]), [manifest.name], file)
		}
	})

	const modes = [
		{ name: "default callback" },
		{ name: "native promise", promise: Promise },
		{ name: "Bluebird", promise: Bluebird },
	]
	const syntheticKey = "offline-installation-example"
	const page = { optimizations: [{ optimization_problem_id: "sample" }], total: 1 }

	beforeEach(() => mock.clearRoutes())
	afterEach(() => mock.clearRoutes())

	modes.forEach((mode, index) => {
		for (const fail of [false, true]) {
			it(`runs the ${mode.name} guide example with a ${fail ? "failed" : "successful"} list request`, async () => {
				const requests = []
				mock.get("*", request => {
					requests.push(request)
					const status = fail ? 503 : 200
					return { status, statusCode: status, request: { url: request.url }, body: fail ? { error: "Unavailable" } : page }
				})

				const output = []
				let printed
				const firstPrint = new Promise(resolve => { printed = resolve })
				function capture(channel, args) {
					output.push({ channel, args })
					printed()
				}

				// Bind the documented package name to this checkout and supply a synthetic environment.
				const result = vm.runInNewContext(examples[index], {
					require(name) {
						if (name === manifest.name) return sdk
						if (name === "bluebird") return Bluebird
						throw new Error("Unexpected module in the installation example")
					},
					process: { env: { ROUTE4ME_API_KEY: syntheticKey } },
					console: {
						log: (...args) => capture("log", args),
						error: (...args) => capture("error", args),
					},
				}, { filename: "book/en/intro/install.md" })

				if (mode.promise) {
					assert.ok(result instanceof mode.promise)
					await result
				} else {
					assert.strictEqual(result, undefined)
					await firstPrint
				}
				assert.strictEqual(requests.length, 1)
				const request = requests[0]
				assert.ok(request.url === "https://api.route4me.com/api.v4/optimization_problem.php", "Unexpected list endpoint")
				assert.deepStrictEqual(Object.keys(request.query).sort(), ["api_key", "limit"])
				assert.strictEqual(request.query.limit, "10")
				assert.ok(request.query.api_key === syntheticKey, "Read the SDK key from the supplied environment")
				assert.strictEqual(output.length, 1)
				assert.strictEqual(output[0].channel, fail ? "error" : "log")
				assert.strictEqual(output[0].args.length, 1)
				if (fail) assert.ok(output[0].args[0] === "Could not list optimizations.", "Expected the guide's failure message")
				else assert.deepStrictEqual(output[0].args[0], page)
			})
		}
	})
})
