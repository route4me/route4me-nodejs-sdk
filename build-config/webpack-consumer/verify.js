"use strict"

const assert = require("assert")
const fs = require("fs")
const path = require("path")
const vm = require("vm")
const { execFileSync } = require("child_process")
const { builtinModules } = require("module")
const { EventEmitter } = require("events")
const { PassThrough } = require("stream")
const net = require("net")
const tls = require("tls")
const webpack = require("webpack")

const root = path.resolve(__dirname, "../..")
const manifest = require(path.join(root, "package.json"))
const fakeKey = "webpack-consumer-offline-key"
const baseUrl5 = "https://example.invalid/modules"
const expectedUrl = `${baseUrl5}/api/v5.0/team/users/123?api_key=${fakeKey}`
const payload = { member_id: 123, member_first_name: "Offline" }
let networkAttempts = 0

// Also count attempts so a dependency cannot swallow a denied connection.
function denyNetwork() {
	networkAttempts += 1
	throw new Error("Network connections are disabled in the webpack consumer check")
}
net.Socket.prototype.connect = denyNetwork
tls.connect = denyNetwork
process.on("beforeExit", () => {
	if (networkAttempts !== 0) process.exitCode = 1
})

function prepareConsumer() {
	const packs = JSON.parse(fs.readFileSync(path.join(root, "tmp/webpack-consumer/pack.json"), "utf8"))
	assert.strictEqual(packs.length, 1)
	assert.strictEqual(packs[0].name, "route4me-nodejs-sdk")
	assert.strictEqual(path.basename(packs[0].filename), packs[0].filename)
	const consumer = fs.mkdtempSync(path.join(root, "tmp/webpack-consumer/project-"))
	const installed = path.join(consumer, "node_modules", manifest.name)
	fs.mkdirSync(installed, { recursive: true })
	execFileSync("tar", ["-xzf", path.join(root, packs[0].filename), "--strip-components=1", "-C", installed])
	fs.copyFileSync(path.join(__dirname, "entry.js"), path.join(consumer, "entry.js"))
	fs.writeFileSync(path.join(consumer, "package.json"), JSON.stringify({
		name: "route4me-webpack-consumer", private: true,
		dependencies: { [manifest.name]: manifest.version }
	}))
	const packed = JSON.parse(fs.readFileSync(path.join(installed, "package.json"), "utf8"))
	assert.strictEqual(packed.main, manifest.main)
	assert.strictEqual(packed.browser, manifest.browser)
	assert.strictEqual(packed.version, manifest.version)
	return { consumer, installed }
}

function compile(target, consumer, installed) {
	return new Promise((resolve, reject) => {
		webpack({
			mode: "production",
			target,
			context: consumer,
			entry: "./entry.js",
			output: { path: path.join(consumer, "output", target), filename: "consumer.js", libraryTarget: "commonjs2" },
			optimization: { minimize: false },
			devtool: false
		}, (err, stats) => {
			if (err) return reject(err)
			if (stats.hasErrors()) return reject(new Error(stats.toString({ all: false, errors: true })))
			try {
				const resources = stats.compilation.modules.map(module => module.resource).filter(Boolean)
				const entry = target === "web" ? manifest.browser : manifest.main
				assert(resources.includes(path.join(installed, entry)), `${target} must resolve the packed ${entry}`)
				assert(!resources.some(resource => resource.startsWith(path.join(root, "src") + path.sep)), "Must not resolve checkout source")
				if (target === "web") {
					assert(!resources.includes(path.join(installed, manifest.main)), "Web must select the browser entry")
				}
				for (const module of stats.compilation.modules) {
					if (module.external) assert(builtinModules.includes(module.request), `Unexpected unbundled dependency: ${module.request}`)
				}
				if (stats.hasWarnings()) console.log(stats.toString({ all: false, warnings: true }))
				resolve(path.join(consumer, "output", target, "consumer.js"))
			} catch (error) { reject(error) }
		})
	})
}

