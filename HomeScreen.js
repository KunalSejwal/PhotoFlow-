import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
} from "react-native";
import { AntDesign, MaterialIcons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";   

export default function HomeScreen() {
  const [recentEdits, setRecentEdits] = useState([]);
  const [savedEdits, setSavedEdits] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  const navigation = useNavigation();   

  // Load edits on start
  useEffect(() => {
    const loadEdits = async () => {
      try {
        const storedRecent = await AsyncStorage.getItem("recentEdits");
        const storedSaved = await AsyncStorage.getItem("savedEdits");

        if (storedRecent) setRecentEdits(JSON.parse(storedRecent));
        if (storedSaved) setSavedEdits(JSON.parse(storedSaved));
      } catch (error) {
        console.log("Error loading edits:", error);
      }
    };
    loadEdits();
  }, []);

  // Pick image from gallery
  const pickImage = async () => {
    const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permissionResult.granted) {
      Alert.alert("Permission Denied", "You need to allow access to the gallery!");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      quality: 1,
    });

    if (!result.canceled) {
      const newImage = result.assets[0].uri;
      setSelectedImage(newImage);

      // Update Recent
      const updatedRecent = [newImage, ...recentEdits];
      setRecentEdits(updatedRecent);
      await AsyncStorage.setItem("recentEdits", JSON.stringify(updatedRecent));

      // Update Saved (Projects)
      const updatedSaved = [newImage, ...savedEdits];
      setSavedEdits(updatedSaved);
      await AsyncStorage.setItem("savedEdits", JSON.stringify(updatedSaved));

      // ✅ Navigate to EditorScreen with new image
      navigation.navigate("Editor", { imageUri: newImage });
    }
  };

  // Clear all edits
  const clearRecentEdits = async () => {
    Alert.alert(
      "Clear All Edits?",
      "This will permanently remove all items from Recent Edits and Projects.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem("recentEdits");
              await AsyncStorage.removeItem("savedEdits");
              setRecentEdits([]);
              setSavedEdits([]);
              Alert.alert("Cleared", "All edits and projects have been removed.");
            } catch (error) {
              console.log("Error clearing all edits:", error);
            }
          },
        },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>SnapEdit</Text>

      {/* Recent Edits Header */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent Edits</Text>
        {recentEdits.length > 0 && (
          <TouchableOpacity onPress={clearRecentEdits} style={styles.clearButton}>
            <MaterialIcons name="delete-forever" size={22} color="red" />
            <Text style={{ color: "red", marginLeft: 5 }}>Clear</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Recent Edits List */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.recentScroll}>
        {recentEdits.length > 0 ? (
          recentEdits.map((uri, index) => (
            <Image key={index} source={{ uri }} style={styles.recentImage} />
          ))
        ) : (
          <Text style={{ color: "gray", marginTop: 20 }}>No recent edits yet.</Text>
        )}
      </ScrollView>

      {/* Discover Gallery */}
      <Text style={styles.sectionTitle}>Discover Photo Gallery</Text>
      <TouchableOpacity style={styles.exportGallery} onPress={pickImage}>
        <AntDesign name="plus" size={28} color="green" />
        <Text style={{ marginLeft: 8, fontSize: 16 }}>Export from Gallery</Text>
      </TouchableOpacity>

      {/* Show Selected Image */}
      {selectedImage && (
        <Image source={{ uri: selectedImage }} style={styles.selectedImage} />
      )}

      {/* Photo Grid */}
      <View style={styles.grid}>
        <Image source={{ uri: "https://picsum.photos/200/200?random=4" }} style={styles.gridImage} />
        <Image source={{ uri: "https://picsum.photos/200/200?random=5" }} style={styles.gridImage} />
        <Image source={{ uri: "https://picsum.photos/200/200?random=6" }} style={styles.gridImage} />
        <Image source={{ uri: "https://picsum.photos/200/200?random=7" }} style={styles.gridImage} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff", padding: 16 },
  title: { fontSize: 20, fontWeight: "bold", textAlign: "center", marginBottom: 16 },
  sectionHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  sectionTitle: { fontSize: 18, fontWeight: "600", marginVertical: 12 },
  clearButton: { flexDirection: "row", alignItems: "center" },
  recentScroll: { flexDirection: "row" },
  recentImage: { width: 120, height: 120, borderRadius: 12, marginRight: 10 },
  exportGallery: {
    flexDirection: "row",
    alignItems: "center",
    borderColor: "#ccc",
    borderWidth: 1,
    padding: 15,
    borderRadius: 12,
    marginVertical: 10,
  },
  selectedImage: {
    width: "100%",
    height: 250,
    borderRadius: 12,
    marginVertical: 10,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" },
  gridImage: { width: "48%", height: 150, borderRadius: 12, marginBottom: 12 },
});
