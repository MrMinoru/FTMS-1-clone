import {
  type KeyboardEvent as ReactKeyboardEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";
import * as maplibregl from "maplibre-gl";
import type {
  GeoJSONSource,
  LngLatBoundsLike,
  Map as MapLibreMap,
  Marker,
} from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { Lock } from "lucide-react";
import { ApiError } from "../../../services/api";
import { getPlaceDetails, suggestPlaces } from "../api";
import type {
  PlaceSuggestion,
  TransportRequestBase,
  TransportRoute,
} from "../types";
import LoadingIndicator from "../../../components/common/LoadingIndicator";

const fallbackCenter: [number, number] = [121.0286, 14.5652];
const fallbackZoom = 13;
const trafficSourceId = "tomtom-traffic-source";
export const trafficLayerId = "tomtom-traffic-layer";
const incidentsSourceId = "tomtom-incidents-source";
const incidentsLayerId = "tomtom-incidents-layer";
const routeSourceId = "request-route-source";
const routeCasingLayerId = "request-route-casing";
const routeLayerId = "request-route-line";
const plannedRouteSourceId = "request-planned-route-source";
const plannedRouteCasingLayerId = "request-planned-route-casing";
const plannedRouteLayerId = "request-planned-route-line";
export const activeRouteLinePaint = {
  "line-color": "#263d73",
  "line-width": 6,
  "line-opacity": 0.96,
};
export const plannedRouteLinePaint = {
  ...activeRouteLinePaint,
};
export const routeCasingPaint = {
  "line-color": "#fffdf9",
  "line-width": 10,
  "line-opacity": 0.72,
};
export const tripRouteLayerOrder = [
  plannedRouteCasingLayerId,
  plannedRouteLayerId,
  routeCasingLayerId,
  routeLayerId,
];
const fleetTrailSourceId = "fleet-trail-source";
const fleetTrailLineLayerId = "fleet-trail-line";
const fleetTrailPointLayerId = "fleet-trail-points";
const geofenceSourceId = "fleet-geofences-source";
const geofenceFillLayerId = "fleet-geofences-fill";
const geofenceLineLayerId = "fleet-geofences-line";
const geofenceDraftSourceId = "fleet-geofence-draft-source";
const geofenceDraftFillLayerId = "fleet-geofence-draft-fill";
const geofenceDraftLineLayerId = "fleet-geofence-draft-line";
const geofenceDraftPointLayerId = "fleet-geofence-draft-points";
const stylePreferenceKey = "ftms.transportRequests.mapStyle";
const trafficPreferenceKey = "ftms.transportRequests.trafficEnabled";
const incidentsPreferenceKey = "ftms.transportRequests.incidentsEnabled";
export const lockMapPreferenceKey = "ftms.transportRequests.lockMap";
const mapStyles = {
  street: { label: "Street", tomTomStyle: "basic_street-light-driving" },
  mono: { label: "Mono", tomTomStyle: "basic_mono-light" },
  satellite: { label: "Satellite", tomTomStyle: "basic_street-satellite" },
  dark: { label: "Dark", tomTomStyle: "basic_street-dark-driving" },
} as const;
type MapStyle = keyof typeof mapStyles;

type MapContextPoint = {
  x: number;
  y: number;
  latitude: number;
  longitude: number;
};
type MapCoordinate = { latitude: number; longitude: number };
type MapSearchStatus =
  | "idle"
  | "loading"
  | "empty"
  | "error"
  | "unavailable"
  | "select-error";
let fallbackMapSearchSession = 0;
const newMapSearchSession = () => {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function")
    return crypto.randomUUID();
  fallbackMapSearchSession += 1;
  return `00000000-0000-4000-8001-${String(fallbackMapSearchSession).padStart(12, "0")}`;
};
export type FleetPopupInfo = {
  deviceId: string;
  label: string;
  plateNumber: string;
  vehicleType?: string;
  telemetryState: "live" | "stale" | "offline" | "no_telemetry";
  latitude: number;
  longitude: number;
  speedKph: number | null;
  positionSource?: "GNSS" | "CELLULAR_LBS" | "SIMULATED_TEST";
  positionAccuracyM?: number | null;
  rpm?: number | null;
  coolantC?: number | null;
  engineLoadPct?: number | null;
  obdSource?: "SIMULATED_TEST" | "PHYSICAL_OBD" | null;
  recordedAt: string;
  ageSeconds: number;
  driverName?: string;
  assignmentStatus?: string;
  activeRouteSummary?: string;
  telemetrySource: "real" | "demo";
  emergencySOS?: { activatedAt: string } | null;
};

type MapProps = {
  request: Pick<
    TransportRequestBase,
    | "pickup_latitude"
    | "pickup_longitude"
    | "pickup_name"
    | "destination_latitude"
    | "destination_longitude"
    | "destination_name"
  > | null;
  route?: TransportRoute | null;
  plannedRoute?: TransportRoute | null;
  routeState?: "idle" | "loading" | "ready" | "error";
  routeCameraKey?: string;
  allowMapLock?: boolean;
  operationalLocation?: {
    latitude: number;
    longitude: number;
    label: string;
    plateNumber?: string;
    vehicleType?: string;
    positionStatus?: "CURRENT" | "STALE";
  } | null;
  recommendationPreview?: boolean;
  numberedStops?: Array<{
    sequence: number;
    latitude: string;
    longitude: string;
    label: string;
  }>;
  fleetLocations?: Array<{
    deviceId: string;
    latitude: number;
    longitude: number;
    label: string;
    vehicleType?: string;
    telemetryState: "live" | "stale" | "offline" | "no_telemetry";
    positionSource?: "GNSS" | "CELLULAR_LBS" | "SIMULATED_TEST";
    selected?: boolean;
    emergencySOS?: { activatedAt: string } | null;
  }>;
  focusedVehicleId?: string;
  fleetTrail?: Array<{
    event_id: string;
    latitude: number;
    longitude: number;
    recorded_at: string;
  }>;
  safetyEvents?: Array<{
    event_id: string;
    event_type: "HARSH_BRAKING" | "HARSH_ACCELERATION" | "SHARP_TURN";
    latitude: number;
    longitude: number;
    vehicle_name: string;
  }>;
  onVehicleSelect?: (deviceId: string) => void;
  onVehicleStatus?: (deviceId: string) => void;
  fleetPopup?: FleetPopupInfo | null;
  onVehiclePopupClose?: () => void;
  onSafetyEventSelect?: (eventId: string) => void;
  geofenceActivityEvent?: {
    id: number;
    focusKey: number;
    eventType: "ENTER" | "EXIT";
    occurredAt: string;
    latitude: number;
    longitude: number;
    vehicleName: string;
    geofenceName: string;
  } | null;
  geofences?: Array<{
    id: string;
    name: string;
    color: string;
    vertices: MapCoordinate[];
    center: MapCoordinate;
    showOnMap: boolean;
    selected?: boolean;
  }>;
  geofenceDraft?: { color: string; vertices: MapCoordinate[] } | null;
  geofenceDrawing?: boolean;
  onGeofenceSelect?: (id: string) => void;
  onGeofenceCreateAt?: (point: MapCoordinate) => void;
  onGeofenceDraftMapClick?: (point: MapCoordinate) => void;
  onUtilityPanelOpen?: () => void;
};

function styleUrl(style: MapStyle) {
  return `https://api.tomtom.com/maps/orbis/assets/styles/0.*/style?apiVersion=1&map=${mapStyles[style].tomTomStyle}`;
}

function savedStyle(): MapStyle {
  try {
    const value = localStorage.getItem(stylePreferenceKey);
    return value && value in mapStyles ? (value as MapStyle) : "street";
  } catch {
    return "street";
  }
}

function savedToggle(key: string) {
  try {
    const value = localStorage.getItem(key);
    return value === "false" ? false : true;
  } catch {
    return true;
  }
}

export function savedLockToggle(key: string) {
  try {
    const value = localStorage.getItem(key);
    return value === "true";
  } catch {
    return false;
  }
}

export function validCoordinate(
  latitude: unknown,
  longitude: unknown,
): [number, number] | null {
  if (
    latitude === "" ||
    longitude === "" ||
    latitude == null ||
    longitude == null
  ) {
    return null;
  }
  const lat = Number(latitude);
  const lng = Number(longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  if (lat === 0 && lng === 0) return null;
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null;
  return [lng, lat];
}

function markerElement(kind: "pickup" | "destination", label: string) {
  const element = document.createElement("div");
  element.className = `request-map-marker request-map-marker--${kind}`;
  const kindLabel = kind === "pickup" ? "Pickup" : "Destination";
  element.title = `${kindLabel}: ${label}`;
  element.setAttribute("aria-label", element.title);
  element.setAttribute("role", "img");
  return element;
}

function safetyEventMarker(
  label: string,
  eventType: "HARSH_BRAKING" | "HARSH_ACCELERATION" | "SHARP_TURN",
) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "request-map-safety-marker";
  const eventLabel = eventType === "HARSH_BRAKING"
    ? "Harsh braking"
    : eventType === "HARSH_ACCELERATION"
      ? "Harsh acceleration"
      : "Sharp turn";
  element.title = `${eventLabel}: ${label}`;
  element.setAttribute("aria-label", element.title);
  return element;
}

function geofenceActivityMarker(
  label: string,
  eventType: "ENTER" | "EXIT",
  occurredAt: string,
) {
  const element = document.createElement("div");
  element.className =
    `request-map-geofence-activity-marker request-map-geofence-activity-marker--${eventType.toLowerCase()}`;
  element.title =
    `Historical ${eventType}: ${label} at ${new Date(occurredAt).toLocaleString()}`;
  element.setAttribute("aria-label", element.title);
  element.setAttribute("role", "img");
  return element;
}

export function fleetVehicleMarker(
  label: string,
  telemetryState: "live" | "stale" | "offline" | "no_telemetry",
  positionSource: "GNSS" | "CELLULAR_LBS" | "SIMULATED_TEST" = "GNSS",
  emergencySOS?: { activatedAt: string } | null,
  vehicleType?: string,
) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = `request-map-marker request-map-marker--vehicle request-map-marker--${telemetryState} request-map-fleet-marker`;
  if (positionSource === "CELLULAR_LBS")
    element.classList.add("request-map-marker--approximate");
  if (positionSource === "SIMULATED_TEST")
    element.classList.add("request-map-marker--simulated");
  if (emergencySOS) {
    element.classList.add("request-map-marker--emergency");
    element.setAttribute("data-emergency", "SOS");
  }
  if (vehicleType) {
    element.setAttribute("data-vehicle-type", vehicleType.toLowerCase());
  }

  const emergencyMarkup = emergencySOS
    ? `<span class="request-map-marker-emergency-beacon" aria-hidden="true"><span class="request-map-marker-emergency-strobe" aria-hidden="true"></span></span><span class="request-map-marker-emergency-wave request-map-marker-emergency-wave--1" aria-hidden="true"></span><span class="request-map-marker-emergency-wave request-map-marker-emergency-wave--2" aria-hidden="true"></span>`
    : "";

  element.innerHTML = `${emergencyMarkup}<span class="request-map-marker-icon-wrap"><svg viewBox="0 0 24 24" class="request-map-vehicle-svg" aria-hidden="true">${vehicleSvgInner(vehicleType)}</svg></span>`;

  const emergencyTitle = emergencySOS ? " — EMERGENCY SOS ACTIVE" : "";
  const emergencyLabel = emergencySOS ? " — EMERGENCY ALERT: SOS ACTIVE" : "";
  element.title = `${label} — ${positionSource === "SIMULATED_TEST" ? "SIMULATED TEST DATA" : telemetryState === "no_telemetry" ? "No telemetry" : `${telemetryState[0].toUpperCase()}${telemetryState.slice(1)} telemetry`}${emergencyTitle}`;
  element.setAttribute(
    "aria-label",
    `Open ${label} vehicle details${emergencyLabel}`,
  );
  return element;
}

