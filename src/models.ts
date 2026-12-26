export type Model = { id: string; name: string; note: string; bytes: number; url: string };

const hf = (repo: string, file: string) => `https://huggingface.co/${repo}/resolve/main/${file}`;

export const MODELS: Model[] = [
  {
    id: 'qwen-0.5b',
    name: 'Small (about 500 MB)',
    note: 'Faster, less accurate. For phones with 3-4 GB RAM.',
    bytes: 491_000_000,
    url: hf('Qwen/Qwen2.5-0.5B-Instruct-GGUF', 'qwen2.5-0.5b-instruct-q4_k_m.gguf'),
  },
  {
    id: 'qwen-1.5b',
    name: 'Better (about 1.1 GB)',
    note: 'Smarter, slower. For phones with 6 GB RAM or more.',
    bytes: 1_120_000_000,
    url: hf('Qwen/Qwen2.5-1.5B-Instruct-GGUF', 'qwen2.5-1.5b-instruct-q4_k_m.gguf'),
  },
];
