# Run the optimization examples

From the repository root, install the SDK dependencies and set `ROUTE4ME_API_KEY` in your environment. Replace the placeholders below with your own values.

| Operation | Command |
| --- | --- |
| Get the ID and state | `node examples/Optimizations/get-an-optimization.js <id>` |
| List IDs, 20 per page by default | `node examples/Optimizations/list-optimizations.js [limit] [offset]` |
| Search optimizations by text | `node examples/Optimizations/get-optimizations-by-text.js "Search phrase"` |
| Search scheduled optimizations by date range | `node examples/Optimizations/get-optimizations-from-date-range.js YYYY-MM-DD YYYY-MM-DD` |
| Change the route name | `node examples/Optimizations/update-an-optimization.js <id> "New route name"` |
| Change the name and reoptimize | `node examples/Optimizations/update-an-optimization.js <id> "New route name" --reoptimize` |
| Delete one or more optimizations | `node examples/Optimizations/remove-an-optimization.js <id> [another-id ...]` |

Update changes the specified optimization. Delete removes every optimization whose ID you supply.

The text and date searches call `Optimizations.listFiltered` with `limit: 10` and
`offset: 0`, returning the full first page. Quote the search phrase so it is passed
as one argument. Its text is sent unchanged. The date command requires two valid
calendar dates with the start no later than the end and sends both strings unchanged.

The existing V4 GET endpoint uses `query`, `start_date` and `end_date`, as declared
in the [first-party filter parameters](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/QueryTypes/OptimizationParameters.cs).
The [date-range example](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKTest/Examples/Optimizations/GetOptimizationsFromDateRange.cs)
identifies scheduled optimizations. These sources leave date timezone, boundary
inclusivity and exact text-matching rules unspecified.
