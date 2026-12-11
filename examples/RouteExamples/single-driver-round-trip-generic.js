"use strict"

const run = require("../run-example")
const routeDate = require("./route-date")

// Creates the sample optimization. Run with no arguments.
async function createSingleDriverRoundTripGeneric(client, args = []) {
	if (args.length) throw new RangeError("This example takes no arguments.")

		const optParam = {			
			"addresses": [
            {
                "address" : "754 5th Ave New York, NY 10019",
                "alias"         : "Bergdorf Goodman",
                "is_depot"       : true,
                "lat"      : 40.7636197,
                "lng"     : -73.9744388,
                "time"          : 0
            },
            {
                "address" : "717 5th Ave New York, NY 10022",
                "alias"         : "Giorgio Armani",
                "lat"      : 40.7669692,
                "lng"     : -73.9693864,
                "time"          : 0
            },
            {
                "address" : "888 Madison Ave New York, NY 10014",
                "alias"         : "Ralph Lauren Women's and Home",
                "lat"      : 40.7715154,
                "lng"     : -73.9669241,
                "time"          : 0
            },
            {
                "address" : "1011 Madison Ave New York, NY 10075",
                "alias"         : "Yigal Azrou'l",
                "lat"      : 40.7772129,
                "lng"     : -73.9669,
                "time"          : 0
            },
            {
                "address" : "440 Columbus Ave New York, NY 10024",
                "alias"         : "Frank Stella Clothier",
                "lat"      : 40.7808364,
                "lng"     : -73.9732729,
                "time"          : 0
            },
            {
                "address" : "324 Columbus Ave #1 New York, NY 10023",
                "alias"         : "Liana",
                "lat"      : 40.7803123,
                "lng"     : -73.9793079,
                "time"          : 0
            },
            {
                "address" : "110 W End Ave New York, NY 10023",
                "alias"         : "Toga Bike Shop",
                "lat"      : 40.7753077,
                "lng"     : -73.9861529,
                "time"          : 0
            },
            {
                "address" : "555 W 57th St New York, NY 10019",
                "alias"         : "BMW of Manhattan",
                "lat"      : 40.7718005,
                "lng"     : -73.9897716,
                "time"          : 0
            },
            {
                "address" : "57 W 57th St New York, NY 10019",
                "alias"         : "Verizon Wireless",
                "lat"      : 40.7558695,
                "lng"     : -73.9862019,
                "time"          : 0
            }
			],
			"parameters": {
				"algorithm_type": 1,
                "route_name": "Single Driver Round Trip",
                "route_date": routeDate(1),
                "route_time": 60 * 60 * 7,
                "route_max_duration": 86400,
                "vehicle_capacity": 1,
				"vehicle_max_distance_mi": 10000,
                "optimize": "Distance",
                "distance_unit": "mi",
				"device_type": "web",
				"travel_mode": "Driving",
			}
		}

	return client.Routes.routeexamples_optiomization(optParam)
}

if (require.main === module) run(createSingleDriverRoundTripGeneric)
module.exports = createSingleDriverRoundTripGeneric
