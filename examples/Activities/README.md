# Activity feed examples

Set `ROUTE4ME_API_KEY` and run these commands from the repository root. Use a
member or route ID from your account.

| Operation | Command |
| --- | --- |
| Read up to ten activities from the past seven calendar days | `node examples/Activities/get-last-activities.js` |
| Read ten activities for a member | `node examples/Activities/get-activities-by-member.js MEMBER_ID` |
| Read ten team activities for an existing route | `node examples/Activities/get-route-team-activities.js ROUTE_ID` |
| Read note-insert events for an existing route | `node examples/Activities/search-note-inserted.js ROUTE_ID` |
| Read destination update events | `node examples/Activities/search-destination-updated.js` |
| Add a message to an existing route | `node examples/Activities/log-custom-activity.js ROUTE_ID "Message text"` |

The destination search uses the SDK's `UpdateDestinations` activity type.
The message command writes a `user_message` to the route you supply.
Each command waits for the request and prints the full response as JSON.
