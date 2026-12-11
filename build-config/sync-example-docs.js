"use strict"

const fs = require("fs")
const path = require("path")
const { includeSource, normalize } = require("./example-docs-format")

const root = path.resolve(__dirname, "..")
const pages = {
	"book/en/examples/address-book-pagination.md": [["examples/AddressBookV5/get-paginated-addresses.js"]],
	"book/en/examples/create-order-custom-field.md": [["examples/Orders/add-order-custom-fields.js"]],
	"book/en/examples/proof-of-delivery-workflow.md": [["examples/PodWorkflow/full-flow-sync.js"]],
	"book/en/examples/all.md": [
		["examples/Geocoding/forward-geocode-address.js", "forward-geocoding"],
		["examples/Route4Me/options-promise-bluebird.js", "bluebird-geocoding"],
	],
}

function main(args) {
	if (args.length !== 1 || !["--check", "--write"].includes(args[0])) {
		throw new Error("Usage: node build-config/sync-example-docs.js --check|--write")
	}
	for (const [documentFile, examples] of Object.entries(pages)) {
		const document = normalize(fs.readFileSync(path.join(root, documentFile), "utf8"))
		let updated = document
		for (const [sourceFile, section] of examples) {
			const source = fs.readFileSync(path.join(root, sourceFile), "utf8")
			const next = includeSource(updated, source, section)
			if (args[0] === "--check" && updated !== next) {
				throw new Error(`${documentFile} is out of date with ${sourceFile}. Refresh with node build-config/sync-example-docs.js --write`)
			}
			updated = next
		}
		if (document !== updated) {
			fs.writeFileSync(path.join(root, documentFile), updated)
		}
		for (const [sourceFile] of examples) {
			console.log(`Example documentation synchronized: ${sourceFile} -> ${documentFile}`)
		}
	}
}

if (require.main === module) {
	try { main(process.argv.slice(2)) }
	catch (error) { console.error(error.message); process.exitCode = 1 }
}
