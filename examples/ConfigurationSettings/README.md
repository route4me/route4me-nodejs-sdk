# Configuration settings

`client.ConfigurationSettings` manages member configuration keys through
`/api.v4/configuration-settings.php`.

| Method | HTTP request | Parameters |
| --- | --- | --- |
| `create(key, value, callback)` | POST | JSON body: `config_key`, `config_value` |
| `get(key, callback)` | GET | Query: `config_key` |
| `list(callback)` | GET | No key filter |
| `update(key, value, callback)` | PUT | JSON body: `config_key`, `config_value` |
| `remove(key, callback)` | DELETE | JSON body: `config_key` |

Keys and values are strings. Empty string values are preserved. Methods return
the complete API response, including `result`, `affected`, and any `data` entries.
A response whose `result` is not `OK` reports a `Route4MeApiError`. A response
without a string `result` reports a `Route4MeValidationError`.

Use callbacks with the default client:

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY)

client.ConfigurationSettings.get("example_key", (err, response) => {
  if (err) {
    console.error(err.message)
    return
  }
  console.log(response.data)
})
```

To use promises, construct the client with `{ promise: true }` and omit the
callback. The executable [configuration-settings.js](configuration-settings.js)
example accepts one operation per invocation. Set `ROUTE4ME_API_KEY`, then run
one of these commands from the repository root:

```text
node examples/ConfigurationSettings/configuration-settings.js list
node examples/ConfigurationSettings/configuration-settings.js get example_key
node examples/ConfigurationSettings/configuration-settings.js create example_key example_value
node examples/ConfigurationSettings/configuration-settings.js update example_key new_value
node examples/ConfigurationSettings/configuration-settings.js remove example_key
```

The create, update and remove commands change account settings. Importing the
example does not send requests.

The request contracts match the public
[Go configuration methods](https://github.com/route4me/route4me-go-sdk/blob/725323655d28f11dfdd58fa0ae76a93db9989994/users/users.go#L146)
and [.NET configuration methods](https://github.com/route4me/route4me-net-core/blob/084c583ffa66cc7d9266db81384e578a73caaf8a/route4me-csharp-sdk/Route4MeSDKLibrary/Route4MeManager.cs#L2210).
The Go `UpdateConfigEntry` operation uses PUT; the C `modify_config` helper
accepts an HTTP method and covers the same create, update and remove operations.

## Read a member's V5 settings

`listMemberSettings(options, callback)` reads the authenticated member's settings. Omit the options for all settings, or supply the `mcs` and `config_key` string filters. A promise-enabled client can use:

```javascript
const settings = await client.ConfigurationSettings.listMemberSettings({ config_key: "display" })
```

The method returns the complete JSON response and uses the configured V5 base URL. The account key is sent in the bearer header.
