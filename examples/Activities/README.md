# Activity feed examples

Set `ROUTE4ME_API_KEY` and run these commands from the repository root. Use a
member or route ID from your account.

| Operation | Command |
| --- | --- |
| Read the first ten account activities | `node examples/Activities/get-activities.js` |
| Read note-insert events across the account | `node examples/Activities/search-note-inserted-all.js` |
| Read on-time driver arrival events | `node examples/Activities/search-driver-arrived-ontime.js` |
| Read up to ten activities from the past seven calendar days | `node examples/Activities/get-last-activities.js` |
| Read ten activities for a member | `node examples/Activities/get-activities-by-member.js MEMBER_ID` |
| Read ten team activities for an existing route | `node examples/Activities/get-route-team-activities.js ROUTE_ID` |
| Read note-insert events for an existing route | `node examples/Activities/search-note-inserted.js ROUTE_ID` |
| Read route owner changes | `node examples/Activities/search-route-owner-changed.js ROUTE_ID` |
| Read destination insertions on a route | `node examples/Activities/search-destination-inseted.js ROUTE_ID` |
| Read destination deletions on a route | `node examples/Activities/search-destination-deleted.js ROUTE_ID` |
| Read destination departures on a route | `node examples/Activities/search-destination-marked-as-departed.js ROUTE_ID` |
| Read destination update events | `node examples/Activities/search-destination-updated.js` |
| Add a message to an existing route | `node examples/Activities/log-custom-activity.js ROUTE_ID "Message text"` |

The destination update search uses the SDK's `UpdateDestinations` activity type.
The account-wide search commands take no arguments. Each passes the event
type shown in its source to `ActivityFeed.getactivities_example` and prints
the returned feed. For an existing route, use a route-specific command and
supply its route ID.
The message command writes a `user_message` to the route you supply.
Each command waits for the request and prints the full response as JSON.