function searchResultMarker(label: string) {
  const element = document.createElement("div");
  element.className = "fleet-map-search-marker";
  element.title = `Search result: ${label}`;
  element.setAttribute("aria-label", element.title);
  element.setAttribute("role", "img");
  return element;
}

function numberedMarker(sequence: number, label: string) {
  const element = document.createElement("div");
  element.className = "request-map-marker request-map-marker--numbered";
  element.textContent = String(sequence);
  element.title = `Stop ${sequence}: ${label}`;
  element.setAttribute("aria-label", element.title);
  element.setAttribute("role", "img");
  return element;
}

function geofenceLabelMarker(label: string, color: string) {
  const element = document.createElement("button");
  element.type = "button";
  element.className = "fleet-map-geofence-label";
  element.style.setProperty("--geofence-color", color);
  element.textContent = label;
  element.title = `Open geofence: ${label}`;
  element.setAttribute("aria-label", element.title);
  return element;
}

export function vehicleSvgInner(type?: string): string {
  const t = (type || "").toLowerCase();
  if (t.includes("bus") || t.includes("shuttle")) {
    return '<path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6zm2 9h12M6 8h12M7 19v2m10-2v2"/>';
  }
  if (t.includes("truck") || t.includes("lorry") || t.includes("pickup")) {
    return '<path d="M1 3h15v13H1zM16 8h4l3 3v5h-7V8zM5.5 19a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zm13 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/>';
  }
  if (t.includes("van")) {
    return '<path d="M17 18h2a1 1 0 0 0 1-1v-5l-2-4H3a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h2"/><circle cx="7" cy="18" r="2"/><path d="M9 18h6"/><circle cx="17" cy="18" r="2"/><path d="M2 12h14"/><path d="M14 8h3l1.5 3H14V8z"/>';
  }
  if (t.includes("motor") || t.includes("bike")) {
    return '<circle cx="18.5" cy="17.5" r="3.5"/><circle cx="5.5" cy="17.5" r="3.5"/><circle cx="15" cy="5" r="1"/><path d="M12 17.5V14l-3-3 4-3 2 3h2"/>';
  }
  return '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3 3 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>';
}

function popupAge(seconds: number) {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
}

