# Account operations

`client.Account` adds member capabilities, user searches and account profiles. Existing `Members` and
`TeamManagement` methods keep their behavior.

| Method | Request | Parameters |
| --- | --- | --- |
| `getCapabilities(callback)` | GET `/api/member/capabilities.php` | No additional parameters |
| `getUsers(options, callback)` | GET `/api/member/view_users.php` | Optional `query` text filter |
| `getProfile(callback)` | GET `/api/v5.0/profile-api` | Relative to the V5 base URL, which includes `/modules` by default |

`getUsers` accepts a callback without an options argument. Responses retain
their decoded JSON structure. All methods use callbacks with the default
client; construct the client with `{ promise: true }` to use promises.

This example reads the preferred units of the member identified by the API key.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Account.getProfile()
  .then(profile => console.log(profile.preferred_units))
  .catch(() => console.error("Unable to retrieve the account profile"))
```

Set `ROUTE4ME_API_KEY` and explicitly run one of the following examples from
the repository root.

```text
node examples/Account/account.js capabilities
node examples/Account/account.js users
node examples/Account/account.js profile
node examples/Account/account.js owner-unit
```

Importing the example does not send requests. Profiles and user records can
contain API keys. The example displays selected fields or counts and does not
print raw provider errors.

The `owner-unit` command reads the profile's `root_member_id`, then calls
`Members.get(root_member_id)` and prints the owner's `preferred_units`.
Use this command when a sub-user's preference can differ from the account
owner's. Use an owner or administrator key. Other users receive HTTP 400. Missing owner IDs, missing
units and request failures stop the lookup.

## Contract references

The public [.NET account manager](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/AccountProfileManagerV5.cs)
and [endpoint constants](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Consts.cs),
also reflected by [Python's account profile resource](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/account_profile.py),
use `/modules/api/v5.0/profile-api`. The historical `/account/profile` path is
not used here. The obsolete .NET preferred-unit accessor performs the two
requests shown in `owner-unit`.
