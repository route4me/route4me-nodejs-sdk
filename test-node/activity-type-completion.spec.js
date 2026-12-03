"use strict"

const assert = require("assert")
const path = require("path")
const ts = require("typescript")

describe("Editor completion for activity types", () => {
	it("suggests named package members in a JavaScript consumer", function () {
		this.timeout(15000)
		const file = path.join(__dirname, "activity-type-consumer.js")
		const source = 'const { ActivityTypeEnum } = require("..");\nActivityTypeEnum.'
		const host = Object.assign({}, ts.sys, {
			useCaseSensitiveFileNames: () => ts.sys.useCaseSensitiveFileNames,
			getScriptFileNames: () => [file],
			getScriptVersion: () => "0",
			getScriptSnapshot(name) {
				const contents = name === file ? source : ts.sys.readFile(name)
				return contents === undefined ? undefined : ts.ScriptSnapshot.fromString(contents)
			},
			getCurrentDirectory: () => __dirname,
			getCompilationSettings: () => ({
				allowJs: true,
				moduleResolution: ts.ModuleResolutionKind.NodeJs,
				types: [],
			}),
			getDefaultLibFileName: ts.getDefaultLibFilePath,
		})
		const service = ts.createLanguageService(host)
		try {
			const completion = service.getCompletionsAtPosition(file, source.length, {})
			assert.ok(completion, "Expected package activity type completions")
			const names = completion.entries.map(entry => entry.name)
			assert.ok(names.includes("MarkDestinationVisited"))
			assert.ok(names.includes("UserMessage"))
		} finally {
			service.dispose()
		}
	})
})
