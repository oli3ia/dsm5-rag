import React, { useState, useRef, useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

// Point this at your machine's local IP when testing on a real device.
// For iOS Simulator or Android Emulator use http://localhost:8000
const API_BASE = "http://localhost:8000";

interface Source {
  page: number | string;
  snippet: string;
}

interface Message {
  id: string;
  role: "user" | "assistant";
  text: string;
  sources?: Source[];
  error?: boolean;
}

export default function App() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "0",
      role: "assistant",
      text: "Hello! I'm your DSM-5 reference assistant. Ask me about any psychological disorder, diagnostic criteria, specifiers, or anything else from the DSM-5.",
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const listRef = useRef<FlatList>(null);

  const sendMessage = useCallback(async () => {
    const question = input.trim();
    if (!question || loading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      role: "user",
      text: question,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      if (!res.ok) {
        throw new Error(`Server error: ${res.status}`);
      }

      const data = await res.json();

      const assistantMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        text: data.answer,
        sources: data.sources,
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err: any) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        role: "assistant",
        text: `Error: ${err.message}. Make sure the backend is running at ${API_BASE}.`,
        error: true,
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setLoading(false);
    }
  }, [input, loading]);

  const renderItem = ({ item }: { item: Message }) => {
    const isUser = item.role === "user";
    return (
      <View style={[styles.bubbleRow, isUser ? styles.rowRight : styles.rowLeft]}>
        {!isUser && (
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>DSM</Text>
          </View>
        )}
        <View
          style={[
            styles.bubble,
            isUser ? styles.userBubble : styles.assistantBubble,
            item.error && styles.errorBubble,
          ]}
        >
          <Text style={[styles.bubbleText, isUser && styles.userBubbleText]}>
            {item.text}
          </Text>
          {item.sources && item.sources.length > 0 && (
            <View style={styles.sources}>
              <Text style={styles.sourcesLabel}>Sources</Text>
              {item.sources.map((s, i) => (
                <View key={i} style={styles.sourceItem}>
                  <Text style={styles.sourcePage}>Page {s.page}</Text>
                  <Text style={styles.sourceSnippet} numberOfLines={2}>
                    {s.snippet}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#1a1a2e" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>DSM-5 Assistant</Text>
        <Text style={styles.headerSub}>Powered by Llama + ChromaDB</Text>
      </View>

      <FlatList
        ref={listRef}
        data={messages}
        keyExtractor={(m) => m.id}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        onContentSizeChange={() =>
          listRef.current?.scrollToEnd({ animated: true })
        }
      />

      {loading && (
        <View style={styles.loadingRow}>
          <ActivityIndicator color="#7c83fd" size="small" />
          <Text style={styles.loadingText}>Searching DSM-5...</Text>
        </View>
      )}

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        keyboardVerticalOffset={90}
      >
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            value={input}
            onChangeText={setInput}
            placeholder="Ask about a disorder or criteria..."
            placeholderTextColor="#666"
            multiline
            maxLength={500}
            returnKeyType="send"
            onSubmitEditing={sendMessage}
            blurOnSubmit
          />
          <Pressable
            style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!input.trim() || loading}
          >
            <Text style={styles.sendBtnText}>→</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const DARK_BG = "#0f0f1a";
const CARD_BG = "#1a1a2e";
const ACCENT = "#7c83fd";
const TEXT = "#e8e8f0";
const MUTED = "#888";

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: DARK_BG },
  header: {
    backgroundColor: CARD_BG,
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#2a2a40",
  },
  headerTitle: { color: TEXT, fontSize: 18, fontWeight: "700" },
  headerSub: { color: MUTED, fontSize: 12, marginTop: 2 },
  list: { padding: 12, paddingBottom: 8 },
  bubbleRow: { flexDirection: "row", marginBottom: 14, alignItems: "flex-end" },
  rowLeft: { justifyContent: "flex-start" },
  rowRight: { justifyContent: "flex-end" },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: ACCENT,
    alignItems: "center",
    justifyContent: "center",
    marginRight: 8,
  },
  avatarText: { color: "#fff", fontSize: 10, fontWeight: "700" },
  bubble: {
    maxWidth: "80%",
    borderRadius: 16,
    padding: 12,
  },
  userBubble: {
    backgroundColor: ACCENT,
    borderBottomRightRadius: 4,
  },
  assistantBubble: {
    backgroundColor: CARD_BG,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: "#2a2a40",
  },
  errorBubble: { borderColor: "#e74c3c", backgroundColor: "#2d0a0a" },
  bubbleText: { color: TEXT, fontSize: 15, lineHeight: 22 },
  userBubbleText: { color: "#fff" },
  sources: { marginTop: 10, borderTopWidth: 1, borderTopColor: "#2a2a40", paddingTop: 8 },
  sourcesLabel: { color: MUTED, fontSize: 11, fontWeight: "600", marginBottom: 4, textTransform: "uppercase", letterSpacing: 0.5 },
  sourceItem: { marginBottom: 6 },
  sourcePage: { color: ACCENT, fontSize: 11, fontWeight: "600" },
  sourceSnippet: { color: MUTED, fontSize: 11, lineHeight: 16 },
  loadingRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 8,
  },
  loadingText: { color: MUTED, fontSize: 13 },
  inputRow: {
    flexDirection: "row",
    alignItems: "flex-end",
    padding: 12,
    paddingBottom: 20,
    backgroundColor: CARD_BG,
    borderTopWidth: 1,
    borderTopColor: "#2a2a40",
    gap: 10,
  },
  input: {
    flex: 1,
    backgroundColor: "#0f0f1a",
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 10,
    color: TEXT,
    fontSize: 15,
    maxHeight: 100,
    borderWidth: 1,
    borderColor: "#2a2a40",
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: ACCENT,
    alignItems: "center",
    justifyContent: "center",
  },
  sendBtnDisabled: { backgroundColor: "#3a3a50" },
  sendBtnText: { color: "#fff", fontSize: 20, fontWeight: "700" },
});
