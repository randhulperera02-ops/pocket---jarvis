import { initLlama, LlamaContext } from 'llama.rn';
import { Msg } from './store';

const SYSTEM =
  'You are Jarvis, a helpful assistant running offline on the user\'s phone. ' +
  'Answer briefly and clearly. If you do not know something, say so.';

// Only recent turns are sent, so long chats still fit in the model's memory.
const HISTORY = 8;

let context: LlamaContext | null = null;

export async function loadModel(path: string) {
  await context?.release();
  context = null;
  context = await initLlama({ model: path, n_ctx: 4096, n_gpu_layers: 0 });
}

export async function reply(history: Msg[], onText: (text: string) => void) {
  if (!context) throw new Error('Model is not loaded');
  let text = '';
  const result = await context.completion(
    {
      messages: [{ role: 'system', content: SYSTEM }, ...history.slice(-HISTORY)],
      n_predict: 512,
      temperature: 0.7,
      stop: ['<|im_end|>', '<|endoftext|>'],
    },
    (data) => {
      text += data.token;
      onText(text);
    },
  );
  return result.text || text;
}

export const stop = () => context?.stopCompletion();
