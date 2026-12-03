# Hybrid optimization depots

`Optimizations.addDepotsToHybrid(data, callback)` adds depot addresses to an
existing hybrid optimization. Set `delete_old_depots: true` to replace its
existing depots. Omit that field or pass `false` to retain them.

The method posts JSON to `/api/change_hybrid_optimization_depot.php` on the
configured V4 host. It supports callbacks and promises and returns the complete
decoded response, including a `status: false` reply and any accompanying details.
It does not change the input object or create an optimization automatically.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Optimizations.addDepotsToHybrid({
  optimization_problem_id: "YOUR_HYBRID_OPTIMIZATION_ID",
  delete_old_depots: false,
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
