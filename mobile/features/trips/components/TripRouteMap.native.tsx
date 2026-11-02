import { useEffect, useMemo, useRef, useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Map, MapPin, Navigation, Route } from 'lucide-react-native';

import { colors, spacing } from '@/theme';

import { hasValidRouteCoordinates, type TripRouteMapProps } from './TripRouteMap.types';

const formatDistance = (meters: number) =>
  meters >= 1000 ? `${(meters / 1000).toFixed(1)} km` : `${meters} m`;

const formatDuration = (seconds: number) =>
  `${Math.max(1, Math.round(seconds / 60))} min`;

export default function TripRouteMap({ activeRoute }: TripRouteMapProps) {
  const [viewMode, setViewMode] = useState<'overview' | 'map'>('overview');
  const mapRef = useRef<MapView>(null);
  const fittedPhase = useRef<string | null>(null);

  const routeCoordinates = useMemo(
    () =>
      activeRoute.route?.geometry.coordinates
        .map(([longitude, latitude]) => ({ latitude, longitude }))
        .filter(hasValidRouteCoordinates) ?? [],
    [activeRoute.route?.geometry.coordinates],
  );

  const fitKey = `${activeRoute.phase}:${activeRoute.executionStatus}`;
  const pickup = hasValidRouteCoordinates(activeRoute.pickup) ? activeRoute.pickup : null;
  const destination = hasValidRouteCoordinates(activeRoute.destination)
    ? activeRoute.destination
    : null;
  const vehiclePosition = hasValidRouteCoordinates(activeRoute.vehiclePosition)
    ? activeRoute.vehiclePosition
    : null;

  const fitMap = () => {
    if (fittedPhase.current === fitKey) return;
    const points = [...routeCoordinates];
    if (vehiclePosition) points.push(vehiclePosition);
    if (pickup) points.push(pickup);
    if (destination) points.push(destination);
    if (points.length > 1) {
      mapRef.current?.fitToCoordinates(points, {
        edgePadding: { top: 42, right: 42, bottom: 42, left: 42 },
        animated: false,
      });
      fittedPhase.current = fitKey;
    }
  };

  useEffect(() => {
    if (viewMode === 'map') {
      fitMap();
    }
  }, [viewMode, fitKey, routeCoordinates]);

  const openExternalNavigation = () => {
    const target =
      activeRoute.phase === 'TO_DESTINATION' ? activeRoute.destination : activeRoute.pickup;
    if (!target || !hasValidRouteCoordinates(target)) return;

    const lat = target.latitude;
    const lng = target.longitude;
    const label = encodeURIComponent(target.name || 'Destination');
    const url = Platform.select({
      android: `geo:0,0?q=${lat},${lng}(${label})`,
      ios: `maps:0,0?q=${label}@${lat},${lng}`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
    });

    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          return Linking.openURL(url);
        }
        return Linking.openURL(
          `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
        );
      })
      .catch(() => {
        void Linking.openURL(
          `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
        );
      });
  };

  const phaseTitle =
    activeRoute.phase === 'TO_PICKUP'
      ? 'Heading to Pickup'
      : activeRoute.phase === 'TO_DESTINATION'
        ? 'Heading to Destination'
        : activeRoute.phase === 'ARRIVED'
          ? 'Arrived at Destination'
          : 'Trip Completed';

  return (
    <View style={styles.container}>
      {/* Segmented Tab Controls */}
      <View style={styles.tabContainer}>
        <Pressable
          onPress={() => setViewMode('overview')}
          style={[styles.tab, viewMode === 'overview' && styles.activeTab]}>
          <Route
            size={14}
            color={viewMode === 'overview' ? colors.burgundy : colors.muted}
          />
          <Text
            style={[
              styles.tabText,
              viewMode === 'overview' && styles.activeTabText,
            ]}>
            Route Stops
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setViewMode('map')}
          style={[styles.tab, viewMode === 'map' && styles.activeTab]}>
          <Map
            size={14}
            color={viewMode === 'map' ? colors.burgundy : colors.muted}
          />
          <Text
            style={[styles.tabText, viewMode === 'map' && styles.activeTabText]}>
            Map View
          </Text>
        </Pressable>
      </View>

      {/* Overview Mode */}
      {viewMode === 'overview' ? (
        <View style={styles.card}>
          <View style={styles.cardHeader}>
            <View style={styles.phaseBadge}>
              <Navigation size={12} color={colors.burgundy} />
              <Text style={styles.phaseText}>{phaseTitle}</Text>
            </View>
            {activeRoute.route ? (
              <Text style={styles.etaText}>
                {formatDistance(activeRoute.route.distanceMeters)} ·{' '}
                {formatDuration(activeRoute.route.durationSeconds)}
              </Text>
            ) : null}
          </View>

          <View style={styles.stopsContainer}>
            {/* Pickup Stop */}
            <View style={styles.stopItem}>
              <View style={[styles.stopIconWrapper, styles.pickupIconWrapper]}>
                <MapPin size={16} color={colors.burgundy} />
              </View>
              <View style={styles.stopContent}>
                <Text style={styles.stopType}>Pickup Location</Text>
                <Text style={styles.stopName}>
                  {activeRoute.pickup?.name || 'Pickup unavailable'}
                </Text>
                {activeRoute.pickup ? (
                  <Text style={styles.stopAddress}>
                    Coordinates: {activeRoute.pickup.latitude.toFixed(4)},{' '}
                    {activeRoute.pickup.longitude.toFixed(4)}
                  </Text>
                ) : null}
              </View>
            </View>

            {/* Vertical Connector */}
            <View style={styles.connectorRow}>
              <View style={styles.connectorLine} />
            </View>

            {/* Destination Stop */}
            <View style={styles.stopItem}>
              <View
                style={[styles.stopIconWrapper, styles.destinationIconWrapper]}>
                <MapPin size={16} color={colors.ink} />
              </View>
              <View style={styles.stopContent}>
                <Text style={styles.stopType}>Destination</Text>
                <Text style={styles.stopName}>
                  {activeRoute.destination?.name || 'Destination unavailable'}
                </Text>
                {activeRoute.destination ? (
                  <Text style={styles.stopAddress}>
                    Coordinates: {activeRoute.destination.latitude.toFixed(4)},{' '}
                    {activeRoute.destination.longitude.toFixed(4)}
                  </Text>
                ) : null}
              </View>
            </View>
          </View>

          <Pressable style={styles.navButton} onPress={openExternalNavigation}>
            <Navigation size={15} color={colors.surface} />
            <Text style={styles.navButtonText}>Open in Google Maps / Navigation</Text>
          </Pressable>
        </View>
      ) : (
        /* Map View Mode */
        <View style={styles.mapContainer}>
          <MapView ref={mapRef} style={styles.map} onMapReady={fitMap}>
            {vehiclePosition ? (
              <Marker
                coordinate={vehiclePosition}
                title="Assigned vehicle"
                pinColor={colors.positive}
              />
            ) : null}
            {pickup ? (
              <Marker
                coordinate={pickup}
                title="Pickup"
                pinColor={colors.burgundy}
              />
            ) : null}
            {destination ? (
              <Marker
                coordinate={destination}
                title="Destination"
                pinColor={colors.ink}
              />
            ) : null}
            {routeCoordinates.length > 1 ? (
              <Polyline
                coordinates={routeCoordinates}
                strokeColor={colors.burgundy}
                strokeWidth={5}
              />
            ) : null}
          </MapView>
          <View style={styles.mapHintBanner}>
            <Text style={styles.mapHintText}>
              Note: Android Google Maps requires an API key in app.json. Tap "Route Stops" above for full details & turn-by-turn navigation.
            </Text>
          </View>
        </View>
      )}

      {/* Route & Position Notices */}
      {!pickup ? <Text style={styles.notice}>Pickup unavailable</Text> : null}
      {!destination ? (
        <Text style={styles.notice}>Destination unavailable</Text>
      ) : null}
      {activeRoute.routeStatus === 'POSITION_UNAVAILABLE' ? (
        <Text style={styles.notice}>Vehicle position unavailable</Text>
      ) : null}
      {activeRoute.routeStatus === 'TEMPORARILY_UNAVAILABLE' ? (
        <Text style={styles.notice}>Route temporarily unavailable</Text>
      ) : null}
      {activeRoute.positionState === 'STALE' ? (
        <Text style={styles.notice}>
          Route shown from last known vehicle position
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceSubtle,
    borderRadius: 8,
    padding: spacing.xxs,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    paddingVertical: spacing.xs,
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: colors.surface,
    shadowColor: colors.ink,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
    elevation: 1,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.muted,
  },
  activeTabText: {
    color: colors.burgundy,
    fontWeight: '700',
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.borderSubtle,
    padding: spacing.md,
    gap: spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  phaseBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.burgundySoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xxs,
    borderRadius: 12,
  },
  phaseText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.burgundy,
  },
  etaText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.ink,
  },
  stopsContainer: {
    gap: 0,
  },
  stopItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  stopIconWrapper: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pickupIconWrapper: {
    backgroundColor: colors.burgundySoft,
  },
  destinationIconWrapper: {
    backgroundColor: colors.surfaceSunken,
  },
  stopContent: {
    flex: 1,
    gap: spacing.xxs,
  },
  stopType: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.muted,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  stopName: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.ink,
  },
  stopAddress: {
    fontSize: 12,
    color: colors.muted,
    lineHeight: 16,
  },
  connectorRow: {
    paddingLeft: 15,
    height: 18,
    justifyContent: 'center',
  },
  connectorLine: {
    width: 2,
    height: '100%',
    backgroundColor: colors.borderStrong,
  },
  navButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.xs,
    backgroundColor: colors.burgundy,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    borderRadius: 8,
  },
  navButtonText: {
    color: colors.surface,
    fontSize: 13,
    fontWeight: '700',
  },
  mapContainer: {
    borderRadius: 10,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.borderSubtle,
  },
  map: { width: '100%', height: 220 },
  mapHintBanner: {
    backgroundColor: colors.warningBg,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderTopWidth: 1,
    borderTopColor: colors.warningBorder,
  },
  mapHintText: {
    color: colors.warning,
    fontSize: 11,
    lineHeight: 15,
  },
  notice: { color: colors.warning, fontSize: 13 },
});
