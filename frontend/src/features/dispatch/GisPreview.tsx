import React, { Suspense } from "react";
import { Clock, Info, MapPinned, Route } from "lucide-react";
import LoadingIndicator from "../../components/common/LoadingIndicator";
import type { TransportRequestListItem, TransportRoute } from "../transport-requests/types";
import type { ConsolidationStop, Recommendation } from "../../services/dispatch";
import { SectionTitle, Stat } from "./DrawerParts";

const RequestMap = React.lazy(() => import("../transport-requests/components/RequestMap"));

const duration = (seconds: number | null) =>
  seconds === null ? "Unavailable" : `${Math.ceil(seconds / 60)} min`;
const distance = (meters: number | null) =>
  meters === null
    ? "Unavailable"
    : meters >= 1000
      ? `${(meters / 1000).toFixed(1)} km`
      : `${meters} m`;

export default function GisPreview({
  recommendation,
  request,
  route,
  plannedRoute,
  vehiclePosition,
  routeState,
  stops,
}: {
  recommendation: Recommendation;
  request: TransportRequestListItem;
  route: TransportRoute | null;
  plannedRoute: TransportRoute | null;
  vehiclePosition: {
    latitude: number;
    longitude: number;
    positionStatus: "CURRENT" | "STALE";
  } | null;
  routeState: "idle" | "loading" | "ready" | "error";
  stops?: ConsolidationStop[];
}) {
  const vehicleLocation = vehiclePosition
    ? {
        latitude: vehiclePosition.latitude,
        longitude: vehiclePosition.longitude,
        label: recommendation.recommended_vehicle.display_name,
        plateNumber: recommendation.recommended_vehicle.plate_number,
        positionStatus: vehiclePosition.positionStatus,
      }
    : null;
  return (
    <section className="dx-card dx-gis" aria-label="GIS Recommendation Preview">
      <SectionTitle icon={MapPinned} aside="TomTom">
        GIS Recommendation Preview
      </SectionTitle>
      <div className="dispatch-gis-map">
        <Suspense fallback={<LoadingIndicator variant="card" message="Loading map…" />}>
          <RequestMap
            request={request}
            route={route}
            plannedRoute={plannedRoute}
            routeState={routeState}
            operationalLocation={vehicleLocation}
            recommendationPreview={!stops?.length}
            numberedStops={stops}
          />
        </Suspense>
      </div>
      {!stops?.length && !vehicleLocation && (
        <p className="dx-inline-note dx-inline-note--warn dispatch-gis-position-note">
          <Info aria-hidden="true" />
          Recommended vehicle position unavailable.
        </p>
      )}
      <dl className="dx-stats dx-stats--2">
        <Stat
          icon={Clock}
          tone="teal"
          name="Vehicle to pickup"
          value={duration(recommendation.travel_time_seconds)}
          detail="TomTom traffic-aware"
        />
        <Stat
          icon={Route}
          tone="amber"
          name="Pickup distance"
          value={distance(recommendation.distance_meters)}
          detail="TomTom road matrix"
        />
      </dl>
      <p className="dx-inline-note">
        <Info aria-hidden="true" />
        {stops?.length
          ? "Consolidation stops use real coordinates; multi-stop geometry is unavailable, so no route line is drawn."
          : routeState === "error"
            ? "Route geometry temporarily unavailable"
            : "Road route preview: selected vehicle to pickup, then pickup to destination."}
      </p>
    </section>
  );
}
