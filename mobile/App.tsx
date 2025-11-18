import 'react-native-gesture-handler';
import { StatusBar } from 'expo-status-bar';
import { StyleSheet, View, Dimensions } from 'react-native';
import AuthNavigator from './src/navigation/AuthNavigator';

export default function App() {
  return (
    <View style={styles.container}>
      <AuthNavigator />
      <StatusBar style="auto" />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    // Ensure content fills screen across native and web
    minHeight: Dimensions.get('window').height,
    backgroundColor: '#fff',
  },
});
