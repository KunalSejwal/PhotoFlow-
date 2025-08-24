import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  FlatList,
  Image,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  Alert,
} from "react-native";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { useNavigation } from "@react-navigation/native";
import { MaterialIcons } from "@expo/vector-icons";

const ProjectsScreen = () => {
  const [projects, setProjects] = useState([]);
  const navigation = useNavigation();

  const loadProjects = async () => {
    try {
      const storedSaved = await AsyncStorage.getItem("savedEdits");
      if (storedSaved) {
        const parsed = JSON.parse(storedSaved);
        const formatted = parsed.map((uri, index) => ({
          id: index.toString(),
          title: `Project ${index + 1}`,
          image: { uri },
        }));
        setProjects(formatted);
      } else {
        setProjects([]);
      }
    } catch (error) {
      console.log("Error loading projects:", error);
    }
  };

  useEffect(() => {
    loadProjects();
  }, []);

  const clearProjects = async () => {
    Alert.alert(
      "Clear All Projects",
      "Are you sure you want to delete all projects?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Clear",
          style: "destructive",
          onPress: async () => {
            try {
              await AsyncStorage.removeItem("savedEdits");
              setProjects([]);
            } catch (error) {
              console.log("Error clearing projects:", error);
            }
          },
        },
      ]
    );
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: "#fff" }}>
      <View style={styles.container}>
       
        <View style={styles.headerRow}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <MaterialIcons name="arrow-back" size={24} color="black" />
          </TouchableOpacity>

          <Text style={styles.header}>My Projects</Text>

          {projects.length > 0 ? (
            <TouchableOpacity onPress={clearProjects} style={styles.clearBtn}>
              <MaterialIcons name="delete-sweep" size={24} color="red" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 24 }} /> 
          )}
        </View>

        {projects.length > 0 ? (
          <FlatList
            data={projects}
            keyExtractor={(item) => item.id}
            renderItem={({ item }) => (
              <TouchableOpacity
                style={styles.card}
                onPress={() =>
                  navigation.navigate("EditorScreen", { imageUri: item.image.uri })
                }
              >
                <Image source={item.image} style={styles.image} />
                <Text style={styles.title}>{item.title}</Text>
              </TouchableOpacity>
            )}
          />
        ) : (
          <Text style={{ color: "gray", textAlign: "center", marginTop: 20 }}>
            No projects yet. Export from HomeScreen.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#fff",
    padding: 16,
  },
  headerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  backBtn: {
    padding: 6,
  },
  header: {
    fontSize: 22,
    fontWeight: "bold",
  },
  clearBtn: {
    padding: 6,
  },
  card: {
    marginBottom: 20,
    borderRadius: 12,
    backgroundColor: "#f9f9f9",
    padding: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  image: {
    width: "100%",
    height: 200,
    borderRadius: 12,
    resizeMode: "cover",
    marginBottom: 10,
  },
  title: {
    fontSize: 18,
    fontWeight: "600",
  },
});

export default ProjectsScreen;
