<a id="OptimizationProfiles" name="OptimizationProfiles"></a>

## OptimizationProfiles ℗

Optimization profiles

**Category**: OptimizationProfiles  
**Access**: private  
**See**: [https://route4me.io/docs/#create-an-optimization](https://route4me.io/docs/#create-an-optimization)  
**Since**: 1.2.0  

* [OptimizationProfiles](#OptimizationProfiles) ℗
    * [new OptimizationProfiles(requestManager)](#new_OptimizationProfiles_new)
    * [.list([callback])](#OptimizationProfiles+list)
    * [.create(profile, [callback])](#OptimizationProfiles+create)
    * [.save(data, [callback])](#OptimizationProfiles+save)
    * [.remove(data, [callback])](#OptimizationProfiles+remove)

<a id="new_OptimizationProfiles_new" name="new_OptimizationProfiles_new"></a>

### new OptimizationProfiles(requestManager)

Constructor

**Returns**: [<code>OptimizationProfiles</code>](#OptimizationProfiles) - - OptimizationProfiles facility  

| Param | Type | Description |
| --- | --- | --- |
| requestManager | <code>RequestManager</code> | Request Manager |

<a id="OptimizationProfiles+list" name="OptimizationProfiles+list"></a>

### optimizationProfiles.list([callback])

Get list of optimization profiles belong to the Route4Me account

**Since**: 1.2.0  

| Param | Type |
| --- | --- |
| [callback] | <code>OptimizationProfiles.ResponseMany</code> | 

<a id="OptimizationProfiles+save" name="OptimizationProfiles+save"></a>

### optimizationProfiles.save(data, [callback])

Save a OptimizationProfiles.

**Since**: 1.2.0  

| Param | Type | Description |
| --- | --- | --- |
| data | <code>object</code> | valid save data |
| data.items | <code>Array.&lt;object&gt;</code> | array of objects to save |
| data.items.guid | <code>string</code> | GUID |
| data.items.id | <code>string</code> | ID |
| data.items.parts | <code>Array.&lt;object&gt;</code> | aray of parts |
| data.items.parts.guid | <code>string</code> | GUID |
| data.items.parts.data | <code>object</code> | data |
| [callback] | <code>OptimizationProfiles.ResponseSave</code> |  |

<a id="OptimizationProfiles+remove" name="OptimizationProfiles+remove"></a>

### optimizationProfiles.remove(data, [callback])

Delete the whole profiles identified by `data.items`.

**Since**: 1.2.0  

| Param | Type | Description |
| --- | --- | --- |
| data | <code>object</code> | valid remove data |
| data.items | <code>Array.&lt;object&gt;</code> | array of objects to remove |
| data.items.id | <code>string</code> | ID |
| [callback] | <code>OptimizationProfiles.ResponseRemove</code> |  |

<a id="OptimizationProfiles+create" name="OptimizationProfiles+create"></a>

### optimizationProfiles.create(profile, [callback])

Create one profile with `POST https://wh.route4me.com/modules/api/v5.0/optimization-profiles`.
The API key is sent in the bearer header. The configured `baseUrl5` is honored.

Pass the profile settings as a flat object with a non-empty `profile_name` string.
Optional fields, including `is_default`, `optimization_type`, `route_end_mode`, and
`avoid_tolls`, are sent as supplied. The input is not changed, and the complete JSON
response is returned. Both callbacks and promise mode are supported.

```javascript
const result = await client.OptimizationProfiles.create({
    profile_name: "Morning deliveries",
    is_default: false,
    optimization_type: "multi",
    route_end_mode: "rt",
    avoid_tolls: true
})
```

The exported example in `code-examples/optimization-profile-create.js` accepts an
explicit client and profile object and does nothing when imported. The existing
`save(data)` method continues to save the `items`/`parts` entity structure through
`/save-entities`.

## Single-profile records

`getById(profileId)`, `updateById(profileId, profile)`, and `removeById(profileId)` retrieve, update, and delete a single profile. Each accepts an optional callback as its final argument. The methods use the V5 bearer header and return the full API reply.

```javascript
const profile = await client.OptimizationProfiles.getById(profileId)
await client.OptimizationProfiles.updateById(profileId, { profile_name: "Morning deliveries" })
```

`updateById` requires `profile_name`. Omitted settings keep their current values.
`removeById` leaves the default profile in place even when it returns `{status: true}`.
`remove(data)` deletes whole profiles.
