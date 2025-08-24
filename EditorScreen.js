import React, { useEffect, useRef, useState } from "react";
import {
  View,
  Text,
  Image as RNImage,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  PanResponder,
  TextInput,
  Dimensions,
  Alert,
  ActivityIndicator,
  ScrollView,
} from "react-native";
import { useRoute, useNavigation } from "@react-navigation/native";
import {
  AntDesign,
  MaterialIcons,
  MaterialCommunityIcons,
} from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import Slider from "@react-native-community/slider";
import ViewShot from "react-native-view-shot";

const { width: SCREEN_W } = Dimensions.get("window");

const EFFECTS = [
  { id: "bw", name: "B&W", adjust: { saturation: -1 } },
  { id: "warm", name: "Warm", adjust: { saturation: 0.25, brightness: 0.05 } },
  { id: "cool", name: "Cool", adjust: { saturation: -0.1, brightness: -0.03 } },
  { id: "vintage", name: "Vintage", adjust: { saturation: -0.2, contrast: -0.1, brightness: 0.05 } },
  { id: "bright", name: "Bright", adjust: { brightness: 0.18 } },
  { id: "dramatic", name: "Dramatic", adjust: { contrast: 0.22 } },
];

const STICKER_SET = ["😎", "✨", "❤️", "🎉", "🌟", "🔥", "😂", "🍀"];

const AI_FEATURES = [
  { id: "bgremove", label: "Background Remove", icon: "image-off-outline", hint: "Cut subject from background" },
  { id: "magiceraser", label: "Magic Eraser", icon: "eraser-variant", hint: "Brush to remove objects" },
  { id: "genfill", label: "Generative Fill", icon: "sparkles", hint: "Type what to add or extend" },
  { id: "autotune", label: "Auto Enhance", icon: "auto-fix", hint: "One-tap smart enhance" },
  { id: "style", label: "Style Transfer", icon: "palette-outline", hint: "Apply AI art styles" },
  { id: "upscale", label: "Upscale x2", icon: "arrow-expand", hint: "Sharper, larger image" },
  { id: "caption", label: "AI Caption", icon: "robot-outline", hint: "Suggests captions & hashtags" },
];

const AI_STYLES = ["Cinematic", "Anime", "Watercolor", "Noir", "Cyberpunk", "Retro Film"];