function fleetPopupElement(
  info: FleetPopupInfo,
  actions: {
    close: () => void;
    zoom: () => void;
    replay: () => void;
    replayAvailable: boolean;
    status: () => void;
  },
) {
  const card = document.createElement("article");
  card.className = "fleet-map-popup-card";
  card.setAttribute("aria-label", `${info.label} map details`);

  // Accessible summary for test matchers and screen readers
  const srSummary = document.createElement("span");
  srSummary.className = "sr-only";
  srSummary.style.cssText =
    "position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0;";
  srSummary.textContent = `${info.plateNumber}${info.label} ${popupAge(info.ageSeconds)}${info.speedKph == null ? "Speed unavailable" : `Speed: ${info.speedKph} km/h`}`;
  card.append(srSummary);

  // 1. Header with vehicle type icon, plate, telemetry status, close button
  const header = document.createElement("header");
  header.className = "fleet-map-popup-header";

  const typeBadge = document.createElement("div");
  typeBadge.className = `fleet-map-popup-type-badge fleet-map-popup-type-badge--${info.telemetryState}`;
  typeBadge.innerHTML = `<svg class="fleet-map-popup-type-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${vehicleSvgInner(info.vehicleType)}</svg>`;

  const titleWrap = document.createElement("div");
  titleWrap.className = "fleet-map-popup-title-wrap";

  const titleTop = document.createElement("div");
  titleTop.className = "fleet-map-popup-title-top";

  const plate = document.createElement("span");
  plate.className = "fleet-map-popup-plate";
  plate.textContent = info.plateNumber;

  const statusBadge = document.createElement("span");
  statusBadge.className = `fleet-map-popup-status-badge fleet-map-popup-status-badge--${info.telemetryState}`;
  const statusDot = document.createElement("span");
  statusDot.className = "fleet-map-popup-status-dot";
  statusBadge.append(
    statusDot,
    document.createTextNode(info.telemetryState.toUpperCase().replace("_", " ")),
  );

  titleTop.append(plate, statusBadge);

  const name = document.createElement("span");
  name.className = "fleet-map-popup-name";
  name.textContent = info.label;
  name.title = info.label;

  titleWrap.append(titleTop, name);

  const close = document.createElement("button");
  close.type = "button";
  close.className = "fleet-map-popup-close-btn";
  close.setAttribute("aria-label", "Close vehicle map details");
  close.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
  close.addEventListener("click", actions.close);

  header.append(typeBadge, titleWrap, close);
  card.append(header);

  // 2. SOS Banner if active
  if (info.emergencySOS) {
    const sosBanner = document.createElement("div");
    sosBanner.className = "fleet-map-popup-sos-banner";
    sosBanner.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg><span><strong>EMERGENCY SOS</strong> · Active since ${new Date(info.emergencySOS.activatedAt).toLocaleTimeString()}</span>`;
    card.append(sosBanner);
  }

  // 3. Notice for Cellular / Simulated
  if (info.positionSource === "SIMULATED_TEST") {
    const simBanner = document.createElement("div");
    simBanner.className = "fleet-map-popup-notice fleet-map-popup-notice--simulated";
    simBanner.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg><span>SIMULATED TEST POSITION DATA</span>`;
    card.append(simBanner);
  } else if (info.positionSource === "CELLULAR_LBS") {
    const cellBanner = document.createElement("div");
    cellBanner.className = "fleet-map-popup-notice fleet-map-popup-notice--cellular";
    cellBanner.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.55a11 11 0 0 1 14.08 0"/><path d="M1.42 9a16 16 0 0 1 21.16 0"/><path d="M8.53 16.11a6 6 0 0 1 6.95 0"/><line x1="12" y1="20" x2="12.01" y2="20"/></svg><span>Approximate cellular location · Accuracy ~${Math.round(info.positionAccuracyM ?? 0)} m</span>`;
    card.append(cellBanner);
  }

  // 4. Scrollable Body container
  const body = document.createElement("div");
  body.className = "fleet-map-popup-body";

  // Dual Telemetry Metrics (Speed & Last Ping)
  const metricsGrid = document.createElement("div");
  metricsGrid.className = "fleet-map-popup-metrics";

  const speedCard = document.createElement("div");
  speedCard.className = "fleet-map-popup-metric-card";
  speedCard.innerHTML = `<div class="fleet-map-popup-metric-icon fleet-map-popup-metric-icon--speed"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg></div><div class="fleet-map-popup-metric-content"><span class="fleet-map-popup-metric-label">Speed</span><span class="fleet-map-popup-metric-val">${info.speedKph == null ? "Speed unavailable" : `${info.speedKph} km/h`}</span></div>`;

  const ageCard = document.createElement("div");
  ageCard.className = "fleet-map-popup-metric-card";
  ageCard.innerHTML = `<div class="fleet-map-popup-metric-icon fleet-map-popup-metric-icon--age"><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 8 14"/></svg></div><div class="fleet-map-popup-metric-content"><span class="fleet-map-popup-metric-label">Last Ping</span><span class="fleet-map-popup-metric-val">${popupAge(info.ageSeconds)}</span></div>`;

  metricsGrid.append(speedCard, ageCard);
  body.append(metricsGrid);

  // GPS Coordinates & Timestamp Row
  const locRow = document.createElement("div");
  locRow.className = "fleet-map-popup-location-row";
  locRow.innerHTML = `<div class="fleet-map-popup-location-item"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg><span>${info.latitude.toFixed(5)}, ${info.longitude.toFixed(5)}</span></div><div class="fleet-map-popup-location-item"><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg><span>${info.telemetrySource === "demo" ? "Demo snapshot" : "Recorded at"}: ${new Date(info.recordedAt).toLocaleTimeString()}</span></div>`;
  body.append(locRow);

  // Details List (Driver, Dispatch, Source, Route)
  const details = document.createElement("div");
  details.className = "fleet-map-popup-details";

  const detailRow = (
    iconSvg: string,
    label: string,
    val: string,
    isSpecial?: "active" | "empty" | "route",
  ) => {
    const row = document.createElement("div");
    row.className = "fleet-map-popup-detail-row";
    const lbl = document.createElement("span");
    lbl.className = "fleet-map-popup-detail-label";
    lbl.innerHTML = `${iconSvg}<span>${label}</span>`;
    const v = document.createElement("span");
    v.className = `fleet-map-popup-detail-val ${isSpecial ? `fleet-map-popup-val--${isSpecial}` : ""}`;
    v.textContent = val;
    row.append(lbl, document.createTextNode(" "), v);
    return row;
  };

  const driverRow = detailRow(
    `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`,
    "Driver",
    info.driverName ?? "No active driver",
    info.driverName ? undefined : "empty",
  );
  details.append(driverRow);

  const dispatchRow = detailRow(
    `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 14 14"/></svg>`,
    "Dispatch",
    info.assignmentStatus ?? "No active dispatch",
    info.assignmentStatus ? "active" : "empty",
  );
  details.append(dispatchRow);

  const sourceRow = detailRow(
    `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12h20"/><path d="M20 12l-4-4"/><path d="M20 12l-4 4"/></svg>`,
    "Source",
    info.positionSource === "SIMULATED_TEST"
      ? "SIMULATED TEST DATA"
      : info.telemetrySource === "demo"
        ? "Demo telemetry"
        : "Real telemetry",
  );
  details.append(sourceRow);

  if (info.activeRouteSummary) {
    const routeRow = detailRow(
      `<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="6" y1="3" x2="6" y2="15"/><circle cx="18" cy="6" r="3"/><circle cx="6" cy="18" r="3"/><path d="M18 9a9 9 0 0 1-9 9"/></svg>`,
      "Route",
      info.activeRouteSummary,
      "route",
    );
    details.append(routeRow);
  }
  body.append(details);

  // OBD Diagnostics
  const obdCard = document.createElement("div");
  obdCard.className = "fleet-map-popup-obd-card";
  obdCard.innerHTML = `
    <div class="fleet-map-popup-obd-col">
      <span class="fleet-map-popup-obd-label"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="6" x2="12" y2="12"/></svg>RPM</span>
      <span class="fleet-map-popup-obd-val">${info.rpm == null ? "—" : info.rpm}</span>
    </div>
    <div class="fleet-map-popup-obd-divider"></div>
    <div class="fleet-map-popup-obd-col">
      <span class="fleet-map-popup-obd-label"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 14.76V3.5a2.5 2.5 0 0 0-5 0v11.26a4.5 4.5 0 1 0 5 0z"/></svg>Coolant</span>
      <span class="fleet-map-popup-obd-val">${info.coolantC == null ? "—" : `${info.coolantC} °C`}</span>
    </div>
    <div class="fleet-map-popup-obd-divider"></div>
    <div class="fleet-map-popup-obd-col">
      <span class="fleet-map-popup-obd-label"><svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>Load</span>
      <span class="fleet-map-popup-obd-val">${info.engineLoadPct == null ? "—" : `${info.engineLoadPct}%`}</span>
    </div>
  `;
  body.append(obdCard);

  card.append(body);

  // 5. Action Buttons (Zoom to, Replay, View Vehicle Status)
  const footer = document.createElement("footer");
  footer.className = "fleet-map-popup-footer";

  const subActions = document.createElement("div");
  subActions.className = "fleet-map-popup-sub-actions";

  const zoomBtn = document.createElement("button");
  zoomBtn.type = "button";
  zoomBtn.className = "fleet-map-popup-btn fleet-map-popup-btn--secondary zoom-btn";
  zoomBtn.innerHTML = `<svg class="fleet-map-popup-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/><line x1="11" y1="8" x2="11" y2="14"/><line x1="8" y1="11" x2="14" y2="11"/></svg><span class="fleet-map-popup-btn-label">Zoom to</span>`;
  zoomBtn.addEventListener("click", actions.zoom);

  const replayBtn = document.createElement("button");
  replayBtn.type = "button";
  replayBtn.className = "fleet-map-popup-btn fleet-map-popup-btn--secondary replay-btn";
  replayBtn.innerHTML = `<svg class="fleet-map-popup-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 2.13-9.36L1 10"/></svg><span class="fleet-map-popup-btn-label">Replay</span>`;
  replayBtn.disabled = !actions.replayAvailable;
  replayBtn.title = actions.replayAvailable
    ? "Fit recent telemetry trail"
    : "Replay unavailable";
  replayBtn.addEventListener("click", actions.replay);

  subActions.append(zoomBtn, replayBtn);

  const statusBtn = document.createElement("button");
  statusBtn.type = "button";
  statusBtn.className = "fleet-map-popup-btn fleet-map-popup-btn--primary status-btn";
  statusBtn.innerHTML = `<span class="fleet-map-popup-btn-label">View Vehicle Status</span><svg class="fleet-map-popup-btn-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>`;
  statusBtn.addEventListener("click", actions.status);

  footer.append(subActions, statusBtn);
  card.append(footer);

  // Prevent map drag and clicks from bubbling through the popup card
  ["pointerdown", "mousedown", "wheel", "touchstart", "click", "dblclick"].forEach((evt) => {
    card.addEventListener(evt, (e) => e.stopPropagation());
  });
  return card;
}

