"use strict"

const { includeSource, normalize } = require("../build-config/example-docs-format")

const start = "<!-- example-source:start -->"
const end = "<!-- example-source:end -->"
const document = `# Example\n\n${start}\nold snippet\n${end}\n\nSettings stay here.\n`
const source = '"use strict"\n\nmodule.exports = () => "example"\n'

describe("example documentation source inclusion", () => {
	it("includes the actual source text and preserves surrounding documentation", () => {
		const result = includeSource(document, source)
		expect(result).to.equal(`# Example\n\n${start}\n\n\`\`\`javascript\n${source}\`\`\`\n\n${end}\n\nSettings stay here.\n`)
	})

	it("is stable across repeated synchronization and Windows line endings", () => {
		const result = includeSource(document, source)
		expect(includeSource(result, source)).to.equal(result)
		expect(includeSource(document.replace(/\n/g, "\r\n"), source.replace(/\n/g, "\r\n"))).to.equal(result)
		expect(normalize(result.replace(/\n/g, "\r\n"))).to.equal(result)
	})

	it("detects drift when the tested example changes", () => {
		const current = includeSource(document, source)
		const changed = includeSource(current, source.replace('"example"', '"updated"'))
		expect(changed).not.to.equal(current)
		expect(changed).to.contain('module.exports = () => "updated"')
	})

	it("rejects missing, reversed or duplicate markers", () => {
		;["", start, end, `${end}\n${start}`, `${start}\n${start}\n${end}`, `${start}\n${end}\n${end}`].forEach((invalid) => {
			expect(() => includeSource(invalid, source)).to.throw("Expected one ordered pair")
		})
	})

	it("keeps code fences inside source from ending the documentation block", () => {
		const result = includeSource(document, 'const text = "```"\n')
		expect(result).to.contain('\n````javascript\nconst text = "```"\n````\n')
	})
})
