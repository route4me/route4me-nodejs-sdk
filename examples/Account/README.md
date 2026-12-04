# Account operations

`client.Account` adds member capabilities, paginated users, account profiles,
mobile license records and webinar registration. Existing `Members` and
`TeamManagement` methods keep their behavior.

| Method | Request | Parameters |
| --- | --- | --- |
| `getCapabilities(callback)` | GET `/api/member/capabilities.php` | No additional parameters |
| `getUsers(options, callback)` | GET `/api/member/view_users.php` | Optional `limit`, `offset` query parameters |
| `getProfile(callback)` | GET `/api/v5.0/profile-api` | Relative to the V5 base URL, which includes `/modules` by default |
| `purchaseUserLicense(data, callback)` | POST `/api/member/user_license.php` | JSON purchase record; `device_id` also in query |
| `registerForWebinar(data, callback)` | POST `/actions/webinar_register.php` | JSON registration record |

`getUsers` accepts a callback without an options argument. Responses retain
their decoded JSON structure. All methods use callbacks with the default
client; construct the client with `{ promise: true }` to use promises.

The license record contains `member_id`, `session_guid`, `device_id`,
`device_type`, `subscription_name`, `token`, `payload`, and `format`. This
operation records a license purchased through a mobile application.

The webinar record contains `email_address`, `first_name`, `last_name`,
`phone_number`, `company_name`, `member_id`, and `webinar_date`.

This example reads the preferred units of the member identified by the API key.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Account.getProfile()
  .then(profile => console.log(profile.preferred_units))
  .catch(() => console.error("Unable to retrieve the account profile"))
```

Set `ROUTE4ME_API_KEY` and explicitly run one of the following examples from
the repository root. License and webinar operations additionally read their
JSON payload from `ROUTE4ME_REQUEST_JSON`. These two operations submit account
data; the other examples only retrieve data.

```text
node examples/Account/account.js capabilities
node examples/Account/account.js users
node examples/Account/account.js profile
node examples/Account/account.js owner-unit
node examples/Account/account.js license
node examples/Account/account.js webinar
```

Importing the example does not send requests. Profiles and user records can
contain API keys. The example displays selected fields or counts and does not
print purchase records, session credentials or raw provider errors.

The `owner-unit` command reads the profile's `root_member_id`, then calls
`Members.get(root_member_id)` and prints the owner's `preferred_units`.
Use this command when a sub-user's preference can differ from the account
owner's. It requires access to the owner record. Missing owner IDs, missing
units and request failures stop the lookup.

## Contract references

The public [.NET account manager](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Managers/AccountProfileManagerV5.cs)
and [endpoint constants](https://github.com/route4me/route4me-net-core/blob/8e08f8eb8253a8473cc7f340e1ea148041ed237a/route4me-csharp-sdk/Route4MeSDKLibrary/Consts.cs),
also reflected by [Python's account profile resource](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/account_profile.py),
use `/modules/api/v5.0/profile-api`. The historical `/account/profile` path is
not used here. The obsolete .NET preferred-unit accessor performs the two
requests shown in `owner-unit`.

The [Java member methods](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/users/UsersManager.java)
and [PHP member methods](https://github.com/route4me/route4me-php-sdk/blob/0c49a0a3d9e7a2e4dafb8b2607bfcc97fa61656c/src/Route4Me/Members/Member.php)
document JSON license and webinar payloads. Python's webinar method uses form
encoding; this resource follows the JSON contract used by PHP and Java.

The OA examples use `oa.route4me.com` and separate `x-auth-token`
authentication. They are not routed through this API-key resource.
