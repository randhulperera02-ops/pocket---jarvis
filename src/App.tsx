import { useEffect, useRef, useState } from 'react';
import {
  Alert, FlatList, KeyboardAvoidingView, Pressable, StyleSheet, Text, TextInput, View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { Model, MODELS } from './models';
import { ensureModel, loadChat, Msg, saveChat, savedModelId } from './store';
import { loadModel, reply, stop } from './engine';

type Stage = 'starting' | 'choose' | 'downloading' | 'loading' | 'chat';

export default function App() {
  const [stage, setStage] = useState<Stage>('starting');
  const [progress, setProgress] = useState(0);
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const list = useRef<FlatList<Msg>>(null);

  async function start(model: Model) {
    try {
      setProgress(0);
      setStage('downloading');
      const path = await ensureModel(model, setProgress);
      setStage('loading');
      await loadModel(path);
      setStage('chat');
    } catch (e) {
      Alert.alert('Could not start the model', String(e));
      setStage('choose');
    }
  }

  useEffect(() => {
    (async () => {
      setMessages(await loadChat());
      const id = await savedModelId();
      const model = MODELS.find((m) => m.id === id);
      if (model) await start(model);
      else setStage('choose');
    })();
  }, []);

  async function send() {
    const text = input.trim();
    if (!text || busy) return;
    const history: Msg[] = [...messages, { role: 'user', content: text }];
    const show = (answer: string) =>
      setMessages([...history, { role: 'assistant', content: answer }]);
    setInput('');
    setBusy(true);
    show('…');
    try {
      const answer = await reply(history, show);
      show(answer);
      await saveChat([...history, { role: 'assistant', content: answer }]);
    } catch (e) {
      show(`Something went wrong: ${String(e)}`);
    } finally {
      setBusy(false);
    }
  }

  function clear() {
    setMessages([]);
    saveChat([]);
  }

  return (
    <SafeAreaProvider>
      <SafeAreaView style={s.screen}>
        <StatusBar style="light" />
        <KeyboardAvoidingView style={s.fill} behavior="padding">
          <View style={s.header}>
            <Text style={s.title}>Jarvis</Text>
            {stage === 'chat' && !busy && (
              <View style={s.row}>
                <Pressable onPress={() => setStage('choose')}><Text style={s.link}>Model</Text></Pressable>
                <Pressable onPress={clear}><Text style={s.link}>Clear</Text></Pressable>
              </View>
            )}
          </View>

          {stage === 'choose' && (
            <View style={s.center}>
              <Text style={s.text}>Pick a model. It downloads once (use Wi-Fi), then works offline.</Text>
              {MODELS.map((m) => (
                <Pressable key={m.id} style={s.card} onPress={() => start(m)}>
                  <Text style={s.cardTitle}>{m.name}</Text>
                  <Text style={s.muted}>{m.note}</Text>
                </Pressable>
              ))}
            </View>
          )}

          {(stage === 'starting' || stage === 'loading' || stage === 'downloading') && (
            <View style={s.center}>
              <Text style={s.text}>
                {stage === 'downloading'
                  ? `Downloading ${Math.round(progress * 100)}%. Keep the app open.`
                  : 'Waking Jarvis…'}
              </Text>
            </View>
          )}

          {stage === 'chat' && (
            <>
              <FlatList
                ref={list}
                style={s.fill}
                data={messages}
                keyExtractor={(_, i) => String(i)}
                onContentSizeChange={() => list.current?.scrollToEnd()}
                renderItem={({ item }) => (
                  <View style={[s.bubble, item.role === 'user' ? s.mine : s.theirs]}>
                    <Text style={s.text} selectable>{item.content}</Text>
                  </View>
                )}
              />
              <View style={s.composer}>
                <TextInput
                  style={s.input}
                  value={input}
                  onChangeText={setInput}
                  placeholder="Ask Jarvis"
                  placeholderTextColor="#7d8899"
                  multiline
                />
                <Pressable style={s.button} onPress={busy ? stop : send}>
                  <Text style={s.buttonText}>{busy ? 'Stop' : 'Send'}</Text>
                </Pressable>
              </View>
            </>
          )}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#0d1117' },
  fill: { flex: 1 },
  row: { flexDirection: 'row', gap: 20 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 16 },
  title: { color: '#fff', fontSize: 22, fontWeight: '700' },
  link: { color: '#58a6ff', fontSize: 16 },
  center: { flex: 1, justifyContent: 'center', padding: 24, gap: 14 },
  text: { color: '#e6edf3', fontSize: 16, lineHeight: 23 },
  muted: { color: '#8b949e', marginTop: 4 },
  card: { backgroundColor: '#161b22', borderRadius: 14, padding: 18 },
  cardTitle: { color: '#fff', fontSize: 17, fontWeight: '600' },
  bubble: { marginHorizontal: 12, marginVertical: 5, padding: 12, borderRadius: 14, maxWidth: '85%' },
  mine: { backgroundColor: '#1f6feb', alignSelf: 'flex-end' },
  theirs: { backgroundColor: '#161b22', alignSelf: 'flex-start' },
  composer: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, padding: 12 },
  input: { flex: 1, color: '#fff', backgroundColor: '#161b22', borderRadius: 14, padding: 12, maxHeight: 120 },
  button: { backgroundColor: '#1f6feb', borderRadius: 14, paddingHorizontal: 18, paddingVertical: 14 },
  buttonText: { color: '#fff', fontWeight: '600' },
});
