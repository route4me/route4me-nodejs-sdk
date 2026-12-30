# Installation

## Install

```shell
npm install route4me-nodejs-sdk
```

## Usage

Set `ROUTE4ME_API_KEY` in your environment before running these examples.
Each lists up to ten optimizations from your account.

```javascript
const Route4Me = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY)

client.Optimizations.list([], { limit: 10 }, (error, optimizations) => {
    if (error) {
        console.error("Could not list optimizations.")
        return
    }
    console.log(optimizations)
})
```

### Promisified version

#### Case 1: global Promise

Set `promise: true` to use the native Promise constructor.

```javascript
const Route4Me = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: true })

client.Optimizations.list([], { limit: 10 })
    .then(optimizations => console.log(optimizations))
    .catch(() => console.error("Could not list optimizations."))
```

#### Case 2: Custom promises library

To use Bluebird, install it in your application and pass its constructor to the SDK.

```shell
npm install bluebird
```

```javascript
const Bluebird = require("bluebird")
const Route4Me = require("route4me-nodejs-sdk")
const client = new Route4Me(process.env.ROUTE4ME_API_KEY, { promise: Bluebird })

client.Optimizations.list([], { limit: 10 })
    .then(optimizations => console.log(optimizations))
    .catch(() => console.error("Could not list optimizations."))
```
