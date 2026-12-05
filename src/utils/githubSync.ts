import { GitHubSyncConfig, ProjectState } from '../types';

function toBase64Utf8(str: string): string {
  const bytes = new TextEncoder().encode(str);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function fromBase64Utf8(b64: string): string {
  const binary = atob(b64.replace(/\s/g, ''));
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new TextDecoder().decode(bytes);
}

export async function pullStateFromGitHub(config: GitHubSyncConfig): Promise<ProjectState> {
  if (!config.owner || !config.repo || !config.filePath) {
    throw new Error('الرجاء إدخال اسم المالك والمستودع ومسار ملف البيانات أولاً.');
  }
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${config.filePath}?ref=${encodeURIComponent(config.branch || 'main')}`;
  const headers: Record<string, string> = {
    Accept: 'application/vnd.github+json',
  };
  if (config.token) {
    headers.Authorization = `Bearer ${config.token}`;
  }
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`فشل السحب من GitHub (رمز ${res.status}): تأكد من اسم المستودع والصلاحية.`);
  }
  const json = await res.json();
  if (!json.content) {
    throw new Error('الملف فارغ أو غير صالح على GitHub.');
  }
  const decoded = fromBase64Utf8(json.content);
  return JSON.parse(decoded) as ProjectState;
}

export async function pushStateToGitHub(
  config: GitHubSyncConfig,
  state: ProjectState,
  commitMessage = 'تحديث بيانات مشروع قارئات نُسُك 1448هـ'
): Promise<string> {
  if (!config.owner || !config.repo || !config.filePath || !config.token) {
    throw new Error('للحفظ على GitHub يلزم إدخال المالك والمستودع ورمز الوصول الشخصي (Fine-Grained PAT).');
  }
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/contents/${config.filePath}`;
  const headers = {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${config.token}`,
    'Content-Type': 'application/json',
  };

  // Get existing SHA if file already exists
  let existingSha: string | undefined;
  const checkRes = await fetch(`${url}?ref=${encodeURIComponent(config.branch || 'main')}`, { headers });
  if (checkRes.ok) {
    const existing = await checkRes.json();
    existingSha = existing.sha;
  }

  const body = {
    message: commitMessage,
    content: toBase64Utf8(JSON.stringify(state, null, 2)),
    branch: config.branch || 'main',
    ...(existingSha ? { sha: existingSha } : {}),
  };

  const putRes = await fetch(url, {
    method: 'PUT',
    headers,
    body: JSON.stringify(body),
  });

  if (!putRes.ok) {
    const errText = await putRes.text();
    throw new Error(`تعذر الحفظ على GitHub (${putRes.status}): ${errText.slice(0, 140)}`);
  }

  return new Date().toISOString();
}

export async function pullStateFromSelfHosted(apiUrl: string): Promise<ProjectState> {
  const cleanUrl = apiUrl.replace(/\/$/, '');
  const res = await fetch(`${cleanUrl}/api/state`);
  if (!res.ok) throw new Error(`تعذر الاتصال بالخادم المحلي (${res.status})`);
  return (await res.json()) as ProjectState;
}

export async function pushStateToSelfHosted(apiUrl: string, state: ProjectState): Promise<string> {
  const cleanUrl = apiUrl.replace(/\/$/, '');
  const res = await fetch(`${cleanUrl}/api/state`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(state),
  });
  if (!res.ok) throw new Error(`فشل الحفظ على الخادم المحلي (${res.status})`);
  return new Date().toISOString();
}
