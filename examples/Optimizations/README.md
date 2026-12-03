# Run the optimization examples

From the repository root, install the SDK dependencies and set `ROUTE4ME_API_KEY` in your environment. Replace the placeholders below with your own values.

| Operation | Command |
| --- | --- |
| Get the ID and state | `node examples/Optimizations/get-an-optimization.js <id>` |
| List IDs, 20 per page by default | `node examples/Optimizations/list-optimizations.js [limit] [offset]` |
| Change the route name | `node examples/Optimizations/update-an-optimization.js <id> "New route name"` |
| Change the name and reoptimize | `node examples/Optimizations/update-an-optimization.js <id> "New route name" --reoptimize` |
| Delete one or more optimizations | `node examples/Optimizations/remove-an-optimization.js <id> [another-id ...]` |

Update changes the specified optimization. Delete removes every optimization whose ID you supply.
