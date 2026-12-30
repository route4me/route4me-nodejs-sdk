# Create and remove a proof-of-delivery workflow

Each command creates one disabled, nondefault workflow with a signee-name
action, reads it back, changes its title, then deletes it. Set
`ROUTE4ME_API_KEY` and choose an unused workflow ID for the example.
Run one of these commands from the repository root.

| SDK calling style | Command |
| --- | --- |
| [Callbacks](../../../examples/PodWorkflow/full-flow.js) | `node examples/PodWorkflow/full-flow.js NEW_WORKFLOW_ID` |
| [Promise chain](../../../examples/PodWorkflow/full-flow-promise.js) | `node examples/PodWorkflow/full-flow-promise.js NEW_WORKFLOW_ID` |
| [Async/await](../../../examples/PodWorkflow/full-flow-sync.js) | `node examples/PodWorkflow/full-flow-sync.js NEW_WORKFLOW_ID` |

The examples use the GUID from the creation response for every subsequent
request. The four SDK responses appear in the output as `created`, `read`,
`updated` and `deleted`. If a read or update fails, the example waits for one
delete attempt before reporting the failure. If creation returns no usable
GUID or deletion fails, the workflow may still exist under the ID you supplied.

The async/await example uses the same source as the
[offline workflow tests](../../../test/resources/pod-workflow-lifecycle-examples.spec.js).

<!-- example-source:start -->

```javascript
"use strict"

const run = require("../run-example")
const { createData, updateData, createdGuid, combinedError } = require("./full-flow-common")

// Usage: node examples/PodWorkflow/full-flow-sync.js UNUSED_WORKFLOW_ID
// Creates, reads, updates and deletes a disabled, nondefault workflow using async/await.
async function fullFlowAsync(client, args = []) {
	const data = createData(args)
	const created = await client.PodWorkflow.addPodWorkflow(data)
	const guid = createdGuid(created)
	let read
	let updated

	try {
		read = await client.PodWorkflow.getByGUID(guid)
		updated = await client.PodWorkflow.updateByGUID(guid, updateData(data))
	} catch (operationError) {
		try {
			await client.PodWorkflow.deleteByGUID(guid)
		} catch (cleanupError) {
			throw combinedError(operationError, cleanupError)
		}
		throw operationError
	}

	const deleted = await client.PodWorkflow.deleteByGUID(guid)
	return { created, read, updated, deleted }
}

if (require.main === module) run(fullFlowAsync, {
	failureMessage: "Workflow lifecycle failed. Check whether the supplied workflow ID still exists before retrying.",
})
module.exports = fullFlowAsync
```

<!-- example-source:end -->