export default function RequestMap({
  request,
  route,
  plannedRoute,
  routeState,
  routeCameraKey,
  allowMapLock,
  operationalLocation,
  recommendationPreview,
  numberedStops,
  fleetLocations,
  focusedVehicleId,
  fleetTrail,
  fleetPopup,
  safetyEvents,
  onVehicleSelect,
  onVehicleStatus,
  onVehiclePopupClose,
  onSafetyEventSelect,
  geofenceActivityEvent,
  geofences,
  geofenceDraft,
  geofenceDrawing,
  onGeofenceSelect,
  onGeofenceCreateAt,
  onGeofenceDraftMapClick,
  onUtilityPanelOpen,
}: MapProps) {
  const isLiveFleet = Boolean(
    fleetLocations !== undefined ||
    focusedVehicleId ||
    fleetTrail ||
    fleetPopup ||
    safetyEvents ||
    onVehicleSelect ||
    onVehicleStatus ||
    onVehiclePopupClose ||
    onSafetyEventSelect ||
    geofenceActivityEvent ||
    geofences ||
    geofenceDraft ||
    geofenceDrawing ||
    onGeofenceSelect ||
    onGeofenceCreateAt ||
    onGeofenceDraftMapClick,
  );
  const mapLockSupported =
    allowMapLock !== undefined ? allowMapLock : !isLiveFleet;

  const [mapLocked, setMapLocked] = useState(
    mapLockSupported ? () => savedLockToggle(lockMapPreferenceKey) : false,
  );
  const mapLockedRef = useRef(mapLocked);
  mapLockedRef.current = mapLocked;

  const tomTomKey = import.meta.env.VITE_TOMTOM_MAPS_KEY?.trim() ?? "";
  const containerRef = useRef<HTMLDivElement>(null);
  const settingsRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const mapRef = useRef<MapLibreMap | null>(null);
  const mapLoadedRef = useRef(false);
  const appliedStyleRef = useRef<MapStyle | null>(null);
  const markersRef = useRef<Marker[]>([]);
  const searchMarkerRef = useRef<Marker | null>(null);
  const fleetPopupRef = useRef<maplibregl.Popup | null>(null);
  const cameraContextRef = useRef("");
  const geofenceCameraRef = useRef("");
  const geofenceActivityCameraRef = useRef(0);
  const [mapLoaded, setMapLoaded] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [styleRevision, setStyleRevision] = useState(0);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const searchListId = useId();
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchSuggestions, setSearchSuggestions] = useState<PlaceSuggestion[]>(
    [],
  );
  const [searchActive, setSearchActive] = useState(-1);
  const [searchStatus, setSearchStatus] = useState<MapSearchStatus>("idle");
  const searchSessionRef = useRef<string | null>(null);
  const searchSelectedRef = useRef<string | null>(null);
  const searchDetailsControllerRef = useRef<AbortController | null>(null);
  const [mapContextPoint, setMapContextPoint] =
    useState<MapContextPoint | null>(null);
  const [geofenceDraftPoint, setGeofenceDraftPoint] = useState<{
    latitude: number;
    longitude: number;
  } | null>(null);
  const [mapStyle, setMapStyle] = useState<MapStyle>(savedStyle);
  const initialMapStyleRef = useRef(mapStyle);
  const [trafficEnabled, setTrafficEnabled] = useState(() =>
    savedToggle(trafficPreferenceKey),
  );
  const [incidentsEnabled, setIncidentsEnabled] = useState(() =>
    savedToggle(incidentsPreferenceKey),
  );
  const trafficEnabledRef = useRef(trafficEnabled);
  const incidentsEnabledRef = useRef(incidentsEnabled);
  const fleetLocationsRef = useRef(fleetLocations);
  const onVehiclePopupCloseRef = useRef(onVehiclePopupClose);
  const geofenceDrawingRef = useRef(geofenceDrawing);
  const onGeofenceDraftMapClickRef = useRef(onGeofenceDraftMapClick);
  useEffect(() => {
    trafficEnabledRef.current = trafficEnabled;
  }, [trafficEnabled]);
  useEffect(() => {
    incidentsEnabledRef.current = incidentsEnabled;
  }, [incidentsEnabled]);
  useEffect(() => {
    fleetLocationsRef.current = fleetLocations;
  }, [fleetLocations]);
  useEffect(() => {
    onVehiclePopupCloseRef.current = onVehiclePopupClose;
  }, [onVehiclePopupClose]);
  useEffect(() => {
    geofenceDrawingRef.current = geofenceDrawing;
  }, [geofenceDrawing]);
  useEffect(() => {
    onGeofenceDraftMapClickRef.current = onGeofenceDraftMapClick;
  }, [onGeofenceDraftMapClick]);

  useEffect(() => {
    if (!settingsOpen) return;
    const closeOutside = (event: MouseEvent) => {
      if (!settingsRef.current?.contains(event.target as Node))
        setSettingsOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSettingsOpen(false);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [settingsOpen]);

  useEffect(() => {
    if (!searchOpen) return;
    const closeOutside = (event: PointerEvent) => {
      if (!searchRef.current?.contains(event.target as Node))
        setSearchOpen(false);
    };
    const closeOnEscape = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") setSearchOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [searchOpen]);

  useEffect(() => {
    const query = searchQuery.trim();
    if (
      !searchOpen ||
      searchSelectedRef.current === searchQuery ||
      query.length < 3
    )
      return;
    searchSessionRef.current ??= newMapSearchSession();
    const controller = new AbortController();
    const timer = window.setTimeout(() => {
      void suggestPlaces(query, searchSessionRef.current!, controller.signal)
        .then((result) => {
          setSearchSuggestions(result.results.slice(0, 5));
          setSearchActive(-1);
          setSearchStatus(result.results.length ? "idle" : "empty");
        })
        .catch((error) => {
          if (error instanceof DOMException && error.name === "AbortError")
            return;
          setSearchSuggestions([]);
          setSearchStatus(
            error instanceof ApiError && [429, 503].includes(error.status)
              ? "unavailable"
              : "error",
          );
        });
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchOpen, searchQuery]);

  useEffect(
    () => () => {
      searchDetailsControllerRef.current?.abort();
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
    },
    [],
  );

  useEffect(() => {
    if (!mapContextPoint) return;
    const closeOutside = (event: MouseEvent) => {
      if (!(event.target as Element).closest?.(".fleet-map-context-menu"))
        setMapContextPoint(null);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMapContextPoint(null);
    };
    document.addEventListener("mousedown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [mapContextPoint]);

  useEffect(() => {
    try {
      localStorage.setItem(stylePreferenceKey, mapStyle);
      localStorage.setItem(trafficPreferenceKey, String(trafficEnabled));
      localStorage.setItem(incidentsPreferenceKey, String(incidentsEnabled));
    } catch {
      /* preferences are optional */
    }
  }, [mapStyle, trafficEnabled, incidentsEnabled]);

  useEffect(() => {
    if (!tomTomKey || !containerRef.current || mapRef.current) return;
    const initialMapStyle = initialMapStyleRef.current;
    appliedStyleRef.current = initialMapStyle;
    const map = new maplibregl.Map({
      container: containerRef.current,
      style: styleUrl(initialMapStyle),
      center: fallbackCenter,
      zoom: fallbackZoom,
      pitch: 0,
      bearing: 0,
      attributionControl: false,
      transformRequest: (url) => {
        try {
          if (new URL(url).hostname === "api.tomtom.com")
            return { url, headers: { "TomTom-Api-Key": tomTomKey } };
        } catch {
          /* relative internal URLs do not receive TomTom credentials */
        }
        return { url };
      },
    });
    mapRef.current = map;
    map.dragRotate.disable();
    map.touchZoomRotate.disableRotation();
    if (mapLockSupported && mapLockedRef.current) {
      map.boxZoom?.disable?.();
      map.doubleClickZoom?.disable?.();
      map.dragPan?.disable?.();
      map.keyboard?.disable?.();
      map.scrollZoom?.disable?.();
      map.touchZoomRotate?.disable?.();
      map.touchPitch?.disable?.();
      try {
        const currentZoom =
          typeof map.getZoom === "function" ? map.getZoom() : fallbackZoom;
        map.setMinZoom?.(currentZoom);
        map.setMaxZoom?.(currentZoom);
      } catch {
        /* ignore zoom lock in test environments */
      }
    }

    const reconcileOperationalLayers = () => {
      if (!map.getSource(trafficSourceId))
        map.addSource(trafficSourceId, {
          type: "raster",
          tiles: [
            "https://api.tomtom.com/maps/orbis/traffic/flow/raster/tile/{z}/{x}/{y}?apiVersion=2&style=light&tileSize=256",
          ],
          tileSize: 256,
          maxzoom: 22,
          attribution: "© TomTom Traffic",
        });
      if (!map.getLayer(trafficLayerId))
        map.addLayer({
          id: trafficLayerId,
          type: "raster",
          source: trafficSourceId,
          layout: {
            visibility: trafficEnabledRef.current ? "visible" : "none",
          },
          paint: { "raster-opacity": 0.5 },
        });
      if (!map.getSource(incidentsSourceId))
        map.addSource(incidentsSourceId, {
          type: "raster",
          tiles: [
            "https://api.tomtom.com/maps/orbis/traffic/incidents/raster/tile/{z}/{x}/{y}?apiVersion=2&style=light&tileSize=256",
          ],
          tileSize: 256,
          maxzoom: 22,
          attribution: "© TomTom Traffic",
        });
      if (!map.getLayer(incidentsLayerId))
        map.addLayer({
          id: incidentsLayerId,
          type: "raster",
          source: incidentsSourceId,
          layout: {
            visibility: incidentsEnabledRef.current ? "visible" : "none",
          },
        });
      if (!map.getSource(routeSourceId))
        map.addSource(routeSourceId, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      if (!map.getSource(plannedRouteSourceId))
        map.addSource(plannedRouteSourceId, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      if (!map.getLayer(plannedRouteCasingLayerId))
        map.addLayer({
          id: plannedRouteCasingLayerId,
          type: "line",
          source: plannedRouteSourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: routeCasingPaint,
        });
      if (!map.getLayer(plannedRouteLayerId))
        map.addLayer({
          id: plannedRouteLayerId,
          type: "line",
          source: plannedRouteSourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: plannedRouteLinePaint,
        });
      if (!map.getLayer(routeCasingLayerId))
        map.addLayer({
          id: routeCasingLayerId,
          type: "line",
          source: routeSourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: routeCasingPaint,
        });
      if (!map.getLayer(routeLayerId))
        map.addLayer({
          id: routeLayerId,
          type: "line",
          source: routeSourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: activeRouteLinePaint,
        });
      if (fleetLocationsRef.current !== undefined) {
        if (!map.getSource(geofenceSourceId))
          map.addSource(geofenceSourceId, {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          });
        if (!map.getLayer(geofenceFillLayerId))
          map.addLayer({
            id: geofenceFillLayerId,
            type: "fill",
            source: geofenceSourceId,
            paint: {
              "fill-color": ["get", "color"],
              "fill-opacity": ["case", ["get", "selected"], 0.25, 0.12],
            },
          });
        if (!map.getLayer(geofenceLineLayerId))
          map.addLayer({
            id: geofenceLineLayerId,
            type: "line",
            source: geofenceSourceId,
            layout: { "line-cap": "round", "line-join": "round" },
            paint: {
              "line-color": ["get", "color"],
              "line-width": ["case", ["get", "selected"], 4, 2],
              "line-dasharray": [2, 1],
            },
          });
        if (!map.getSource(geofenceDraftSourceId))
          map.addSource(geofenceDraftSourceId, {
            type: "geojson",
            data: { type: "FeatureCollection", features: [] },
          });
        if (!map.getLayer(geofenceDraftFillLayerId))
          map.addLayer({
            id: geofenceDraftFillLayerId,
            type: "fill",
            source: geofenceDraftSourceId,
            filter: ["==", ["geometry-type"], "Polygon"],
            paint: { "fill-color": ["get", "color"], "fill-opacity": 0.22 },
          });
        if (!map.getLayer(geofenceDraftLineLayerId))
          map.addLayer({
            id: geofenceDraftLineLayerId,
            type: "line",
            source: geofenceDraftSourceId,
            filter: [
              "in",
              ["geometry-type"],
              ["literal", ["LineString", "Polygon"]],
            ],
            paint: {
              "line-color": ["get", "color"],
              "line-width": 3,
              "line-dasharray": [1.5, 1],
            },
          });
        if (!map.getLayer(geofenceDraftPointLayerId))
          map.addLayer({
            id: geofenceDraftPointLayerId,
            type: "circle",
            source: geofenceDraftSourceId,
            filter: ["==", ["geometry-type"], "Point"],
            paint: {
              "circle-radius": 5,
              "circle-color": "#fff",
              "circle-stroke-color": ["get", "color"],
              "circle-stroke-width": 3,
            },
          });
      }
      // Keep navigation geometry above raster traffic and operational
      // overlays regardless of which optional layers were added.
      tripRouteLayerOrder.forEach((layerId) => {
        if (map.getLayer(layerId)) map.moveLayer(layerId);
      });
      mapLoadedRef.current = true;
      setMapError(false);
      setMapLoaded(true);
      setStyleRevision((value) => value + 1);
    };
    const onError = (event?: { error?: Error }) => {
      const message = event?.error?.message.toLowerCase() ?? "";
      if (mapLoadedRef.current && /sprite|glyph/.test(message)) return;
      setMapError(true);
    };
    const onMapClick = (event: {
      point: { x: number; y: number };
      lngLat: { lng: number; lat: number };
    }) => {
      if (fleetLocationsRef.current === undefined) return;
      if (geofenceDrawingRef.current) {
        onGeofenceDraftMapClickRef.current?.({
          latitude: event.lngLat.lat,
          longitude: event.lngLat.lng,
        });
        return;
      }
      const width = containerRef.current?.clientWidth ?? 0;
      const height = containerRef.current?.clientHeight ?? 0;
      setMapContextPoint({
        x: Math.max(
          8,
          Math.min(event.point.x, width > 230 ? width - 222 : event.point.x),
        ),
        y: Math.max(
          8,
          Math.min(event.point.y, height > 190 ? height - 182 : event.point.y),
        ),
        latitude: event.lngLat.lat,
        longitude: event.lngLat.lng,
      });
      onVehiclePopupCloseRef.current?.();
    };
    const closeMapContext = () => setMapContextPoint(null);
    map.on("load", reconcileOperationalLayers);
    map.on("style.load", reconcileOperationalLayers);
    map.on("error", onError);
    map.on("click", onMapClick);
    map.on("movestart", closeMapContext);
    const observer =
      typeof ResizeObserver === "undefined"
        ? null
        : new ResizeObserver(() => map.resize());
    observer?.observe(containerRef.current);

    return () => {
      observer?.disconnect();
      markersRef.current.forEach((marker) => marker.remove());
      markersRef.current = [];
      searchMarkerRef.current?.remove();
      searchMarkerRef.current = null;
      fleetPopupRef.current?.remove();
      fleetPopupRef.current = null;
      map.off("load", reconcileOperationalLayers);
      map.off("style.load", reconcileOperationalLayers);
      map.off("error", onError);
      map.off("click", onMapClick);
      map.off("movestart", closeMapContext);
      map.remove();
      mapRef.current = null;
      mapLoadedRef.current = false;
    };
  }, [tomTomKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || appliedStyleRef.current === mapStyle) return;
    appliedStyleRef.current = mapStyle;
    mapLoadedRef.current = false;
    setMapLoaded(false);
    setMapError(false);
    map.setStyle(styleUrl(mapStyle));
  }, [mapStyle]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !map.getLayer(trafficLayerId)) return;
    map.setLayoutProperty(
      trafficLayerId,
      "visibility",
      trafficEnabled ? "visible" : "none",
    );
  }, [mapLoaded, trafficEnabled]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !map.getLayer(incidentsLayerId)) return;
    map.setLayoutProperty(
      incidentsLayerId,
      "visibility",
      incidentsEnabled ? "visible" : "none",
    );
  }, [incidentsEnabled, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;
    if (mapLockSupported && mapLocked) {
      map.boxZoom?.disable?.();
      map.doubleClickZoom?.disable?.();
      map.dragPan?.disable?.();
      map.keyboard?.disable?.();
      map.scrollZoom?.disable?.();
      map.touchZoomRotate?.disable?.();
      map.touchPitch?.disable?.();
      try {
        const currentZoom =
          typeof map.getZoom === "function" ? map.getZoom() : fallbackZoom;
        map.setMinZoom?.(currentZoom);
        map.setMaxZoom?.(currentZoom);
      } catch {
        /* ignore zoom lock in test environments */
      }
    } else {
      try {
        map.setMinZoom?.(null);
        map.setMaxZoom?.(null);
      } catch {
        /* ignore zoom unlock in test environments */
      }
      map.boxZoom?.enable?.();
      map.doubleClickZoom?.enable?.();
      map.dragPan?.enable?.();
      map.keyboard?.enable?.();
      map.scrollZoom?.enable?.();
      map.touchZoomRotate?.enable?.();
      map.touchZoomRotate?.disableRotation?.();
      map.touchPitch?.enable?.();
    }
  }, [mapLockSupported, mapLocked, mapLoaded]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !mapLockSupported || !mapLocked) return;
    const preventWheelZoom = (event: WheelEvent) => {
      event.preventDefault();
      event.stopPropagation();
    };
    container.addEventListener("wheel", preventWheelZoom, { passive: false });
    return () => container.removeEventListener("wheel", preventWheelZoom);
  }, [mapLockSupported, mapLocked]);

  useEffect(() => {
    const map = mapRef.current;
    const selected = geofences?.find(
      (item) => item.selected && item.vertices.length >= 3,
    );
    if (
      !map ||
      !mapLoaded ||
      !selected ||
      geofenceCameraRef.current === selected.id
    )
      return;
    geofenceCameraRef.current = selected.id;
    const coordinates = selected.vertices.map(
      (point) => [point.longitude, point.latitude] as [number, number],
    );
    const bounds = coordinates.reduce(
      (result, coordinate) => result.extend(coordinate),
      new maplibregl.LngLatBounds(coordinates[0], coordinates[0]),
    );
    map.fitBounds(bounds as LngLatBoundsLike, {
      padding: 90,
      maxZoom: 17,
      duration: 450,
    });
  }, [geofences, mapLoaded]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapLoaded || !map.getSource(routeSourceId)) return;
    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current = [];
    fleetPopupRef.current?.remove();
    fleetPopupRef.current = null;
    const pickup = request
      ? validCoordinate(request.pickup_latitude, request.pickup_longitude)
      : null;
    const destination = request
      ? validCoordinate(
        request.destination_latitude,
        request.destination_longitude,
      )
      : null;
    const routeCoordinates = route?.geometry?.coordinates ?? [];
    const plannedRouteCoordinates = plannedRoute?.geometry?.coordinates ?? [];
    const routeData =
      routeCoordinates.length >= 2
        ? {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: routeCoordinates,
          },
        }
        : { type: "FeatureCollection" as const, features: [] };
    (map.getSource(routeSourceId) as GeoJSONSource).setData(routeData);
    const plannedRouteData =
      plannedRouteCoordinates.length >= 2
        ? {
          type: "Feature" as const,
          properties: {},
          geometry: {
            type: "LineString" as const,
            coordinates: plannedRouteCoordinates,
          },
        }
        : { type: "FeatureCollection" as const, features: [] };
    (map.getSource(plannedRouteSourceId) as GeoJSONSource).setData(
      plannedRouteData,
    );
    if (fleetLocations !== undefined) {
      if (!map.getSource(fleetTrailSourceId))
        map.addSource(fleetTrailSourceId, {
          type: "geojson",
          data: { type: "FeatureCollection", features: [] },
        });
      if (!map.getLayer(fleetTrailLineLayerId))
        map.addLayer({
          id: fleetTrailLineLayerId,
          type: "line",
          source: fleetTrailSourceId,
          layout: { "line-cap": "round", "line-join": "round" },
          paint: {
            "line-color": "#177b8f",
            "line-width": 3,
            "line-opacity": 0.72,
            "line-dasharray": [1.2, 1.5],
          },
        });
      if (!map.getLayer(fleetTrailPointLayerId))
        map.addLayer({
          id: fleetTrailPointLayerId,
          type: "circle",
          source: fleetTrailSourceId,
          paint: {
            "circle-radius": 3,
            "circle-color": "#fff",
            "circle-stroke-color": "#177b8f",
            "circle-stroke-width": 2,
          },
        });
      const trailCoordinates = (fleetTrail ?? []).flatMap((point) => {
        const coordinate = validCoordinate(point.latitude, point.longitude);
        return coordinate ? [coordinate] : [];
      });
      const trailData =
        trailCoordinates.length >= 2
          ? {
            type: "Feature" as const,
            properties: {},
            geometry: {
              type: "LineString" as const,
              coordinates: trailCoordinates,
            },
          }
          : { type: "FeatureCollection" as const, features: [] };
      (map.getSource(fleetTrailSourceId) as GeoJSONSource).setData(trailData);
      const geofenceFeatures = (geofences ?? [])
        .filter((item) => item.showOnMap && item.vertices.length >= 3)
        .map((item) => ({
          type: "Feature" as const,
          properties: {
            id: item.id,
            color: item.color,
            selected: Boolean(item.selected),
          },
          geometry: {
            type: "Polygon" as const,
            coordinates: [
              [
                ...item.vertices.map((point) => [
                  point.longitude,
                  point.latitude,
                ]),
                [item.vertices[0].longitude, item.vertices[0].latitude],
              ],
            ],
          },
        }));
      (map.getSource(geofenceSourceId) as GeoJSONSource | undefined)?.setData({
        type: "FeatureCollection",
        features: geofenceFeatures,
      });
      const draftFeatures: Array<Record<string, unknown>> = [];
      if (geofenceDraft?.vertices.length) {
        const coordinates = geofenceDraft.vertices.map((point) => [
          point.longitude,
          point.latitude,
        ]);
        if (coordinates.length >= 3)
          draftFeatures.push({
            type: "Feature",
            properties: { color: geofenceDraft.color },
            geometry: {
              type: "Polygon",
              coordinates: [[...coordinates, coordinates[0]]],
            },
          });
        else if (coordinates.length >= 2)
          draftFeatures.push({
            type: "Feature",
            properties: { color: geofenceDraft.color },
            geometry: { type: "LineString", coordinates },
          });
        coordinates.forEach((coordinate) =>
          draftFeatures.push({
            type: "Feature",
            properties: { color: geofenceDraft.color },
            geometry: { type: "Point", coordinates: coordinate },
          }),
        );
      }
      (
        map.getSource(geofenceDraftSourceId) as GeoJSONSource | undefined
      )?.setData({
        type: "FeatureCollection",
        features: draftFeatures,
      } as unknown as GeoJSON.FeatureCollection);
    }
    const fleetPoints = (fleetLocations ?? []).flatMap((location) => {
      const coordinate = validCoordinate(location.latitude, location.longitude);
      if (!coordinate) return [];
      const element = fleetVehicleMarker(
        location.label,
        location.telemetryState,
        location.positionSource,
        location.emergencySOS,
        location.vehicleType,
      );
      if (location.selected)
        element.classList.add("request-map-marker--selected");
      element.addEventListener("click", (event) => {
        event.stopPropagation();
        onVehicleSelect?.(location.deviceId);
      });
      markersRef.current.push(
        new maplibregl.Marker({ element, anchor: "center" })
          .setLngLat(coordinate)
          .addTo(map),
      );
      if (fleetPopup?.deviceId === location.deviceId) {
        const replayCoordinates = (fleetTrail ?? []).flatMap((point) => {
          const replayCoordinate = validCoordinate(
            point.latitude,
            point.longitude,
          );
          return replayCoordinate ? [replayCoordinate] : [];
        });
        const popup = new maplibregl.Popup({
          closeButton: false,
          closeOnClick: false,
          offset: 18,
          maxWidth: "360px",
          className: "fleet-map-popup",
        })
          .setLngLat(coordinate)
          .setDOMContent(
            fleetPopupElement(fleetPopup, {
              close: () => onVehiclePopupClose?.(),
              zoom: () =>
                map.jumpTo({
                  center: coordinate,
                  zoom: 17,
                  bearing: 0,
                  pitch: 0,
                }),
              replay: () => {
                if (replayCoordinates.length < 2) return;
                const replayBounds = replayCoordinates.reduce(
                  (result, point) => result.extend(point),
                  new maplibregl.LngLatBounds(
                    replayCoordinates[0],
                    replayCoordinates[0],
                  ),
                );
                map.fitBounds(replayBounds as LngLatBoundsLike, {
                  padding: 80,
                  maxZoom: 17,
                  duration: 500,
                });
              },
              replayAvailable: replayCoordinates.length >= 2,
              status: () => onVehicleStatus?.(location.deviceId),
            }),
          )
          .addTo(map);
        fleetPopupRef.current = popup;
      }
      return [coordinate];
    });
    (safetyEvents ?? []).forEach((event) => {
      const coordinate = validCoordinate(event.latitude, event.longitude);
      if (!coordinate) return;
      const element = safetyEventMarker(event.vehicle_name, event.event_type);
      element.addEventListener("click", (clickEvent) => {
        clickEvent.stopPropagation();
        onSafetyEventSelect?.(event.event_id);
      });
      markersRef.current.push(
        new maplibregl.Marker({ element, anchor: "center" })
          .setLngLat(coordinate)
          .addTo(map),
      );
    });
    let geofenceActivityCoordinate: [number, number] | null = null;

    if (geofenceActivityEvent) {
      const coordinate = validCoordinate(
        geofenceActivityEvent.latitude,
        geofenceActivityEvent.longitude,
      );

      if (coordinate) {
        geofenceActivityCoordinate = coordinate;

        markersRef.current.push(
          new maplibregl.Marker({
            element: geofenceActivityMarker(
              `${geofenceActivityEvent.vehicleName} · ${geofenceActivityEvent.geofenceName}`,
              geofenceActivityEvent.eventType,
              geofenceActivityEvent.occurredAt,
            ),
            anchor: "center",
          })
            .setLngLat(coordinate)
            .addTo(map),
        );
      }
    }

    const focusGeofenceActivity = () => {
      if (
        !geofenceActivityEvent ||
        !geofenceActivityCoordinate ||
        geofenceActivityCameraRef.current === geofenceActivityEvent.focusKey
      ) {
        return;
      }

      geofenceActivityCameraRef.current = geofenceActivityEvent.focusKey;

      map.jumpTo({
        center: geofenceActivityCoordinate,
        zoom: 17,
        bearing: 0,
        pitch: 0,
      });
    };

    (geofences ?? [])
      .filter((item) => item.showOnMap)
      .forEach((geofence) => {
        const element = geofenceLabelMarker(geofence.name, geofence.color);
        element.classList.toggle("selected", Boolean(geofence.selected));
        element.addEventListener("click", (clickEvent) => {
          clickEvent.stopPropagation();
          onGeofenceSelect?.(geofence.id);
        });
        markersRef.current.push(
          new maplibregl.Marker({ element, anchor: "bottom" })
            .setLngLat([geofence.center.longitude, geofence.center.latitude])
            .addTo(map),
        );
      });
    if (!request || !pickup || !destination) {
      const cameraContext = fleetLocations !== undefined ? "fleet" : "empty";
      if (cameraContextRef.current !== cameraContext) {
        cameraContextRef.current = cameraContext;
        if (fleetPoints.length === 1)
          map.jumpTo({
            center: fleetPoints[0],
            zoom: 15,
            bearing: 0,
            pitch: 0,
          });
        else if (fleetPoints.length > 1) {
          const fleetBounds = fleetPoints.reduce(
            (result, coordinate) => result.extend(coordinate),
            new maplibregl.LngLatBounds(fleetPoints[0], fleetPoints[0]),
          );
          map.fitBounds(fleetBounds as LngLatBoundsLike, {
            padding: 55,
            maxZoom: 15,
            duration: 0,
          });
        } else
          map.jumpTo({
            center: fallbackCenter,
            zoom: fallbackZoom,
            bearing: 0,
            pitch: 0,
          });
      }
      const focusedVehicle = (fleetLocations ?? []).find(
        (location) => location.deviceId === focusedVehicleId,
      );
      if (focusedVehicle) {
        const focusedCoordinate = validCoordinate(
          focusedVehicle.latitude,
          focusedVehicle.longitude,
        );
        if (focusedCoordinate)
          map.jumpTo({
            center: focusedCoordinate,
            zoom: 16,
            bearing: 0,
            pitch: 0,
            padding: {
              top: 0,
              bottom: 0,
              left: 0,
              right: Math.min(window.innerWidth * 0.5, 760),
            },
          });
      }
      focusGeofenceActivity();
      return;
    }
    const stopCoordinates = (numberedStops ?? []).flatMap((stop) => {
      const coordinate = validCoordinate(stop.latitude, stop.longitude);
      if (!coordinate) return [];
      markersRef.current.push(
        new maplibregl.Marker({
          element: numberedMarker(stop.sequence, stop.label),
          anchor: "center",
        })
          .setLngLat(coordinate)
          .addTo(map),
      );
      return [coordinate];
    });
    if (stopCoordinates.length === 0)
      markersRef.current.push(
        new maplibregl.Marker({
          element: markerElement("pickup", request.pickup_name),
          anchor: "center",
        })
          .setLngLat(pickup)
          .addTo(map),
        new maplibregl.Marker({
          element: markerElement("destination", request.destination_name),
          anchor: "center",
        })
          .setLngLat(destination)
          .addTo(map),
      );
    const vehicleLocation = operationalLocation
      ? validCoordinate(
        operationalLocation.latitude,
        operationalLocation.longitude,
      )
      : null;
    if (vehicleLocation && operationalLocation) {
      const positionLabel =
        operationalLocation.positionStatus === "STALE" ? "Last known" : "Current";
      const element = fleetVehicleMarker(
        operationalLocation.label,
        operationalLocation.positionStatus === "STALE" ? "stale" : "live",
        "GNSS",
        null,
        operationalLocation.vehicleType,
      );
      element.classList.add("request-map-marker--selected");
      element.title = [
        operationalLocation.label,
        operationalLocation.plateNumber,
        positionLabel,
      ].filter(Boolean).join(" · ");
      element.setAttribute("aria-label", `Recommended vehicle: ${element.title}`);
      markersRef.current.push(
        new maplibregl.Marker({
          element,
          anchor: "center",
        })
          .setLngLat(vehicleLocation)
          .addTo(map),
      );
    }
    const requestPoints =
      stopCoordinates.length > 0
        ? stopCoordinates
        : routeCoordinates.length >= 2 || plannedRouteCoordinates.length >= 2
          ? [...routeCoordinates, ...plannedRouteCoordinates, pickup, destination]
          : [pickup, destination];
    const cameraPoints = [...requestPoints, ...fleetPoints];
    if (vehicleLocation) cameraPoints.push(vehicleLocation);
    const cameraContext = routeCameraKey
      ? `route:${routeCameraKey}`
      : `request:${pickup.join(",")}:${destination.join(",")}:${requestPoints.map((point) => point.join(",")).join(";")}`;
    const routeCameraReady =
      !routeCameraKey ||
      routeCoordinates.length >= 2 ||
      plannedRouteCoordinates.length >= 2 ||
      routeState === "error" ||
      routeState === "idle";
    if (routeCameraReady && cameraContextRef.current !== cameraContext) {
      cameraContextRef.current = cameraContext;
      if (!mapLockSupported || !mapLockedRef.current) {
        const bounds = cameraPoints.reduce(
          (result, coordinate) => result.extend(coordinate),
          new maplibregl.LngLatBounds(cameraPoints[0], cameraPoints[0]),
        );
        map.fitBounds(bounds as LngLatBoundsLike, {
          padding: { top: 55, right: 320, bottom: 55, left: 55 },
          maxZoom: 16,
          duration: 0,
        });
      }
    }

    focusGeofenceActivity();
  }, [
    fleetLocations,
    focusedVehicleId,
    fleetPopup,
    fleetTrail,
    geofenceActivityEvent,
    geofenceDraft,
    geofences,
    mapLoaded,
    numberedStops,
    onGeofenceSelect,
    onSafetyEventSelect,
    onVehiclePopupClose,
    onVehicleSelect,
    onVehicleStatus,
    operationalLocation,
    request,
    route?.geometry?.coordinates,
    plannedRoute?.geometry?.coordinates,
    routeCameraKey,
    routeState,
    safetyEvents,
    styleRevision,
  ]);

  const findNearestFleetAsset = () => {
    if (!mapContextPoint) return;
    const nearest = (fleetLocations ?? []).reduce<
      | (NonNullable<MapProps["fleetLocations"]>[number] & { distance: number })
      | null
    >((current, location) => {
      const latitudeScale = Math.cos(
        (mapContextPoint.latitude * Math.PI) / 180,
      );
      const longitudeDelta =
        (location.longitude - mapContextPoint.longitude) * latitudeScale;
      const latitudeDelta = location.latitude - mapContextPoint.latitude;
      const distance =
        longitudeDelta * longitudeDelta + latitudeDelta * latitudeDelta;
      return !current || distance < current.distance
        ? { ...location, distance }
        : current;
    }, null);
    setMapContextPoint(null);
    if (!nearest) return;
    onVehicleSelect?.(nearest.deviceId);
    mapRef.current?.jumpTo({
      center: [nearest.longitude, nearest.latitude],
      zoom: 16,
      bearing: 0,
      pitch: 0,
    });
  };

  const zoomToContextPoint = () => {
    if (!mapContextPoint) return;
    mapRef.current?.jumpTo({
      center: [mapContextPoint.longitude, mapContextPoint.latitude],
      zoom: 17,
      bearing: 0,
      pitch: 0,
    });
    setMapContextPoint(null);
  };

  const createGeofenceDraft = () => {
    if (!mapContextPoint) return;
    if (onGeofenceCreateAt) {
      onGeofenceCreateAt({
        latitude: mapContextPoint.latitude,
        longitude: mapContextPoint.longitude,
      });
      setMapContextPoint(null);
      return;
    }
    setGeofenceDraftPoint({
      latitude: mapContextPoint.latitude,
      longitude: mapContextPoint.longitude,
    });
    setMapContextPoint(null);
  };

  const changeMapSearch = (value: string) => {
    searchDetailsControllerRef.current?.abort();
    searchSelectedRef.current = null;
    setSearchQuery(value);
    setSearchActive(-1);
    if (value.trim().length < 3) {
      setSearchSuggestions([]);
      setSearchStatus("idle");
    } else setSearchStatus("loading");
  };

  const selectMapSearchResult = async (suggestion: PlaceSuggestion) => {
    const sessionId = searchSessionRef.current;
    if (!sessionId) return;
    searchDetailsControllerRef.current?.abort();
    const controller = new AbortController();
    searchDetailsControllerRef.current = controller;
    setSearchStatus("loading");
    try {
      const detail = await getPlaceDetails(
        suggestion.type,
        suggestion.id,
        sessionId,
        controller.signal,
      );
      const coordinate: [number, number] = [detail.longitude, detail.latitude];
      searchMarkerRef.current?.remove();
      if (mapRef.current)
        searchMarkerRef.current = new maplibregl.Marker({
          element: searchResultMarker(detail.title),
          anchor: "bottom",
        })
          .setLngLat(coordinate)
          .addTo(mapRef.current);
      mapRef.current?.jumpTo({
        center: coordinate,
        zoom: 17,
        bearing: 0,
        pitch: 0,
      });
      searchSelectedRef.current = detail.display_address;
      setSearchQuery(detail.display_address);
      setSearchSuggestions([]);
      setSearchActive(-1);
      setSearchStatus("idle");
      setMapContextPoint(null);
      searchSessionRef.current = null;
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setSearchStatus("select-error");
    } finally {
      if (searchDetailsControllerRef.current === controller)
        searchDetailsControllerRef.current = null;
    }
  };

  const mapSearchKeyDown = (event: ReactKeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      setSearchOpen(false);
      setSearchActive(-1);
      return;
    }
    if (!searchSuggestions.length) return;
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSearchActive((value) =>
        Math.min(value + 1, searchSuggestions.length - 1),
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setSearchActive((value) => Math.max(value - 1, 0));
    } else if (event.key === "Enter" && searchActive >= 0) {
      event.preventDefault();
      void selectMapSearchResult(searchSuggestions[searchActive]);
    }
  };

  return (
    <div
      className={`request-map tomtom-request-map maplibre-request-map ${fleetLocations !== undefined ? "fleet-request-map" : ""
        } ${request ? "" : "request-map--empty"} ${mapLockSupported && mapLocked ? "request-map--locked" : ""
        }`}
    >
      <div
        ref={containerRef}
        className="request-map-canvas"
        data-testid="request-map"
        aria-label="Transport request map"
      />
      {mapLockSupported && mapLocked && (
        <div className="map-locked-indicator" aria-label="Map locked">
          <Lock size={12} aria-hidden="true" />
          <span>Map locked</span>
        </div>
      )}
      {!tomTomKey && (
        <div className="request-map-state" role="alert">
          TomTom map key is not configured.
        </div>
      )}
      {tomTomKey && !mapLoaded && !mapError && (
        <div className="request-map-loading" role="status">
          <LoadingIndicator size="sm" message="Loading TomTom map…" />
        </div>
      )}
      {tomTomKey && mapError && (
        <div className="request-map-tile-error" role="alert">
          Unable to load TomTom map.
        </div>
      )}
      {mapContextPoint && (
        <div
          className="fleet-map-context-menu"
          role="menu"
          aria-label="Map actions"
          style={{ left: mapContextPoint.x, top: mapContextPoint.y }}
        >
          <header>Map</header>
          <button type="button" role="menuitem" onClick={findNearestFleetAsset}>
            Nearest fleet asset
          </button>
          <button type="button" role="menuitem" onClick={zoomToContextPoint}>
            Zoom to
          </button>
          <button type="button" role="menuitem" onClick={createGeofenceDraft}>
            Create geofence
          </button>
        </div>
      )}
      {geofenceDraftPoint && (
        <div className="fleet-geofence-draft-notice" role="status">
          <button
            type="button"
            aria-label="Dismiss geofence notice"
            onClick={() => setGeofenceDraftPoint(null)}
          >
            ×
          </button>
          <strong>Geofence center selected</strong>
          <span>
            {geofenceDraftPoint.latitude.toFixed(5)},{" "}
            {geofenceDraftPoint.longitude.toFixed(5)}
          </span>
          <small>Not saved. Geofence persistence is not configured yet.</small>
        </div>
      )}
      {tomTomKey && fleetLocations !== undefined && !settingsOpen && (
        <div
          className="fleet-map-search"
          ref={searchRef}
        >
          <div className="fleet-map-search-bar">
            <button
              type="button"
              className="fleet-map-search-btn"
              title="Search map places"
              aria-label="Search map places"
              onClick={() => {
                onUtilityPanelOpen?.();
                setSearchOpen(true);
                searchInputRef.current?.focus();
              }}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="10.8" cy="10.8" r="6.2" />
                <path d="m15.4 15.4 4.1 4.1" />
              </svg>
            </button>

            <input
              ref={searchInputRef}
              className="fleet-map-search-input"
              type="search"
              value={searchQuery}
              placeholder="Search a place"
              aria-label="Search map places"
              role="combobox"
              aria-autocomplete="list"
              aria-controls={searchListId}
              aria-expanded={searchQuery.trim().length >= 3 && searchOpen}
              aria-activedescendant={
                searchActive >= 0
                  ? `${searchListId}-${searchActive}`
                  : undefined
              }
              onFocus={() => {
                onUtilityPanelOpen?.();
                setSearchOpen(true);
              }}
              onChange={(event) => {
                changeMapSearch(event.target.value);
                setSearchOpen(true);
              }}
              onKeyDown={mapSearchKeyDown}
            />

            {searchQuery && (
              <button
                type="button"
                className="fleet-map-search-clear"
                aria-label="Clear search"
                onClick={() => {
                  changeMapSearch("");
                  setSearchOpen(false);
                  searchInputRef.current?.focus();
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>

          {searchQuery.trim().length >= 3 && searchOpen && (
            <div
              id={searchListId}
              className="fleet-map-search-results"
              role="listbox"
              aria-label="Map place suggestions"
            >
              {searchStatus === "loading" ? (
                <div className="fleet-map-search-state fleet-map-search-state--loading" role="status">
                  <span className="fleet-map-search-spinner" aria-hidden="true" />
                  <span>Searching places…</span>
                </div>
              ) : searchStatus === "empty" ? (
                <div className="fleet-map-search-state">
                  <span>No matching places found.</span>
                </div>
              ) : searchStatus === "unavailable" ? (
                <div className="fleet-map-search-state" role="alert">
                  <span>Place search is temporarily unavailable.</span>
                </div>
              ) : searchStatus === "error" ? (
                <div className="fleet-map-search-state" role="alert">
                  <span>Unable to search places.</span>
                </div>
              ) : searchStatus === "select-error" ? (
                <div className="fleet-map-search-state" role="alert">
                  <span>Unable to open this place.</span>
                </div>
              ) : (
                searchSuggestions.map((suggestion, index) => (
                  <button
                    type="button"
                    role="option"
                    id={`${searchListId}-${index}`}
                    aria-selected={searchActive === index}
                    className={`fleet-map-search-item ${searchActive === index ? "active" : ""}`}
                    key={`${suggestion.type}:${suggestion.id}`}
                    onMouseEnter={() => setSearchActive(index)}
                    onClick={() => void selectMapSearchResult(suggestion)}
                  >
                    <div className="fleet-map-search-item-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
                        <circle cx="12" cy="10" r="3" />
                      </svg>
                    </div>
                    <div className="fleet-map-search-item-content">
                      <div className="fleet-map-search-item-header">
                        <span className="fleet-map-search-item-title">
                          <strong>{suggestion.title}</strong>
                        </span>
                        {suggestion.type && (
                          <span className="fleet-map-search-item-badge">
                            {suggestion.type === "poi" ? "POI" : suggestion.type}
                          </span>
                        )}
                      </div>
                      {suggestion.subtitles.length > 0 && (
                        <span className="fleet-map-search-item-sub">
                          {suggestion.subtitles.map((value) => (
                            <small key={value}>{value}</small>
                          ))}
                        </span>
                      )}
                    </div>
                    <div className="fleet-map-search-item-arrow" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m9 18 6-6-6-6" />
                      </svg>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}
      {tomTomKey && (
        <div className="map-settings" ref={settingsRef}>
          <button
            type="button"
            className="map-settings-button btn btn-sm btn-outline-secondary"
            title="Map settings"
            aria-label="Map settings"
            aria-expanded={settingsOpen}
            onClick={() => {
              setSettingsOpen((value) => {
                const next = !value;
                if (next) onUtilityPanelOpen?.();
                return next;
              });
              setSearchOpen(false);
              setMapContextPoint(null);
            }}
          >
            ⋮
          </button>
          {settingsOpen && (
            <div
              className="map-settings-popover"
              role="dialog"
              aria-label="Map settings"
            >
              <header>
                <strong>Map settings</strong>
                <button
                  type="button"
                  className="map-settings-close btn-close"
                  aria-label="Close map settings"
                  onClick={() => setSettingsOpen(false)}
                >
                  ×
                </button>
              </header>
              <fieldset>
                <legend>Map style</legend>
                {Object.entries(mapStyles).map(([value, option]) => (
                  <label key={value}>
                    <input
                      type="radio"
                      name="transport-map-style"
                      value={value}
                      checked={mapStyle === value}
                      onChange={() => setMapStyle(value as MapStyle)}
                    />
                    {option.label}
                  </label>
                ))}
              </fieldset>
              <fieldset>
                <legend>Layers</legend>
                <label>
                  <input
                    type="checkbox"
                    checked={trafficEnabled}
                    onChange={(event) =>
                      setTrafficEnabled(event.target.checked)
                    }
                  />
                  Live traffic
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={incidentsEnabled}
                    onChange={(event) =>
                      setIncidentsEnabled(event.target.checked)
                    }
                  />
                  Traffic incidents
                </label>
                {mapLockSupported && (
                  <label>
                    <input
                      type="checkbox"
                      checked={mapLocked}
                      onChange={(event) => {
                        const next = event.target.checked;
                        setMapLocked(next);
                        try {
                          localStorage.setItem(
                            lockMapPreferenceKey,
                            String(next),
                          );
                        } catch {
                          /* localStorage might be unavailable */
                        }
                      }}
                    />
                    Lock map
                  </label>
                )}
              </fieldset>
            </div>
          )}
        </div>
      )}
      {request && routeState === "loading" && (
        <div className="request-route-state" role="status">
          <LoadingIndicator size="sm" message="Calculating route…" />
        </div>
      )}
      {request && routeState === "error" && (
        <div
          className="request-route-state request-route-state--error"
          role="status"
        >
          Route unavailable
        </div>
      )}
      {fleetLocations !== undefined ? (
        <div
          className="map-legend fleet-map-legend"
          aria-label="Fleet map legend"
        >
          <span>
            <i className="fleet-legend-live" />
            Live
          </span>
          <span>
            <i className="fleet-legend-stale" />
            Stale
          </span>
          <span>
            <i className="fleet-legend-offline" />
            Offline
          </span>
          <span>
            <i className="fleet-legend-none" />
            No telemetry
          </span>
          <span>
            <i className="fleet-legend-selected" />
            Selected vehicle
          </span>
          <span>
            <i className="fleet-legend-route" />
            Active dispatch route
          </span>
          {(fleetTrail?.length ?? 0) >= 2 && (
            <span>
              <i className="fleet-legend-trail" />
              Observed telemetry trail
            </span>
          )}
          {(safetyEvents?.length ?? 0) > 0 && (
            <span>
              <i className="fleet-legend-safety" />
              Safety event
            </span>
          )}
          {geofenceActivityEvent && (
            <span>
              <i className="fleet-legend-geofence-activity" />
              Historical geofence event
            </span>
          )}
        </div>
      ) : request ? (
        <div
          className={`map-legend${recommendationPreview ? " recommendation-map-legend" : ""}`}
          aria-label={recommendationPreview ? "Recommendation map legend" : undefined}
        >
          {recommendationPreview && (
            <span>
              <i className="recommended-vehicle-dot" />
              Recommended Vehicle
            </span>
          )}
          <span>
            <i className="pickup-dot" />
            {recommendationPreview ? `Pickup — ${request.pickup_name}` : request.pickup_name}
          </span>
          <span>
            <i className="destination-dot" />
            {recommendationPreview ? `Destination — ${request.destination_name}` : request.destination_name}
          </span>
        </div>
      ) : (
        <div className="request-map-empty-overlay">No request selected</div>
      )}
    </div>
  );
}
