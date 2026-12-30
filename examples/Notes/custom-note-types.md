# Custom note types

`Notes.createCustomType(data, callback)` creates an account custom note type.
`Notes.listCustomTypes(callback)` retrieves the account's custom note types.
Both support callbacks and promises and return the complete decoded API response,
including its `data` collection and any metadata.

These methods use `POST` and `GET /modules/api/v5.0/notes/custom-types` on the
default V5 host, with the API key in an `Authorization: Bearer` header. The
configured `baseUrl5` is respected. Existing `Notes.create` calls retain their
existing endpoint and authentication.

```javascript
const Route4Me = require("route4me-nodejs-sdk").Route4Me
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })
client.Notes.createCustomType({
  note_custom_type: "Language",
  note_custom_type_values: ["English", "French"],
  note_custom_field_type: 1
}).then(response => console.log(response.data))
  .catch(() => console.error("Unable to create custom note type"))
```

The name and values are required. `note_custom_field_type` is optional: 1 select,
2 text, 3 numeric, or 4 integer. The SDK sends the supplied JSON fields unchanged;
the API validates them.

Set `ROUTE4ME_API_KEY`, then explicitly run the listing example:

```text
node examples/Notes/custom-note-types.js list
```

To create a type, set `ROUTE4ME_CUSTOM_NOTE_TYPE_JSON` to the same JSON payload
shown above and run:

```text
node examples/Notes/custom-note-types.js create
```

The create command adds an account setting. Importing the example sends no
requests. Keep API keys in environment variables, not command arguments.

The current [Java V5 notes manager](https://github.com/route4me/route4me-java-sdk/blob/d6f1f41615321e592ec421671b29ddf943330351/src/main/java/com/route4me/sdk/services/notes/NotesManagerV5.java)
and [Python notes resource](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/notes.py)
use `/notes/custom-types`, replacing the `/custom-note-type` path shown in the
historical cURL examples. The [Python transport](https://github.com/route4me/route4me-python-sdk/blob/200aa4a649907a4799d42239f7c25a1d2e0c784a/route4me/api.py)
documents V5 Bearer authentication.
