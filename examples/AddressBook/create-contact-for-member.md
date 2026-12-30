# Create a legacy contact for an explicit member

`AddressBook.createForMember(memberId, data, callback?)` sends
`POST https://api.route4me.com/api.v4/address_book.php` with the same `member_id`
in the query and JSON body. The configured API key remains the `api_key` query
parameter. The method returns the complete contact JSON through the usual
callback or `{ promise: true }` interface and uses the existing
`AddressBook.AddressBook` response validation context.

Pass `memberId` as a nonnegative safe-integer number. Zero is transmitted as zero;
its acceptance and meaning are determined by the service. Unsafe numbers,
fractions and strings are rejected rather than rounded. The contact must be a
plain object without a custom `toJSON` function. If its own `member_id` is
defined, it must be the same numeric ID. Caller objects are not changed; the
method copies and JSON-encodes the contact before sending it. Fields must be
JSON-serializable; serialization failures are delivered through the same
callback or promise error interface.

The existing `AddressBook.create(data, callback?)` still sends its original JSON
body with no member query selector. V5 `AddressBookV5.addAddress` also retains
its existing path and behavior. This legacy variant does not establish that a
caller may create contacts for other accounts or bypass permissions.

Supply an intended member and contact, set `ROUTE4ME_API_KEY` in your environment,
then run from the repository root:

```powershell
$env:ROUTE4ME_MEMBER_ID = "12345"
$env:ROUTE4ME_CONTACT_JSON = '{"address_1":"YOUR_ADDRESS","cached_lat":0,"cached_lng":0,"address_alias":"YOUR_ALIAS"}'
node examples/AddressBook/create-contact-for-member.js
```

Replace the illustrative values with the member, address and coordinates you
intend to use. This command creates one contact. It does not discover members,
create prerequisite records or delete anything afterward. Importing the file
makes no request; its exported function accepts an environment object and
returns the complete result. Command-line failures print a short message without
request details or credentials.

The published legacy contract is demonstrated by the maintained
[cURL request](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/UseCase/CreateTerritoryAroundGeographicArea/add_contact_to_addressbook.bat),
[JSON payload](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/UseCase/CreateTerritoryAroundGeographicArea/add_contact_to_addressbook_data.json)
and [contact response](https://github.com/route4me/route4me-curl/blob/643121fcc1fec191296281da8d972f9c5e432346/UseCase/CreateTerritoryAroundGeographicArea/add_contact_to_addressbook_RESPONSE_1.json).
The request and body both supply the member ID, and the response contains it.
The script's clarification comment does not document permission semantics or
prove that both placements are always required. This method reproduces that
explicit request variant; it retains the SDK's TLS verification.
The current [Go AddForMember implementation](https://github.com/route4me/route4me-go-sdk/blob/995b274342b782e6696796fac95064f58d2c4715/addressbook/member_contact.go)
uses the same query/body placement.

The SDK marks the V4 AddressBook resource deprecated. This addition is limited
to the published legacy variant. Offline regressions use synthetic responses
and inspect actual request serialization; they do not establish live service
availability or account permissions.
