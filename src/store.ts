import * as FS from 'expo-file-system/legacy';
import { Model } from './models';

export type Msg = { role: 'user' | 'assistant'; content: string };

const dir = FS.documentDirectory!;
const chatFile = dir + 'chat.json';
const choiceFile = dir + 'model.txt';

export const modelPath = (m: Model) => `${dir}${m.id}.gguf`;

export async function savedModelId(): Promise<string | null> {
  try {
    return await FS.readAsStringAsync(choiceFile);
  } catch {
    return null;
  }
}

/** Downloads to a .part file first, so a cut-off download is never loaded. */
export async function ensureModel(m: Model, onProgress: (fraction: number) => void) {
  const target = modelPath(m);
  if (!(await FS.getInfoAsync(target)).exists) {
    const part = target + '.part';
    const task = FS.createDownloadResumable(m.url, part, {}, (p) => {
      const total = p.totalBytesExpectedToWrite > 0 ? p.totalBytesExpectedToWrite : m.bytes;
      onProgress(Math.min(1, p.totalBytesWritten / total));
    });
    const result = await task.downloadAsync();
    if (!result || result.status !== 200) {
      await FS.deleteAsync(part, { idempotent: true });
      throw new Error(`Download failed (${result?.status ?? 'cancelled'})`);
    }
    await FS.moveAsync({ from: part, to: target });
  }
  await FS.writeAsStringAsync(choiceFile, m.id);
  return target;
}

export async function loadChat(): Promise<Msg[]> {
  try {
    return JSON.parse(await FS.readAsStringAsync(chatFile));
  } catch {
    return [];
  }
}

export const saveChat = (messages: Msg[]) =>
  FS.writeAsStringAsync(chatFile, JSON.stringify(messages));
