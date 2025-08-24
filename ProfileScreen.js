import React, { useState } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Switch,
  ScrollView,
  SafeAreaView,
} from "react-native";
import {
  AntDesign,
  MaterialIcons,
  Feather,
  Ionicons,
  Entypo,
} from "@expo/vector-icons";
import { useNavigation } from "@react-navigation/native";

import photoflowLogo from "./assets/photoflow-logo.jpg";

export default function ProfileScreen() {
  const [darkMode, setDarkMode] = useState(false);
  const navigation = useNavigation();

  const handleLogout = () => {
    const rootNav = navigation.getParent?.();
    if (rootNav && rootNav.reset) {
      rootNav.reset({
        index: 0,
        routes: [{ name: "CreativeVision" }],
      });
    } else {
      navigation.reset({
        index: 0,
        routes: [{ name: "CreativeVision" }],
      });
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 50 }}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
            <AntDesign name="arrowleft" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.rightIcon}>
            <Feather name="edit-3" size={22} color="#fff" />
          </TouchableOpacity>
          <TouchableOpacity style={[styles.rightIcon, { right: 10 }]}>
            <Entypo name="dots-three-vertical" size={18} color="#fff" />
          </TouchableOpacity>
        </View>

        {/* Profile Info */}
        <View style={styles.profileInfo}>
          <Image
            source={{
              uri: "https://cdn.dribbble.com/userupload/14180868/file/original-63df3156999aa4b7b7017af06fcb72cc.jpg?resize=752x&vertical=center",
            }}
            style={styles.avatar}
          />
          <Text style={styles.username}>Next GenAI</Text>

          {/* Logout button */}
          <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
            <Text style={styles.logoutText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Quick Buttons */}
        <View style={styles.quickRow}>
          <TouchableOpacity style={styles.quickBtn}>
            <AntDesign name="edit" size={20} color="#fff" />
            <Text style={styles.quickText}>Edit</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.quickBtn}>
            <MaterialIcons name="photo-library" size={20} color="#fff" />
            <Text style={styles.quickText}>Projects</Text>
          </TouchableOpacity>
        </View>

        {/* Menu Items */}
        <View style={styles.menu}>
          <MenuItem icon={<AntDesign name="hearto" size={20} />} title="Your Favourite" />
          <MenuItem icon={<Ionicons name="notifications-outline" size={20} />} title="Notifications" />
          <MenuItem icon={<Feather name="user" size={20} />} title="Edit Profile" />
          <MenuItem icon={<Ionicons name="settings-outline" size={20} />} title="Preferences" />
          <MenuItem icon={<Ionicons name="information-circle-outline" size={20} />} title="About Us" />
          <MenuItem icon={<Feather name="phone" size={20} />} title="Contact Us" />
          <MenuItem icon={<Feather name="help-circle" size={20} />} title="Help Center" />
          <MenuItem icon={<AntDesign name="staro" size={20} />} title="Rate Us" />

          {/* Dark Mode Toggle */}
          <View style={styles.menuItem}>
            <Ionicons name="moon" size={20} color="#333" />
            <Text style={styles.menuText}>Dark Mode</Text>
            <Switch
              value={darkMode}
              onValueChange={(v) => setDarkMode(v)}
              style={{ marginLeft: "auto" }}
            />
          </View>

          {/* Logout item (menu) */}
          <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
            <AntDesign name="logout" size={20} color="#333" />
            <Text style={styles.menuText}>Logout</Text>
          </TouchableOpacity>
        </View>

        {/* Footer Logo */}
        <View style={styles.footer}>
          <Image source={photoflowLogo} style={styles.footerLogo} resizeMode="contain" />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const MenuItem = ({ icon, title }) => (
  <TouchableOpacity style={styles.menuItem}>
    {icon}
    <Text style={styles.menuText}>{title}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    height: 120,
    backgroundColor: "#000", 
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 10,
    paddingTop: 15,
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
  },
  backBtn: { position: "absolute", top: 15, left: 10 },
  rightIcon: { position: "absolute", top: 15, right: 40 },
  profileInfo: { alignItems: "center", marginTop: -50 },
  avatar: {
    width: 90,
    height: 90,
    borderRadius: 50,
    borderWidth: 3,
    borderColor: "#fff",
  },
  username: { marginTop: 8, fontSize: 18, fontWeight: "bold", color: "#333" },
  logoutBtn: {
    backgroundColor: "#E53935",
    paddingVertical: 6,
    paddingHorizontal: 20,
    borderRadius: 20,
    marginTop: 6,
  },
  logoutText: { color: "#fff", fontWeight: "bold" },
  quickRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    marginTop: 15,
  },
  quickBtn: {
    backgroundColor: "#000", 
    paddingVertical: 10,
    paddingHorizontal: 30,
    borderRadius: 12,
    alignItems: "center",
  },
  quickText: { color: "#fff", marginTop: 5 },
  menu: { marginTop: 20, borderTopWidth: 1, borderColor: "#eee" },
  menuItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderColor: "#eee",
  },
  menuText: { marginLeft: 15, fontSize: 16, color: "#333" },
  footer: { alignItems: "center", marginTop: 30 },
  footerLogo: { width: 160, height: 100 },
});
