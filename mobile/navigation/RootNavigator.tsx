import React from "react";
import { NavigationContainer, DefaultTheme, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { BookOpen, Compass, House, SquarePen, User } from "lucide-react-native";
import { useTheme } from "../lib/theme.tsx";
import type { RootStackParamList, TabParamList } from "../lib/nav.ts";
import HomeScreen from "../screens/HomeScreen.tsx";
import DiscoverScreen from "../screens/DiscoverScreen.tsx";
import CreateScreen from "../screens/CreateScreen.tsx";
import LibraryScreen from "../screens/LibraryScreen.tsx";
import ProfileScreen from "../screens/ProfileScreen.tsx";
import CharacterProfileScreen from "../screens/CharacterProfileScreen.tsx";
import ChatScreen from "../screens/ChatScreen.tsx";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tabs = createBottomTabNavigator<TabParamList>();

const ICON_SIZE = 22;

function TabNavigator() {
  const theme = useTheme();
  return (
    <Tabs.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.accent,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: { backgroundColor: theme.surface, borderTopColor: theme.border },
        tabBarLabelStyle: { fontSize: 11, fontWeight: "500" },
      }}
    >
      <Tabs.Screen
        name="Home"
        component={HomeScreen}
        options={{ tabBarIcon: ({ color }) => <House size={ICON_SIZE} strokeWidth={1.5} color={color} /> }}
      />
      <Tabs.Screen
        name="Discover"
        component={DiscoverScreen}
        options={{ tabBarIcon: ({ color }) => <Compass size={ICON_SIZE} strokeWidth={1.5} color={color} /> }}
      />
      <Tabs.Screen
        name="Create"
        component={CreateScreen}
        options={{ tabBarIcon: ({ color }) => <SquarePen size={ICON_SIZE} strokeWidth={1.5} color={color} /> }}
      />
      <Tabs.Screen
        name="Library"
        component={LibraryScreen}
        options={{ tabBarIcon: ({ color }) => <BookOpen size={ICON_SIZE} strokeWidth={1.5} color={color} /> }}
      />
      <Tabs.Screen
        name="Profile"
        component={ProfileScreen}
        options={{ tabBarIcon: ({ color }) => <User size={ICON_SIZE} strokeWidth={1.5} color={color} /> }}
      />
    </Tabs.Navigator>
  );
}

export default function RootNavigator() {
  const theme = useTheme();
  const navTheme = {
    ...(theme.bg === "#161513" ? DarkTheme : DefaultTheme),
    colors: {
      ...(theme.bg === "#161513" ? DarkTheme.colors : DefaultTheme.colors),
      background: theme.bg,
      card: theme.surface,
      text: theme.text,
      border: theme.border,
      primary: theme.accent,
    },
  };
  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: theme.surface },
          headerTitleStyle: { color: theme.text, fontFamily: theme.serif, fontWeight: "500" },
          headerTintColor: theme.text,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="Tabs" component={TabNavigator} options={{ headerShown: false }} />
        <Stack.Screen
          name="CharacterProfile"
          component={CharacterProfileScreen}
          options={{ title: "Character" }}
        />
        <Stack.Screen name="Chat" component={ChatScreen} options={{ headerShown: false }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
