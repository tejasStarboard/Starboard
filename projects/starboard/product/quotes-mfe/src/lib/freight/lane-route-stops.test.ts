import { describe, expect, test } from "vite-plus/test"

import { createEmptyLane } from "@/lib/freight/lanes"
import { laneRouteStops } from "@/lib/freight/lane-route-stops"

describe("laneRouteStops", () => {
  test("keeps four ocean checkpoints when via ports are empty", () => {
    const stops = laneRouteStops({
      ...createEmptyLane("fcl"),
      origin: "Shanghai",
      destination: "Los Angeles",
    })

    expect(stops.map((stop) => [stop.role, stop.value])).toEqual([
      ["Origin", "Shanghai"],
      ["Origin via", ""],
      ["Destination via", ""],
      ["Destination", "Los Angeles"],
    ])
  })

  test("places via ports between origin and destination", () => {
    const stops = laneRouteStops({
      ...createEmptyLane("fcl"),
      origin: "Shanghai",
      originVia: "Singapore",
      destinationVia: "Busan",
      destination: "Los Angeles",
    })

    expect(stops.map((stop) => [stop.role, stop.value])).toEqual([
      ["Origin", "Shanghai"],
      ["Origin via", "Singapore"],
      ["Destination via", "Busan"],
      ["Destination", "Los Angeles"],
    ])
  })

  test("skips via ports on air and trucking lanes", () => {
    const air = laneRouteStops({
      ...createEmptyLane("air"),
      origin: "PVG",
      originVia: "SIN",
      destination: "LAX",
    })
    const trucking = laneRouteStops({
      ...createEmptyLane("ftl"),
      origin: "Chicago",
      destinationVia: "Detroit",
      destination: "Toronto",
    })

    expect(air.map((stop) => stop.role)).toEqual(["From", "To"])
    expect(trucking.map((stop) => stop.role)).toEqual(["Pickup", "Delivery"])
  })
})
