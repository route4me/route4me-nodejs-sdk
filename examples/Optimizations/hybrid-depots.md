# Hybrid optimization depots

**This operation replaces every depot and deletes the current routes.**
Supply the complete depot list. `reoptimize` defaults to true. Setting it to
false leaves the plan without new routes.

Set `target_date_string` (YYYY-MM-DD) to the intended plan date and provide
`timezone_offset_minutes` for that date. Without a date, the API re-optimizes
today's plan even if the optimization ID belongs to another day.

The method posts JSON to `/api/change_hybrid_optimization_depot.php` on the
configured V4 host. It supports callbacks and promises and returns the complete
decoded response. HTTP 4xx request errors reject the promise or reach the callback as errors.
It does not change the input object or create an optimization automatically.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Optimizations.addDepotsToHybrid({
  optimization_problem_id: "YOUR_HYBRID_OPTIMIZATION_ID",
  target_date_string: "2027-01-15", // Replace with your plan date.
  timezone_offset_minutes: -300,
  reoptimize: true,
  new_depots: [{ address: "Depot address", lat: 33.9, lng: -83.3, is_depot: true }]
}).then(response => console.log(response.status))
  .catch(() => console.error("Unable to update hybrid depots"))
```

For the runnable example, set `ROUTE4ME_API_KEY` and put the same JSON request
in `ROUTE4ME_HYBRID_DEPOTS_JSON`, then explicitly run:

```text
node examples/Optimizations/add-hybrid-depots.js
```

Running the example changes the specified optimization. Importing it sends no
request. The API key is read from the environment, not a command argument.

The request follows the current [.NET hybrid-depot parameters](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/QueryTypes/HybridDepotParameters.cs)
and [Python optimization resource](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/optimization.py).
