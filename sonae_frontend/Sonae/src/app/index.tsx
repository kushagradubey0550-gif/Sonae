import { Redirect, type Href } from 'expo-router';

// Keep the route-group destination typed even before Expo regenerates its route map.
const TABS_ROUTE = '/(tabs)' as Href;

export default function IndexRoute() {
  return <Redirect href={TABS_ROUTE} />;
}
