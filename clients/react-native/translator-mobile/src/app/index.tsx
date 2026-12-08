import React, { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  useColorScheme,
} from "react-native";
import * as Speech from "expo-speech";
import * as Clipboard from "expo-clipboard";

// --- API config --------------------------------------------------------------
const API_URL =
  "http://localhost:8080/translator-restfull-webservice-1.0-SNAPSHOT/api/translator/translate";
const API_USER = "taha";
const API_PASS = "2004";

const TARGET_LANGUAGE = "Moroccan Darija";
const SOURCES = ["Auto-detect", "English", "French", "Spanish", "Arabic"];

function getAuthorizationHeader(): string {
  return "Basic " + btoa(`${API_USER}:${API_PASS}`);
}

// --- Theme -------------------------------------------------------------------
const PALETTES = {
  light: {
    bg: "#F5F6F3",
    card: "#FFFFFF",
    border: "#E4E7E1",
    fg: "#141714",
    muted: "#7A817A",
    accent: "#0E7C66",
    accentText: "#FFFFFF",
    accentSoft: "#E3F2EE",
    danger: "#B3261E",
    dangerBg: "#FBECEA",
  },
  dark: {
    bg: "#0E1110",
    card: "#171B19",
    border: "#262C29",
    fg: "#ECEFEC",
    muted: "#8A918A",
    accent: "#3CCB9F",
    accentText: "#07241B",
    accentSoft: "#16302A",
    danger: "#F2B8B5",
    dangerBg: "#2E1B1A",
  },
};
type Palette = typeof PALETTES.light;

