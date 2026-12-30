# Team and member examples

These examples use the SDK's existing `TeamManagement` and `Members` methods.
Prefer the V5 team examples for new integrations. `Members` is deprecated in
this SDK since 1.0.24; the four legacy scripts demonstrate its existing V4
behavior for callers that still use it. No resource methods are added here.

Build the SDK using the repository's normal build instructions before running
an example. Set `ROUTE4ME_API_KEY` in your environment, then invoke one script
from the repository root. Scripts use promises, make one selected request,
and print only `Operation completed` or a generic failure message. They never
print user records, passwords, keys, or server error bodies. Importing a script
makes no request; its exported async function returns the SDK result.

## V5 team operations

| Command | Method | Additional environment inputs |
| --- | --- | --- |
| `node examples/TeamManagement/create-team-user.js` | `TeamManagement.create` | `ROUTE4ME_USER_JSON`, `ROUTE4ME_NEW_USER_PASSWORD` |
| `node examples/TeamManagement/get-team-user.js` | `TeamManagement.get` | `ROUTE4ME_MEMBER_ID` |
| `node examples/TeamManagement/list-team-users.js` | `TeamManagement.list` | None |
| `node examples/TeamManagement/update-team-user.js` | `TeamManagement.update` | `ROUTE4ME_MEMBER_ID`, `ROUTE4ME_USER_JSON` |
| `node examples/TeamManagement/delete-team-user.js` | `TeamManagement.delete` | `ROUTE4ME_MEMBER_ID` |
| `node examples/TeamManagement/bulk-create-team-users.js` | `TeamManagement.bulkInsert` | `ROUTE4ME_USERS_JSON`; optional `ROUTE4ME_CONFLICTS` |

Use your own positive integer member ID. Update and delete act only on that
ID; they never select the first user returned by a list operation.

For creation, `ROUTE4ME_USER_JSON` is a JSON object with
`member_first_name`, `member_last_name`, `member_email` and `member_type`, plus
`OWNER_MEMBER_ID` (a positive integer required for single creation only) and
the additional account-appropriate fields you need. The separate
`ROUTE4ME_NEW_USER_PASSWORD` becomes `new_password`. For an update, provide a
nonempty object. Read the user first and send back `vehicle_ids`, `facility_ids`
and `optimization_profile_id` because omitted values can be cleared. Field names
and false/zero values pass through unchanged. See the existing
[TeamManagement method documentation](../../src/resources/team-management.js).

For bulk creation, `ROUTE4ME_USERS_JSON` is a nonempty JSON array of complete
user objects. Each object includes the four creation fields above and its own
`new_password`. Keep this value in the environment, out of command arguments
and committed files. `ROUTE4ME_CONFLICTS` defaults to `fail`; `skip` and
`overwrite` are explicit alternatives. An existing email returns HTTP 406 for every conflicts setting.
The example submits the bulk operation once; it does not poll or claim the
background work has finished.

## Legacy V4 member operations

| Command | Method | Additional environment inputs |
| --- | --- | --- |
| `node examples/TeamManagement/create-member.js` | `Members.create` | `ROUTE4ME_USER_JSON`, `ROUTE4ME_NEW_USER_PASSWORD` |
| `node examples/TeamManagement/get-member.js` | `Members.get` | `ROUTE4ME_MEMBER_ID` |
| `node examples/TeamManagement/list-members.js` | `Members.list` | None |
| `node examples/TeamManagement/remove-member.js` | `Members.remove` | `ROUTE4ME_MEMBER_ID` |

Legacy creation uses the SDK's camelCase input names: `firstName`, `lastName`,
`email`, `type` and `dateOfBirth`. Supply a date-of-birth value accepted by your
existing integration; the legacy SDK converts it to text. The separate
password setting becomes `password`. Other legacy fields retain the SDK's
existing remapping. These examples do not migrate or change that behavior.
See [Members](../../src/resources/members.js) for its existing field names.

Create, update, bulk insert and delete change account data when explicitly
run. Supply the intended account and payload before invoking those scripts.

## Coverage of the grouped example request

The 19 rows in #184 contain repeated operations:

| Rows | Example |
| --- | --- |
| 1 | `create-member.js` (legacy) |
| 2 | `get-member.js` for the stated V4 operation; `get-team-user.js` for the cited V5 reference |
| 3, 5 | `list-members.js` (legacy) |
| 4 | `remove-member.js` (legacy) |
| 6, 10 | `create-team-user.js` |
| 7 | `get-member.js`: the cited .NET `GetUserById` requires `member_id`; it is not a distinct API-key-user listing |
| 8, 12, 18 | `list-team-users.js`; the cited V5 method uses `/api/v5.0/team/users` |
| 9, 19 | `update-team-user.js`, targeting `/team/users/{id}` |
| 11, 15 | `delete-team-user.js`, targeting `/team/users/{id}` |
| 13, 14 | `bulk-create-team-users.js` |
| 16, 17 | `get-team-user.js` |

The examples demonstrate the existing SDK operations, not new endpoint
implementations or live-provider certification. Account profile, registration
and permission-management workflows are outside this issue's operation list.