function fakeHttps(outgoing) {
	return Object.assign({}, require("https"), {
		request(options) {
			assert.strictEqual(options.host, "example.invalid")
			const req = new EventEmitter()
			req.headers = {}
			req.setNoDelay = () => req
			req.setHeader = (name, value) => { req.headers[name.toLowerCase()] = value }
			req.getHeader = name => req.headers[name.toLowerCase()]
			req.abort = () => req
			req.end = () => {
				outgoing.push({ method: options.method, url: `https://${options.host}${options.path}` })
				process.nextTick(() => {
					const res = new PassThrough()
					res.statusCode = 200
					res.statusMessage = "OK"
					res.headers = { "content-type": "application/json" }
					res.req = req
					req.emit("response", res)
					res.end(JSON.stringify(payload))
				})
			}
			return req
		}
	})
}

function fakeXHR(outgoing) {
	return class FakeXHR {
		constructor() { this.listeners = {}; this.responseType = "" }
		addEventListener(name, listener) {
			if (!this.listeners[name]) this.listeners[name] = []
			this.listeners[name].push(listener)
		}
		open(method, url) { this.method = method; this.url = url }
		setRequestHeader() {}
		getAllResponseHeaders() { return "content-type: application/json\r\n" }
		getResponseHeader() { return "application/json" }
		abort() {}
		send() {
			assert.strictEqual(this.url, expectedUrl)
			outgoing.push({ method: this.method, url: this.url })
			this.status = 200
			this.statusText = "OK"
			this.responseText = JSON.stringify(payload)
			this.readyState = 4
			this.listeners.readystatechange.forEach(listener => listener())
		}
	}
}

function loadBundle(target, file, outgoing) {
	// Use Node's real CommonJS runtime and globals for the Node target.
	// Compilation above permits only built-ins as external dependencies.
	if (target === "node") return require(file)
	const sandbox = { module: { exports: {} }, exports: {}, console, setTimeout, clearTimeout, setImmediate, clearImmediate }
	const window = { XMLHttpRequest: fakeXHR(outgoing), navigator: { userAgent: "offline-webpack-consumer" } }
	Object.assign(sandbox, { window, self: window, navigator: window.navigator })
	vm.runInNewContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file, timeout: 10000 })
	return sandbox.module.exports
}

async function verifyTarget(target, file) {
	const outgoing = []
	const https = require("https")
	const originalRequest = https.request
	if (target === "node") https.request = fakeHttps(outgoing).request
	try {
		await verifyRuntime(target, file, outgoing)
	} finally {
		https.request = originalRequest
	}
}

async function verifyRuntime(target, file, outgoing) {
	const sdk = loadBundle(target, file, outgoing)
	assert.strictEqual(typeof sdk, "function")
	assert.strictEqual(sdk.version, manifest.version)
	if (target === "web") {
		assert.strictEqual(sdk.Route4Me, undefined, "Preserve the existing browser class export")
	} else {
		assert.strictEqual(typeof sdk.Route4Me, "function")
		assert.strictEqual(typeof sdk.Route4MeError, "function")
		assert.strictEqual(typeof sdk.Route4MeApiError, "function")
		assert.strictEqual(typeof sdk.Route4MeValidationError, "function")
		assert(sdk(fakeKey) instanceof sdk.Route4Me, "Preserve the callable Node factory")
	}
	const client = new sdk(fakeKey, { baseUrl5, promise: true })
	assert.strictEqual(client.baseUrl5(), baseUrl5)
	assert.strictEqual(client.version, manifest.version)
	assert.strictEqual(outgoing.length, 0, "Import and construction must not make requests")
	assert.strictEqual(JSON.stringify(await client.TeamManagement.get(123)), JSON.stringify(payload))
	await new Promise((resolve, reject) => {
		new sdk(fakeKey, { baseUrl5 }).TeamManagement.get(123, (err, value) => {
			if (err) return reject(err)
			try {
				assert.strictEqual(JSON.stringify(value), JSON.stringify(payload))
				resolve()
			} catch (error) { reject(error) }
		})
	})
	assert.deepStrictEqual(outgoing, [{ method: "GET", url: expectedUrl }, { method: "GET", url: expectedUrl }])
	assert.strictEqual(networkAttempts, 0)
	console.log(`webpack consumer ${target}: packed entry, exports, construction, promise and callback requests passed`)
}

async function main() {
	const { consumer, installed } = prepareConsumer()
	for (const target of ["web", "node"]) {
		const file = await compile(target, consumer, installed)
		await verifyTarget(target, file)
	}
	assert.strictEqual(networkAttempts, 0)
	console.log("webpack consumer: 2 targets passed; no network connections attempted")
}

main().catch(error => { console.error(error); process.exitCode = 1 })