export default function HomeScreen() {
  // Render the light theme on the server and on the first client render, then switch.
  // This avoids the "tree hydrated but some attributes didn't match" error on Expo web.
  const systemScheme = useColorScheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const c = PALETTES[mounted && systemScheme === "dark" ? "dark" : "light"];
  const s = makeStyles(c);

  const [source, setSource] = useState("English");
  const [inputText, setInputText] = useState("");
  const [translatedText, setTranslatedText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const translate = async () => {
    const text = inputText.trim();
    if (!text) {
      setError("Enter some text to translate.");
      return;
    }

    try {
      setLoading(true);
      setError("");
      setTranslatedText("");
      Speech.stop();

      const response = await fetch(API_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: getAuthorizationHeader(),
        },
        body: JSON.stringify({
          text,
          sourceLanguage: source,
          targetLanguage: TARGET_LANGUAGE,
        }),
      });

      const responseText = await response.text();

      if (response.status === 401 || response.status === 403) {
        throw new Error("Wrong username or password.");
      }
      if (!response.ok) {
        throw new Error(`Server error (${response.status}).`);
      }

      const data = JSON.parse(responseText);
      if (!data.translatedText) {
        throw new Error("The response had no translation.");
      }
      setTranslatedText(data.translatedText);
    } catch (err) {
      console.error("Translation error:", err);
      setError(
        err instanceof TypeError
          ? "Can't reach the server. Is it running?"
          : err instanceof Error
          ? err.message
          : "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const copyTranslation = async () => {
    if (!translatedText) return;
    await Clipboard.setStringAsync(translatedText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1400);
  };

  const speakTranslation = () => {
    if (!translatedText) return;
    Speech.stop();
    Speech.speak(translatedText, { language: "ar", rate: 0.9 });
  };

  const clearAll = () => {
    setInputText("");
    setTranslatedText("");
    setError("");
    Speech.stop();
  };

  return (
    <KeyboardAvoidingView
      style={s.screen}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={s.scroll}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={s.container}>
          {/* Header */}
          <View style={s.header}>
            <View style={s.logo}>
              <Text style={s.logoText}>د</Text>
            </View>
            <View style={s.headerText}>
              <Text style={s.title}>Darija Translator</Text>
              <Text style={s.subtitle}>
                {source} → {TARGET_LANGUAGE}
              </Text>
            </View>
          </View>

          {/* Languages */}
          <View style={s.card}>
            <Text style={s.label}>FROM</Text>
            <View style={s.chips}>
              {SOURCES.map((lang) => {
                const active = lang === source;
                return (
                  <Pressable
                    key={lang}
                    onPress={() => setSource(lang)}
                    style={[s.chip, active && s.chipActive]}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                  >
                    <Text style={[s.chipText, active && s.chipTextActive]}>
                      {lang}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={s.divider} />

            <View style={s.toRow}>
              <Text style={s.label}>TO</Text>
              <Text style={s.toValue}>🇲🇦  Moroccan Darija</Text>
            </View>
          </View>

          {/* Input */}
          <View style={s.card}>
            <View style={s.cardHeader}>
              <Text style={s.cardTitle}>Your text</Text>
              <Text style={s.muted}>{inputText.length} / 2000</Text>
            </View>

            <TextInput
              style={s.input}
              placeholder="Type or paste text to translate…"
              placeholderTextColor={c.muted}
              value={inputText}
              onChangeText={(v) => {
                setInputText(v);
                setError("");
              }}
              multiline
              textAlignVertical="top"
              maxLength={2000}
              accessibilityLabel="Text to translate"
            />

            {inputText.length > 0 && (
              <Pressable onPress={clearAll} hitSlop={8} style={s.clear}>
                <Text style={s.clearText}>Clear</Text>
              </Pressable>
            )}
          </View>

          {/* Translate */}
          <Pressable
            onPress={translate}
            disabled={loading}
            style={({ pressed }) => [
              s.primary,
              (loading || pressed) && s.dimmed,
            ]}
            accessibilityRole="button"
          >
            {loading ? (
              <ActivityIndicator size="small" color={c.accentText} />
            ) : (
              <Text style={s.primaryText}>Translate</Text>
            )}
          </Pressable>

          {/* Error */}
          {error ? (
            <View style={s.errorCard} accessibilityRole="alert">
              <Text style={s.errorText}>{error}</Text>
            </View>
          ) : null}

          {/* Result */}
          {translatedText ? (
            <View style={[s.card, s.resultCard]}>
              <View style={s.resultHeader}>
                <View style={s.dot} />
                <Text style={s.label}>DARIJA</Text>
              </View>

              <Text style={s.output} selectable>
                {translatedText}
              </Text>

              <View style={s.divider} />

              <View style={s.actions}>
                <Pressable onPress={copyTranslation} style={s.soft}>
                  <Text style={s.softText}>{copied ? "Copied ✓" : "Copy"}</Text>
                </Pressable>
                <Pressable onPress={speakTranslation} style={s.soft}>
                  <Text style={s.softText}>Listen</Text>
                </Pressable>
              </View>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const makeStyles = (c: Palette) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: c.bg },
    scroll: { flexGrow: 1 },
    container: {
      width: "100%",
      maxWidth: 560,
      alignSelf: "center",
      paddingHorizontal: 18,
      paddingTop: Platform.OS === "web" ? 24 : 60,
      paddingBottom: 40,
      gap: 14,
    },

    // header
    header: { flexDirection: "row", alignItems: "center", gap: 12, marginBottom: 4 },
    logo: {
      width: 42,
      height: 42,
      borderRadius: 13,
      backgroundColor: c.accent,
      alignItems: "center",
      justifyContent: "center",
    },
    logoText: { color: c.accentText, fontSize: 22, fontWeight: "700" },
    headerText: { flex: 1 },
    title: { color: c.fg, fontSize: 18, fontWeight: "700", letterSpacing: 0.2 },
    subtitle: { color: c.muted, fontSize: 12, marginTop: 2 },

    // cards
    card: {
      backgroundColor: c.card,
      borderRadius: 16,
      borderWidth: 1,
      borderColor: c.border,
      padding: 16,
    },
    label: { color: c.muted, fontSize: 11, fontWeight: "700", letterSpacing: 1.2 },
    muted: { color: c.muted, fontSize: 12 },
    divider: { height: 1, backgroundColor: c.border, marginVertical: 14 },

    // languages
    chips: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 10 },
    chip: {
      borderWidth: 1,
      borderColor: c.border,
      borderRadius: 999,
      paddingHorizontal: 13,
      paddingVertical: 7,
    },
    chipActive: { backgroundColor: c.accent, borderColor: c.accent },
    chipText: { color: c.fg, fontSize: 13 },
    chipTextActive: { color: c.accentText, fontWeight: "600" },
    toRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between" },
    toValue: { color: c.fg, fontSize: 14, fontWeight: "600" },

    // input
    cardHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    cardTitle: { color: c.fg, fontSize: 15, fontWeight: "700" },
    input: {
      color: c.fg,
      fontSize: 16,
      lineHeight: 24,
      minHeight: 120,
      padding: 0,
      ...(Platform.OS === "web" ? ({ outlineStyle: "none" } as object) : null),
    },
    clear: { alignSelf: "flex-start", marginTop: 10 },
    clearText: { color: c.accent, fontSize: 13, fontWeight: "600" },

    // buttons
    primary: {
      backgroundColor: c.accent,
      borderRadius: 14,
      height: 52,
      alignItems: "center",
      justifyContent: "center",
    },
    primaryText: { color: c.accentText, fontSize: 16, fontWeight: "700", letterSpacing: 0.3 },
    dimmed: { opacity: 0.6 },
    soft: {
      backgroundColor: c.accentSoft,
      borderRadius: 10,
      paddingHorizontal: 16,
      paddingVertical: 9,
    },
    softText: { color: c.accent, fontSize: 13, fontWeight: "700" },

    // error
    errorCard: {
      backgroundColor: c.dangerBg,
      borderRadius: 12,
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    errorText: { color: c.danger, fontSize: 13 },

    // result
    resultCard: { borderColor: c.accent },
    resultHeader: { flexDirection: "row", alignItems: "center", gap: 8 },
    dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: c.accent },
    output: {
      color: c.fg,
      fontSize: 26,
      lineHeight: 44,
      textAlign: "right",
      writingDirection: "rtl",
      marginTop: 14,
    },
    actions: { flexDirection: "row", gap: 8 },
  });