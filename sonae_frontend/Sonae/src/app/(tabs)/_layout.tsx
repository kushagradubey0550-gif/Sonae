import { StyleSheet, View } from 'react-native';
import { Tabs } from 'expo-router';
import { Home, Search, Library, UserRound } from 'lucide-react-native';
import { MiniPlayer } from '@/components/music/MiniPlayer';
import { colors } from '@/theme/tokens';

export default function TabLayout() {
  return (
    <View style={styles.root}>
      <Tabs
        screenOptions={({ route }) => ({
          headerShown: false,
          sceneStyle: { backgroundColor: colors.background },
          tabBarActiveTintColor: colors.accent,
          tabBarInactiveTintColor: colors.textMuted,
          tabBarStyle: styles.tabBar,
          tabBarLabelStyle: styles.tabLabel,
          tabBarIcon: ({ color, size }) => {
            const iconProps = { color, size: size ?? 21, strokeWidth: 1.8 };
            if (route.name === 'index') return <Home {...iconProps} />;
            if (route.name === 'search') return <Search {...iconProps} />;
            if (route.name === 'library') return <Library {...iconProps} />;
            return <UserRound {...iconProps} />;
          },
        })}
      >
        <Tabs.Screen name="index" options={{ title: 'Home' }} />
        <Tabs.Screen name="search" options={{ title: 'Search' }} />
        <Tabs.Screen name="library" options={{ title: 'Library' }} />
        <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
      </Tabs>
      <MiniPlayer />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  tabBar: {
    backgroundColor: colors.background,
    borderTopColor: colors.border,
    borderTopWidth: StyleSheet.hairlineWidth,
    height: 68,
    paddingTop: 7,
    paddingBottom: 8,
  },
  tabLabel: { fontSize: 10, fontWeight: '600', marginTop: 2 },
});
