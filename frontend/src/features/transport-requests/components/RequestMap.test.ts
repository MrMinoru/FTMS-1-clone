import { describe, expect, test } from "vitest";
import {
  activeRouteLinePaint,
  fleetVehicleMarker,
  plannedRouteLinePaint,
  routeCasingPaint,
  trafficLayerId,
  tripRouteLayerOrder,
  validCoordinate,
  lockMapPreferenceKey,
  savedLockToggle,
} from "./RequestMap";

describe("active-trip route styling", () => {
  test("uses the same strong solid style and casing for both trip legs", () => {
    expect(plannedRouteLinePaint).toEqual(activeRouteLinePaint);
    expect(activeRouteLinePaint).toMatchObject({
      "line-color": "#263d73",
      "line-width": 6,
      "line-opacity": 0.96,
    });
    expect(plannedRouteLinePaint).not.toHaveProperty("line-dasharray");
    expect(activeRouteLinePaint).not.toHaveProperty("line-dasharray");
    expect(routeCasingPaint).toMatchObject({
      "line-width": 10,
      "line-opacity": 0.72,
    });
  });

  test("keeps every trip route layer in the top stack above traffic", () => {
    expect(tripRouteLayerOrder).toEqual([
      "request-planned-route-casing",
      "request-planned-route-line",
      "request-route-casing",
      "request-route-line",
    ]);
    expect(tripRouteLayerOrder).not.toContain(trafficLayerId);
  });
});

describe("emergency fleet marker", () => {
  test("keeps the vehicle marker clickable and adds emergency emphasis only when active", () => {
    const active = fleetVehicleMarker("SOS Vehicle", "live", "GNSS", {
      activatedAt: "2026-09-24T01:02:03Z",
    });
    const normal = fleetVehicleMarker("Normal Vehicle", "live", "GNSS", null);
    expect(active.tagName).toBe("BUTTON");
    expect(active).toHaveClass("request-map-marker--emergency");
    expect(active).toHaveAttribute("data-emergency", "SOS");
    expect(active.getAttribute("aria-label")).toContain("EMERGENCY ALERT");
    expect(active.getAttribute("title")).toContain("EMERGENCY SOS ACTIVE");

    // Emergency flashing strobe beacon and radar ripples
    const strobeBeacon = active.querySelector(".request-map-marker-emergency-beacon");
    expect(strobeBeacon).not.toBeNull();
    expect(strobeBeacon?.querySelector(".request-map-marker-emergency-strobe")).not.toBeNull();
    const waves = active.querySelectorAll(".request-map-marker-emergency-wave");
    expect(waves.length).toBe(2);

    // Icon wrap is present and rendered
    expect(active.querySelector(".request-map-marker-icon-wrap")).not.toBeNull();
    expect(active.querySelector(".request-map-vehicle-svg")).not.toBeNull();

    // Normal marker has no emergency elements
    expect(normal).not.toHaveClass("request-map-marker--emergency");
    expect(normal.querySelector(".request-map-marker-emergency-beacon")).toBeNull();
    expect(normal.querySelectorAll(".request-map-marker-emergency-wave").length).toBe(0);
    expect(normal.querySelector(".request-map-marker-icon-wrap")).not.toBeNull();
  });
});


describe("fleetVehicleMarker vehicle type alignment", () => {
  test("aligns marker icon to designated vehicle type", () => {
    const vanMarker = fleetVehicleMarker("Van 01", "live", "GNSS", null, "VAN");
    expect(vanMarker.getAttribute("data-vehicle-type")).toBe("van");
    const vanWrap = vanMarker.querySelector(".request-map-marker-icon-wrap");
    expect(vanWrap).not.toBeNull();
    expect(vanWrap?.innerHTML).toContain("M17 18h2");

    const busMarker = fleetVehicleMarker("Bus 01", "live", "GNSS", null, "SHUTTLE_BUS");
    expect(busMarker.getAttribute("data-vehicle-type")).toBe("shuttle_bus");
    const busWrap = busMarker.querySelector(".request-map-marker-icon-wrap");
    expect(busWrap?.innerHTML).toContain("M4 6a2");

    const truckMarker = fleetVehicleMarker("Truck 01", "live", "GNSS", null, "SERVICE_TRUCK");
    expect(truckMarker.getAttribute("data-vehicle-type")).toBe("service_truck");
    const truckWrap = truckMarker.querySelector(".request-map-marker-icon-wrap");
    expect(truckWrap?.innerHTML).toContain("M1 3h15v13H1z");

    const bikeMarker = fleetVehicleMarker("Bike 01", "live", "GNSS", null, "MOTORCYCLE");
    expect(bikeMarker.getAttribute("data-vehicle-type")).toBe("motorcycle");
    const bikeWrap = bikeMarker.querySelector(".request-map-marker-icon-wrap");
    expect(bikeWrap?.innerHTML).toContain('cx="18.5"');

    const defaultMarker = fleetVehicleMarker("Car 01", "live", "GNSS", null, "SEDAN");
    const defaultWrap = defaultMarker.querySelector(".request-map-marker-icon-wrap");
    expect(defaultWrap?.innerHTML).toContain("M19 17h2");
  });
});

describe("validCoordinate", () => {
  test("accepts valid latitude and longitude numbers and strings", () => {
    expect(validCoordinate(14.56, 121.03)).toEqual([121.03, 14.56]);
    expect(validCoordinate("14.563578", "121.030017")).toEqual([121.030017, 14.563578]);
  });

  test("rejects null, empty, zero-island, and out of range coordinates", () => {
    expect(validCoordinate(null, null)).toBeNull();
    expect(validCoordinate(undefined, undefined)).toBeNull();
    expect(validCoordinate("", "")).toBeNull();
    expect(validCoordinate(0, 0)).toBeNull();
    expect(validCoordinate(95, 121)).toBeNull();
    expect(validCoordinate(14, 200)).toBeNull();
  });
});

describe("lock map preference and toggle", () => {
  test("uses the designated key for transport requests map lock preference", () => {
    expect(lockMapPreferenceKey).toBe("ftms.transportRequests.lockMap");
  });

  test("savedLockToggle reads from localStorage correctly", () => {
    localStorage.clear();
    expect(savedLockToggle(lockMapPreferenceKey)).toBe(false);

    localStorage.setItem(lockMapPreferenceKey, "true");
    expect(savedLockToggle(lockMapPreferenceKey)).toBe(true);

    localStorage.setItem(lockMapPreferenceKey, "false");
    expect(savedLockToggle(lockMapPreferenceKey)).toBe(false);

    localStorage.setItem(lockMapPreferenceKey, "other_value");
    expect(savedLockToggle(lockMapPreferenceKey)).toBe(false);

    localStorage.clear();
  });
});