export default function EditorScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { imageUri } = route.params || {};

  const [baseUri, setBaseUri] = useState(null);
  const [uri, setUri] = useState(null);
  const [undoStack, setUndoStack] = useState([]);

  const [imgNatural, setImgNatural] = useState({ w: 0, h: 0 });
  const [imgFrame, setImgFrame] = useState({ x: 0, y: 0, w: 0, h: 0 });

  const [activeTool, setActiveTool] = useState(null); 

  const [cropRect, setCropRect] = useState({ x: 40, y: 40, w: 220, h: 160 });
  const [cropping, setCropping] = useState(false);

  const [texts, setTexts] = useState([]);    
  const [stickers, setStickers] = useState([]); 
  const [selectedOverlay, setSelectedOverlay] = useState(null);

  const [retouch, setRetouch] = useState({ brightness: 0, contrast: 0, saturation: 0 });
  const [retouchBaseUri, setRetouchBaseUri] = useState(null);
  const retouchTimer = useRef(null);

  const viewShotRef = useRef(null);

  const [aiFeature, setAiFeature] = useState("bgremove");
  const [aiPrompt, setAiPrompt] = useState("");       
  const [aiEraseSize, setAiEraseSize] = useState(28);  
  const [aiStrength, setAiStrength] = useState(0.6);    
  const [aiStyle, setAiStyle] = useState(AI_STYLES[0]); 
  const [aiBusy, setAiBusy] = useState(false);         

  useEffect(() => {
    if (imageUri) {
      setBaseUri(imageUri);
      setUri(imageUri);
      RNImage.getSize(imageUri, (w, h) => setImgNatural({ w, h }), () => {});
    }
  }, [imageUri]);

  const pushUndo = (prevUri) => {
    if (!prevUri) return;
    setUndoStack((s) => [prevUri, ...s].slice(0, 30));
  };

  const onUndo = () => {
    if (undoStack.length === 0) return;
    const [prev, ...rest] = undoStack;
    setUndoStack(rest);
    setUri(prev);
  };

  const toImageCropRect = () => {
    const scaleX = imgNatural.w / imgFrame.w;
    const scaleY = imgNatural.h / imgFrame.h;
    const x = Math.max(cropRect.x - imgFrame.x, 0) * scaleX;
    const y = Math.max(cropRect.y - imgFrame.y, 0) * scaleY;
    const w = Math.min(cropRect.w, imgFrame.w) * scaleX;
    const h = Math.min(cropRect.h, imgFrame.h) * scaleY;
    return { originX: Math.max(0, x), originY: Math.max(0, y), width: Math.max(1, w), height: Math.max(1, h) };
  };

  // ---------- CROP ----------
  const startCrop = () => {
    if (!uri) return;
    setActiveTool("crop");
    setCropping(true);
  };
  const applyCrop = async () => {
    if (!uri) return;
    try {
      pushUndo(uri);
      const crop = toImageCropRect();
      const res = await ImageManipulator.manipulateAsync(
        uri,
        [{ crop }],
        { compress: 1, format: ImageManipulator.SaveFormat.PNG }
      );
      setUri(res.uri);
      setCropping(false);
      setActiveTool(null);
    } catch (e) {
      Alert.alert("Crop failed", String(e));
    }
  };
  const cancelCrop = () => {
    setCropping(false);
    setActiveTool(null);
  };

  // ---------- EFFECTS ----------
  const applyEffect = async (preset) => {
    if (!uri) return;
    try {
      pushUndo(uri);
      const res = await ImageManipulator.manipulateAsync(
        uri,
        [{ adjust: preset.adjust }],
        { compress: 1, format: ImageManipulator.SaveFormat.PNG }
      );
      setUri(res.uri);
    } catch (e) {
      Alert.alert("Effect failed", String(e));
    }
  };

  const enterRetouch = () => {
    if (!uri) return;
    setActiveTool("retouch");
    setRetouchBaseUri(uri);
    setRetouch({ brightness: 0, contrast: 0, saturation: 0 });
  };

  const liveRetouch = async (vals) => {
    if (!retouchBaseUri) return;
    const next = { ...retouch, ...vals };
    setRetouch(next);

    if (retouchTimer.current) clearTimeout(retouchTimer.current);
    retouchTimer.current = setTimeout(async () => {
      try {
        const res = await ImageManipulator.manipulateAsync(
          retouchBaseUri,
          [{ adjust: next }],
          { compress: 1, format: ImageManipulator.SaveFormat.PNG }
        );
        setUri(res.uri);
      } catch {}
    }, 120);
  };

  const applyRetouch = () => {
    if (!retouchBaseUri || !uri) {
      setActiveTool(null);
      return;
    }
    pushUndo(retouchBaseUri);
    setRetouchBaseUri(null);
    setActiveTool(null);
  };
  const cancelRetouch = () => {
    if (retouchBaseUri) setUri(retouchBaseUri);
    setRetouchBaseUri(null);
    setActiveTool(null);
  };

  const addText = () => {
    const id = String(Date.now());
    setTexts((t) => [...t, { id, text: "Double-tap to edit", x: 60, y: 60, size: 22, color: "#ffffff" }]);
    setSelectedOverlay({ kind: "text", id });
  };

  const addSticker = (glyph) => {
    const id = String(Date.now());
    setStickers((s) => [...s, { id, glyph, x: 80, y: 80, size: 48 }]);
    setSelectedOverlay({ kind: "sticker", id });
  };

  const bakeOverlays = async () => {
    if (!uri) return;
    try {
      pushUndo(uri);
      const snap = viewShotRef.current && viewShotRef.current.capture
        ? await viewShotRef.current.capture()
        : null;
      if (snap) setUri(snap);
      setTexts([]);
      setStickers([]);
      setSelectedOverlay(null);
      Alert.alert("Saved", "Edits baked into the photo.");
    } catch (e) {
      Alert.alert("Save failed", String(e));
    }
  };

  const makePan = (kind, id) => {
    let startX = 0;
    let startY = 0;
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderGrant: (_, g) => {
        setSelectedOverlay({ kind, id });
        startX = g.dx;
        startY = g.dy;
      },
      onPanResponderMove: (_, g) => {
        const dx = g.dx - startX;
        const dy = g.dy - startY;
        if (kind === "text") {
          setTexts((arr) =>
            arr.map((t) => (t.id === id ? { ...t, x: t.x + dx, y: t.y + dy } : t))
          );
        } else {
          setStickers((arr) =>
            arr.map((s) => (s.id === id ? { ...s, x: s.x + dx, y: s.y + dy } : s))
          );
        }
        startX = g.dx;
        startY = g.dy;
      },
    });
  };

  const cropPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        setCropRect((r) => ({
          ...r,
          x: Math.min(Math.max(r.x + g.dx, imgFrame.x), imgFrame.x + imgFrame.w - r.w),
          y: Math.min(Math.max(r.y + g.dy, imgFrame.y), imgFrame.y + imgFrame.h - r.h),
        }));
      },
    })
  ).current;

  const handlePan = (corner) =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, g) => {
        setCropRect((r) => {
          let { x, y, w, h } = r;
          const minSize = 50;
          if (corner === "tl") {
            x = Math.min(Math.max(x + g.dx, imgFrame.x), x + w - minSize);
            y = Math.min(Math.max(y + g.dy, imgFrame.y), y + h - minSize);
            w = r.w + (r.x - x);
            h = r.h + (r.y - y);
          } else if (corner === "tr") {
            const nx = r.x;
            y = Math.min(Math.max(y + g.dy, imgFrame.y), y + h - minSize);
            w = Math.max(minSize, r.w + g.dx);
            h = r.h + (r.y - y);
            x = nx;
          } else if (corner === "bl") {
            const ny = r.y;
            x = Math.min(Math.max(x + g.dx, imgFrame.x), x + w - minSize);
            w = r.w + (r.x - x);
            h = Math.max(minSize, r.h + g.dy);
            y = ny;
          } else {
            w = Math.max(minSize, r.w + g.dx);
            h = Math.max(minSize, r.h + g.dy);
          }
          w = Math.min(w, imgFrame.x + imgFrame.w - x);
          h = Math.min(h, imgFrame.y + imgFrame.h - y);
          return { x, y, w, h };
        });
      },
    });

  const onImageLayout = (e) => {
    const { x, y, width, height } = e.nativeEvent.layout;
    setImgFrame({ x, y, w: width, h: height });
    setCropRect({
      x: x + width * 0.1,
      y: y + height * 0.1,
      w: width * 0.8,
      h: height * 0.6,
    });
  };

  const selectedText =
    selectedOverlay && selectedOverlay.kind === "text"
      ? texts.find((t) => t.id === selectedOverlay.id)
      : null;

  const selectedSticker =
    selectedOverlay && selectedOverlay.kind === "sticker"
      ? stickers.find((s) => s.id === selectedOverlay.id)
      : null;

  const fakeRun = (title, desc = "This is a non-functional demo.") => {
    if (!uri) return;
    setAiBusy(true);
    setTimeout(() => {
      setAiBusy(false);
      Alert.alert(`${title}`, `${desc}\n\n(Coming soon)`);
    }, 1000);
  };

  const runAiAction = () => {
    switch (aiFeature) {
      case "bgremove":
        fakeRun("AI Background Remove", "Would isolate the subject and make background transparent.");
        break;
      case "magiceraser":
        fakeRun("AI Magic Eraser", `Would remove brushed objects (Brush: ${aiEraseSize}px).`);
        break;
      case "genfill":
        fakeRun("AI Generative Fill", aiPrompt ? `Prompt: "${aiPrompt}"` : "Would fill/extend with prompt.");
        break;
      case "autotune":
        fakeRun("AI Auto Enhance", `Strength: ${Math.round(aiStrength * 100)}%`);
        break;
      case "style":
        fakeRun("AI Style Transfer", `Style: ${aiStyle} • Intensity: ${Math.round(aiStrength * 100)}%`);
        break;
      case "upscale":
        fakeRun("AI Upscale x2", "Would upscale and sharpen details.");
        break;
      case "caption":
        generateAISuggestions();
        break;
      default:
        break;
    }
  };

  const generateAISuggestions = () => {
    setAiBusy(true);
    setTimeout(() => {
      setAiBusy(false);
      setAiSuggestions([
        "Chasing light ✨",
        "Vibes and views.",
        "Unfiltered moments 📸",
        "Golden hour glow",
        "Made with Photoflow #photoflow #madeonmobile",
      ]);
    }, 900);
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.headerBtn}>
          <AntDesign name="arrowleft" size={22} color="#000" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Photo Editor</Text>
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          <TouchableOpacity onPress={onUndo} style={styles.headerBtn} disabled={!undoStack.length}>
            <MaterialIcons name="undo" size={22} color={undoStack.length ? "#000" : "#bbb"} />
          </TouchableOpacity>
          <TouchableOpacity onPress={bakeOverlays} style={styles.applyBtn}>
            <Text style={{ color: "#fff", fontWeight: "600" }}>Save</Text>
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.canvasOuter}>
        <ViewShot ref={viewShotRef} options={{ format: "png", quality: 1 }}>
          <View style={styles.canvas} onLayout={onImageLayout}>
            {uri ? (
              <>
                <Image source={{ uri }} style={styles.canvasImage} resizeMode="contain" />
                {aiBusy && (
                  <View style={styles.aiOverlay}>
                    <ActivityIndicator size="large" />
                    <Text style={{ marginTop: 8, color: "#000" }}>AI thinking… (demo)</Text>
                  </View>
                )}
              </>
            ) : (
              <Text>No image selected</Text>
            )}

            {texts.map((t) => {
              const pan = makePan("text", t.id);
              const isActive =
                selectedOverlay && selectedOverlay.kind === "text" && selectedOverlay.id === t.id;
              return (
                <View
                  key={t.id}
                  style={[styles.overlayItem, { left: t.x, top: t.y }]}
                  {...pan.panHandlers}
                >
                  {isActive ? (
                    <TextInput
                      value={t.text}
                      onChangeText={(val) =>
                        setTexts((arr) => arr.map((x) => (x.id === t.id ? { ...x, text: val } : x)))
                      }
                      style={{
                        fontSize: t.size,
                        color: t.color,
                        fontWeight: "700",
                        backgroundColor: "rgba(0,0,0,0.2)",
                        paddingHorizontal: 6,
                        borderRadius: 6,
                      }}
                      multiline
                    />
                  ) : (
                    <TouchableOpacity
                      onLongPress={() => setSelectedOverlay({ kind: "text", id: t.id })}
                      onPress={() => setSelectedOverlay({ kind: "text", id: t.id })}
                      activeOpacity={0.9}
                    >
                      <Text style={{ fontSize: t.size, color: t.color, fontWeight: "700" }}>
                        {t.text}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              );
            })}

            {stickers.map((s) => {
              const pan = makePan("sticker", s.id);
              return (
                <View key={s.id} style={[styles.overlayItem, { left: s.x, top: s.y }]} {...pan.panHandlers}>
                  <TouchableOpacity onPress={() => setSelectedOverlay({ kind: "sticker", id: s.id })}>
                    <Text style={{ fontSize: s.size }}>{s.glyph}</Text>
                  </TouchableOpacity>
                </View>
              );
            })}

            {cropping && (
              <>
                <View
                  style={[
                    styles.cropBox,
                    { left: cropRect.x, top: cropRect.y, width: cropRect.w, height: cropRect.h },
                  ]}
                  {...cropPan.panHandlers}
                />
                <View style={[styles.handle, { left: cropRect.x - 10, top: cropRect.y - 10 }]} {...handlePan("tl").panHandlers} />
                <View style={[styles.handle, { left: cropRect.x + cropRect.w - 10, top: cropRect.y - 10 }]} {...handlePan("tr").panHandlers} />
                <View style={[styles.handle, { left: cropRect.x - 10, top: cropRect.y + cropRect.h - 10 }]} {...handlePan("bl").panHandlers} />
                <View style={[styles.handle, { left: cropRect.x + cropRect.w - 10, top: cropRect.y + cropRect.h - 10 }]} {...handlePan("br").panHandlers} />
              </>
            )}
          </View>
        </ViewShot>
      </View>

      {activeTool === "effects" && (
        <View style={styles.panelRow}>
          {EFFECTS.map((e) => (
            <TouchableOpacity key={e.id} style={styles.effectBtn} onPress={() => applyEffect(e)}>
              <MaterialCommunityIcons name="image-filter-center-focus-weak" size={18} color="#000" />
              <Text style={styles.effectText}>{e.name}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {activeTool === "text" && (
        <View style={styles.panelCol}>
          <View style={styles.panelRow}>
            <TouchableOpacity style={styles.chip} onPress={addText}>
              <MaterialIcons name="text-fields" size={16} color="#000" />
              <Text style={styles.chipText}>Add Text</Text>
            </TouchableOpacity>
            {selectedText && (
              <>
                <TouchableOpacity
                  style={styles.chip}
                  onPress={() =>
                    setTexts((arr) => arr.filter((x) => x.id !== selectedText.id))
                  }
                >
                  <MaterialIcons name="delete" size={16} color="red" />
                  <Text style={[styles.chipText, { color: "red" }]}>Delete</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.chip}
                  onPress={() =>
                    setTexts((arr) =>
                      arr.map((x) =>
                        x.id === selectedText.id
                          ? { ...x, color: x.color === "#ffffff" ? "#000000" : "#ffffff" }
                          : x
                      )
                    )
                  }
                >
                  <MaterialCommunityIcons name="invert-colors" size={16} color="#000" />
                  <Text style={styles.chipText}>Invert</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
          {selectedText && (
            <View style={styles.sliderRow}>
              <Text style={styles.sliderLabel}>Size</Text>
              <Slider
                style={{ flex: 1 }}
                minimumValue={12}
                maximumValue={72}
                value={selectedText.size}
                onValueChange={(v) =>
                  setTexts((arr) => arr.map((x) => (x.id === selectedText.id ? { ...x, size: Math.round(v) } : x)))
                }
              />
            </View>
          )}
        </View>
      )}

      {activeTool === "retouch" && (
        <View style={styles.panelCol}>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderLabel}>Brightness</Text>
            <Slider style={{ flex: 1 }} minimumValue={-0.5} maximumValue={0.5} value={retouch.brightness} onValueChange={(v) => liveRetouch({ brightness: v })} />
          </View>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderLabel}>Contrast</Text>
            <Slider style={{ flex: 1 }} minimumValue={-0.5} maximumValue={0.5} value={retouch.contrast} onValueChange={(v) => liveRetouch({ contrast: v })} />
          </View>
          <View style={styles.sliderRow}>
            <Text style={styles.sliderLabel}>Saturation</Text>
            <Slider style={{ flex: 1 }} minimumValue={-1} maximumValue={1} value={retouch.saturation} onValueChange={(v) => liveRetouch({ saturation: v })} />
          </View>
          <View style={[styles.panelRow, { justifyContent: "flex-end" }]}>
            <TouchableOpacity onPress={cancelRetouch} style={[styles.smallBtn, { backgroundColor: "#eee" }]}>
              <Text>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={applyRetouch} style={[styles.smallBtn, { backgroundColor: "#000" }]}>
              <Text style={{ color: "#fff" }}>Apply</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {activeTool === "sticker" && (
        <View style={styles.panelRow}>
          {STICKER_SET.map((g) => (
            <TouchableOpacity key={g} style={styles.stickerBtn} onPress={() => addSticker(g)}>
              <Text style={{ fontSize: 22 }}>{g}</Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {activeTool === "crop" && (
        <View style={[styles.panelRow, { justifyContent: "flex-end" }]}>
          <TouchableOpacity onPress={cancelCrop} style={[styles.smallBtn, { backgroundColor: "#eee" }]}>
            <Text>Cancel</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={applyCrop} style={[styles.smallBtn, { backgroundColor: "#000" }]}>
            <Text style={{ color: "#fff" }}>Apply</Text>
          </TouchableOpacity>
        </View>
      )}

      {activeTool === "ai" && (
        <View style={[styles.panelCol, { paddingBottom: 6 }]}>
          {/* feature chips */}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 8 }}>
            {AI_FEATURES.map((f) => {
              const active = aiFeature === f.id;
              return (
                <TouchableOpacity
                  key={f.id}
                  style={[styles.chip, active && styles.aiActiveChip]}
                  onPress={() => setAiFeature(f.id)}
                >
                  <MaterialCommunityIcons name={f.icon} size={16} color="#000" />
                  <Text style={[styles.chipText, active && { fontWeight: "700" }]}>
                    {f.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {aiFeature === "genfill" && (
            <>
              <Text style={styles.aiHint}>Describe what to add/extend</Text>
              <TextInput
                placeholder="e.g., add a pink sky with soft clouds"
                placeholderTextColor="#999"
                value={aiPrompt}
                onChangeText={setAiPrompt}
                style={styles.aiInput}
              />
              <View style={styles.sliderRow}>
                <Text style={styles.sliderLabel}>Guidance</Text>
                <Slider style={{ flex: 1 }} minimumValue={0} maximumValue={1} value={aiStrength} onValueChange={setAiStrength} />
              </View>
            </>
          )}

          {aiFeature === "magiceraser" && (
            <>
              <Text style={styles.aiHint}>Brush over objects to remove</Text>
              <View style={styles.sliderRow}>
                <Text style={styles.sliderLabel}>Brush Size</Text>
                <Slider style={{ flex: 1 }} minimumValue={8} maximumValue={64} value={aiEraseSize} onValueChange={(v) => setAiEraseSize(Math.round(v))} />
              </View>
              <Text style={{ color: "#666", marginTop: -6, marginLeft: 88 }}>Selected: {aiEraseSize}px</Text>
            </>
          )}

          {aiFeature === "style" && (
            <>
              <Text style={styles.aiHint}>Pick an AI art style</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingRight: 8 }}>
                {AI_STYLES.map((s) => {
                  const active = aiStyle === s;
                  return (
                    <TouchableOpacity key={s} style={[styles.chip, active && styles.aiActiveChip]} onPress={() => setAiStyle(s)}>
                      <MaterialCommunityIcons name="brush-variant" size={16} color="#000" />
                      <Text style={[styles.chipText, active && { fontWeight: "700" }]}>{s}</Text>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
              <View style={styles.sliderRow}>
                <Text style={styles.sliderLabel}>Intensity</Text>
                <Slider style={{ flex: 1 }} minimumValue={0} maximumValue={1} value={aiStrength} onValueChange={setAiStrength} />
              </View>
            </>
          )}

          {aiFeature === "bgremove" && (
            <Text style={styles.aiHint}>Will isolate subject and make background transparent (preview only).</Text>
          )}

          {aiFeature === "autotune" && (
            <>
              <Text style={styles.aiHint}>Smartly balances tone & color</Text>
              <View style={styles.sliderRow}>
                <Text style={styles.sliderLabel}>Strength</Text>
                <Slider style={{ flex: 1 }} minimumValue={0} maximumValue={1} value={aiStrength} onValueChange={setAiStrength} />
              </View>
            </>
          )}

          {aiFeature === "upscale" && (
            <Text style={styles.aiHint}>Upscales to 2x with detail enhancement (demo).</Text>
          )}

          {aiFeature === "caption" && (
            <>
              <Text style={styles.aiHint}>Generate caption & hashtags</Text>
              <View style={[styles.panelRow, { paddingHorizontal: 0, borderTopWidth: 0 }]}>
                <TouchableOpacity
                  style={[styles.smallBtn, { backgroundColor: "#000" }]}
                  onPress={runAiAction}
                >
                  <Text style={{ color: "#fff" }}>Generate</Text>
                </TouchableOpacity>
              </View>
              {!!aiSuggestions.length && (
                <View style={{ gap: 8 }}>
                  {aiSuggestions.map((s, i) => (
                    <TouchableOpacity
                      key={i}
                      style={[styles.aiSuggest, { borderColor: "#eee" }]}
                      onPress={() => {
                      
                        const id = String(Date.now());
                        setTexts((t) => [...t, { id, text: s, x: 40, y: 40, size: 20, color: "#ffffff" }]);
                        setSelectedOverlay({ kind: "text", id });
                        Alert.alert("Added", "Caption placed as a text overlay.");
                      }}
                    >
                      <MaterialCommunityIcons name="format-quote-open" size={16} color="#000" />
                      <Text style={{ marginLeft: 8, color: "#000" }}>{s}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}

          <View style={[styles.panelRow, { justifyContent: "flex-end" }]}>
            <TouchableOpacity
              onPress={runAiAction}
              style={[styles.smallBtn, { backgroundColor: "#000" }]}
            >
              <Text style={{ color: "#fff" }}>
                {aiFeature === "caption" ? "Generate" : "Run (Demo)"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      <View style={styles.toolsWrapper}>
        <Tool icon={<MaterialIcons name="crop" size={20} color="black" />} label="Crop" onPress={startCrop} active={activeTool === "crop"} />
        <Tool icon={<MaterialCommunityIcons name="magic-staff" size={20} color="black" />} label="Effects" onPress={() => setActiveTool("effects")} active={activeTool === "effects"} />
        <Tool icon={<MaterialIcons name="text-fields" size={20} color="black" />} label="Text" onPress={() => setActiveTool("text")} active={activeTool === "text"} />
        <Tool icon={<MaterialCommunityIcons name="brush" size={20} color="black" />} label="Retouch" onPress={enterRetouch} active={activeTool === "retouch"} />
        <Tool icon={<MaterialCommunityIcons name="sticker-emoji" size={20} color="black" />} label="Stickers" onPress={() => setActiveTool("sticker")} active={activeTool === "sticker"} />
      
        <Tool icon={<MaterialCommunityIcons name="robot-outline" size={20} color="black" />} label="AI" onPress={() => setActiveTool("ai")} active={activeTool === "ai"} />
      </View>

      {activeTool === "sticker" && selectedSticker && (
        <View style={[styles.panelRow, { paddingBottom: 8 }]}>
          <Text style={styles.sliderLabel}>Size</Text>
          <Slider
            style={{ flex: 1 }}
            minimumValue={24}
            maximumValue={120}
            value={selectedSticker.size}
            onValueChange={(v) =>
              setStickers((arr) => arr.map((x) => (x.id === selectedSticker.id ? { ...x, size: Math.round(v) } : x)))
            }
          />
          <TouchableOpacity
            style={[styles.smallBtn, { backgroundColor: "#eee", marginLeft: 8 }]}
            onPress={() => setStickers((arr) => arr.filter((x) => x.id !== selectedSticker.id))}
          >
            <Text>Delete</Text>
          </TouchableOpacity>
        </View>
      )}
    </SafeAreaView>
  );
}

const Tool = ({ icon, label, onPress, active }) => (
  <TouchableOpacity onPress={onPress} style={[styles.toolBtn, active && styles.toolActive]}>
    <View style={{ alignItems: "center" }}>{icon}</View>
    <Text style={styles.toolText}>{label}</Text>
  </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },

  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 14,
    paddingTop: 6,
    justifyContent: "space-between",
  },
  headerBtn: { padding: 8 },
  headerTitle: { fontSize: 20, fontWeight: "700", color: "#000", flex: 1, marginLeft: 6 },

  applyBtn: {
    backgroundColor: "#000",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    marginLeft: 6,
  },

  canvasOuter: { flex: 1, alignItems: "center", justifyContent: "center" },
  canvas: { width: SCREEN_W, height: SCREEN_W * 1.2, backgroundColor: "#fff" },
  canvasImage: { width: "100%", height: "100%" },
  overlayItem: { position: "absolute" },

  cropBox: {
    position: "absolute",
    borderWidth: 2,
    borderColor: "#00A3FF",
    backgroundColor: "rgba(0,163,255,0.1)",
  },
  handle: {
    position: "absolute",
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#00A3FF",
    borderWidth: 2,
    borderColor: "#fff",
  },

  panelRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#fff",
  },
  panelCol: {
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    backgroundColor: "#fff",
    gap: 10,
  },
  effectBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    marginRight: 8,
    backgroundColor: "#fff",
    alignItems: "center",
  },
  effectText: { fontSize: 12, marginTop: 4, color: "#000" },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 8,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    backgroundColor: "#fff",
    marginRight: 8,
  },
  chipText: { marginLeft: 6, color: "#000" },

  sliderRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  sliderLabel: { width: 88, color: "#000" },

  toolsWrapper: {
    flexDirection: "row",
    justifyContent: "space-around",
    backgroundColor: "#fff",
    paddingVertical: 10,
    borderTopWidth: 1,
    borderTopColor: "#eee",
    elevation: 3,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  toolBtn: { alignItems: "center", flex: 1, paddingVertical: 4 },
  toolText: { fontSize: 11, color: "#000", marginTop: 2 },
  toolActive: { backgroundColor: "rgba(0,0,0,0.04)", borderRadius: 12 },

  smallBtn: { paddingHorizontal: 12, paddingVertical: 8, borderRadius: 10, marginLeft: 8 },
  stickerBtn: {
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#eee",
    marginRight: 8,
    backgroundColor: "#fff",
    alignItems: "center",
  },

  aiOverlay: {
    position: "absolute",
    left: 0, right: 0, top: 0, bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.5)",
  },
  aiActiveChip: {
    backgroundColor: "rgba(0,0,0,0.06)",
    borderColor: "#ddd",
  },
  aiHint: { color: "#666" },
  aiInput: {
    borderWidth: 1,
    borderColor: "#eee",
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: "#000",
  },
  aiSuggest: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: 10,
    borderWidth: 1,
    backgroundColor: "#fff",
    flexDirection: "row",
    alignItems: "center",
  },
});
