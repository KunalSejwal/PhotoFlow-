import React, { useEffect } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet, SafeAreaView, StatusBar, Alert } from 'react-native';
import { AntDesign, FontAwesome, MaterialIcons } from '@expo/vector-icons';
import * as Google from 'expo-auth-session/providers/google';
import * as Facebook from 'expo-facebook';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';

import photoflowLogo from './assets/photoflow-logo.jpg';

import HomeScreen from './HomeScreen';
import ProjectScreen from './ProjectScreen';
import EditorScreen from './EditorScreen';   
import ProfileScreen from './ProfileScreen'; 

const Stack = createStackNavigator();
const Tab = createBottomTabNavigator();

function CreativeVisionScreen({ navigation }) {
  const [request, response, promptAsync] = Google.useAuthRequest({
    expoClientId: 'YOUR_EXPO_CLIENT_ID.apps.googleusercontent.com',
    iosClientId: 'YOUR_IOS_CLIENT_ID.apps.googleusercontent.com',
    androidClientId: 'YOUR_ANDROID_CLIENT_ID.apps.googleusercontent.com',
    webClientId: 'YOUR_WEB_CLIENT_ID.apps.googleusercontent.com',
  });

  useEffect(() => {
    if (response?.type === 'success') {
      Alert.alert('Google Sign-In Successful');
      navigation.replace('MainApp');
    } else if (response?.type === 'error') {
      Alert.alert('Google Sign-In Failed');
    }
  }, [response]);

  const onFacebookLogin = async () => {
    try {
      await Facebook.initializeAsync({ appId: 'YOUR_FB_APP_ID' });
      const { type } = await Facebook.logInWithReadPermissionsAsync({
        permissions: ['public_profile', 'email'],
      });
      if (type === 'success') {
        Alert.alert('Facebook Login Successful');
        navigation.replace('MainApp');
      } else if (type === 'cancel') {
        Alert.alert('Facebook Login Cancelled');
      }
    } catch (error) {
      Alert.alert('Facebook Login Error', error.message);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={styles.skipButtonWrapper}>
        <TouchableOpacity onPress={() => navigation.replace('MainApp')}>
          <Text style={styles.skipButtonText}>Skip</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.logoWrapper}>
        <Image source={photoflowLogo} style={styles.logoImage} resizeMode="contain" />
      </View>

      <Text style={styles.header}>Welcome to Photoflow</Text>

      <Text style={styles.description}>
        Effortlessly enhance your photos with powerful editing tools, stunning filters, and intuitive controls.
      </Text>

      <View style={styles.imageWrapper}>
        <Image
          source={{
            uri:
              'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=400&q=80',
          }}
          style={styles.image}
          resizeMode="cover"
        />
      </View>

      <View style={styles.socialButtonsWrapper}>
        <TouchableOpacity
          style={[styles.socialButton, { backgroundColor: '#fff', borderColor: '#ccc', borderWidth: 1 }]}
          disabled={!request}
          onPress={() => promptAsync()}
        >
          <AntDesign name="google" size={22} color="#ea4335" style={{ marginRight: 12 }} />
          <Text style={styles.socialButtonTextBlack}>Connect with Google</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.socialButton, { backgroundColor: '#fff', borderColor: '#ccc', borderWidth: 1 }]}
          onPress={onFacebookLogin}
        >
          <FontAwesome name="facebook-square" size={22} color="#4267B2" style={{ marginRight: 12 }} />
          <Text style={styles.socialButtonTextBlack}>Connect with Facebook</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.socialButton, { backgroundColor: '#fff', borderColor: '#ccc', borderWidth: 1 }]}
          onPress={() => navigation.navigate('EmailLogin')}
        >
          <MaterialIcons name="email" size={22} color="#444" style={{ marginRight: 12 }} />
          <Text style={styles.socialButtonTextBlack}>Continue with Email</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

function EmailLoginScreen({ navigation }) {
  return (
    <SafeAreaView style={styles.containerCentered}>
      <Text style={{ fontSize: 24, marginBottom: 20 }}>Email Login Screen</Text>
      <Text>This is a placeholder screen. Add your email/password login logic here.</Text>
      <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
        <Text style={{ color: '#4a90e2', fontSize: 18 }}>Back to Login</Text>
      </TouchableOpacity>
    </SafeAreaView>
  );
}

function MainAppTabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ color, size }) => {
          if (route.name === 'Home') {
            return <AntDesign name="home" size={size} color={color} />;
          } else if (route.name === 'Projects') {
            return <AntDesign name="picture" size={size} color={color} />;
          } else if (route.name === 'Editor') {
            return <AntDesign name="edit" size={size} color={color} />;
          } else if (route.name === 'Profile') {
            return <AntDesign name="user" size={size} color={color} />;
          }
        },
        tabBarActiveTintColor: '#4a90e2',
        tabBarInactiveTintColor: 'gray',
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} />
      <Tab.Screen name="Projects" component={ProjectScreen} />
      <Tab.Screen name="Editor" component={EditorScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator initialRouteName="CreativeVision" screenOptions={{ headerShown: false }}>
        <Stack.Screen name="CreativeVision" component={CreativeVisionScreen} />
        <Stack.Screen name="EmailLogin" component={EmailLoginScreen} />
        <Stack.Screen name="MainApp" component={MainAppTabs} />
        <Stack.Screen name="EditorScreen" component={EditorScreen} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 16,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  containerCentered: {
    flex: 1,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  skipButtonWrapper: {
    position: 'absolute',
    top: 50,
    right: 18,
    zIndex: 10,
  },
  skipButtonText: {
    fontSize: 17,
    fontWeight: 'bold',
    color: '#4a90e2',
  },
  logoWrapper: {
    marginTop: 16,
    marginBottom: 12,
    alignItems: 'center',
  },
  logoImage: {
    width: 120,
    height: 120,
    marginBottom: 10,
  },
  header: {
    fontSize: 32,
    fontWeight: 'bold',
    textAlign: 'center',
    marginVertical: 12,
  },
  description: {
    fontSize: 17,
    textAlign: 'center',
    color: '#666',
    marginBottom: 22,
    paddingHorizontal: 10,
  },
  imageWrapper: {
    backgroundColor: '#f1f1f7',
    borderRadius: 18,
    overflow: 'hidden',
    marginBottom: 28,
    alignItems: 'center',
    justifyContent: 'center',
    width: '95%',
    height: 170,
  },
  image: {
    width: '100%',
    height: '100%',
  },
  socialButtonsWrapper: {
    width: '100%',
    alignItems: 'center',
    marginTop: 2,
  },
  socialButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 18,
    paddingVertical: 15,
    paddingHorizontal: 15,
    marginVertical: 7,
    width: '95%',
    justifyContent: 'center',
  },
  socialButtonTextBlack: {
    fontSize: 17,
    color: '#222',
    fontWeight: 'bold',
  },
  backButton: {
    marginTop: 20,
  },
});
