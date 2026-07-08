// Streams the BotCounsellor SSE. Calls onDelta(text) per chunk, onDone(meta) at end.
export async function streamChat(body, onDelta, onDone) {
  const resp = await fetch('/api/ai/botcounsellor', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!resp.ok || !resp.body) throw new Error('chat failed');
  const reader = resp.body.getReader();
  const dec = new TextDecoder();
  let buf = '';
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    buf += dec.decode(value, { stream: true });
    let i;
    while ((i = buf.indexOf('\n\n')) >= 0) {
      const line = buf.slice(0, i); buf = buf.slice(i + 2);
      if (line.startsWith('data: ')) {
        const evt = JSON.parse(line.slice(6));
        if (evt.type === 'delta') onDelta(evt.text);
        else if (evt.type === 'done') onDone(evt);
      }
    }
  }
}

export async function postJson(path, body) {
  const r = await fetch(path, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(path + ' failed');
  return r.json();
}
