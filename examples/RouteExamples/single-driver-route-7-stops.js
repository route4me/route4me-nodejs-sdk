"use strict"

const run = require("../run-example")
const routeDate = require("./route-date")

// Creates the sample optimization for the supplied member. Usage: MEMBER_ID
async function createSingleDriverRoute7Stops(client, args = []) {
	const memberId = Number(args[0])
	if (args.length !== 1 || typeof args[0] !== "string" || !/^\d+$/.test(args[0])
		|| !Number.isSafeInteger(memberId) || memberId < 1) {
		throw new RangeError("Supply one positive integer member ID.")
	}

		const optParam = {			
			"addresses": [
                { 
                "address" : "128 Woodland Dr, Stafford, VA 22556",
                "is_depot" : true, 
                "alias" : "HQ",
                "lat" : 38.5022586,
                "lng" : -77.5402276
                },
                { 
                "address" : "2232 Aquia Dr, Stafford, VA 22554",
                "lat" : 38.4613311,
                "lng" : -77.3733942,
                "is_depot" : false,
                "alias" : "1",
                "time_window_start" : 32400,
                "time_window_end" : 82800
                },
                { 
                "address" : "94 The Vance Way, Fredericksburg, VA 22405",
                "lat" : 38.343827,
                "lng" : -77.358127,
                "is_depot" : false,
                "alias" : "2",
                "time_window_start" : 32400,
                "time_window_end" : 82800
                },
                { 
                "address" : "3 Edgewood Circle, Fredericksburg, VA 22405",
                "lat" : 38.3560299,
                "lng" : -77.44275,
                "is_depot" : false,
                "alias" : "3",
                "time_window_start" : 32400,
                "time_window_end" : 82800
                },
                { 
                "address" :  "609 Jett St, Fredericksburg, VA 22405",
                "lat" : 38.321677,
                "lng" : -77.434507,
                "is_depot" : false,
                "alias" : "4",
                "time_window_start" : 39600,
                "time_window_end" : 82800
                },
                { 
                "address" :  "1120 Potomac Ave, Fredericksburg, VA 22405",
                "lat" : 38.3115498,
                "lng" : -77.4349647,
                "alias" : "5",
                "time_window_start" : 39600,
                "time_window_end" : 82800
                },
                { 
                "address" :  "10809 Stacy Run, Fredericksburg, VA 22408",
                "lat" : 38.258764,
                "lng" : -77.425318,
                "alias" : "6",
                "time_window_start" : 39600,
                "time_window_end" : 82800
                }
			],
			"parameters": {
				"algorithm_type": 1,
                "route_name": "Test for equal sequences Single Driver Route 7 Stops",
                "disable_optimization": false,
                "member_id": memberId,
                "route_date": routeDate(1),
                "route_time": 60 * 60 * 7,
                "route_max_duration": 24 * 3600,
                "travel_mode": "Driving",
                "vehicle_capacity": 1,
				"vehicle_max_distance_mi": 10000,
                "rt": false,
                "optimize": "Distance",
                "distance_unit": "mi",
				"device_type": "web"
			}
		}

	return client.Routes.routeexamples_optiomization(optParam)
}

if (require.main === module) run(createSingleDriverRoute7Stops)
module.exports = createSingleDriverRoute7Stops
