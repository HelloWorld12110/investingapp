import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import LoginScreen from '../screens/LoginScreen';
import HandleSelectionScreen from '../screens/HandleSelectionScreen';
import ProfileScreen from '../screens/ProfileScreen';
import RecoveryScreen from '../screens/RecoveryScreen';

export type AuthStackParamList = {
  Login: undefined;
  HandleSelection: undefined;
  Profile: undefined;
  Recovery: undefined;
};

const Stack = createNativeStackNavigator<AuthStackParamList>();

export default function AuthNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="Login">
        <Stack.Screen name="Login" component={LoginScreen} options={{ headerShown: false }} />
        <Stack.Screen name="HandleSelection" component={HandleSelectionScreen} options={{ title: 'Choose Handle' }} />
        <Stack.Screen name="Profile" component={ProfileScreen} options={{ title: 'Profile' }} />
        <Stack.Screen name="Recovery" component={RecoveryScreen} options={{ title: 'Recovery' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}


