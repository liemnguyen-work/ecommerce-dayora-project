import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import './kit-ai-prompt.css';

export type AiParse = { scenario: 'PICNIC' | 'DATE' | 'BEACH'; people: number | null; budget: number | null; owned: { useType: string; quantity?: number; capacityPeople?: number; selfProvided?: boolean }[]; note: string };

type Props = { initialText?: string; resetErrorVersion: number; onParsed: (result: AiParse) => Promise<void> };

export default function KitAiPrompt({ initialText = '', resetErrorVersion, onParsed }: Props) {
  const [text, setText] = useState(initialText.slice(0, 300));
  const [busy, setBusy] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; version: number } | null>(null);
  const error = errorState?.version === resetErrorVersion ? errorState.message : '';
  const setError = (message: string) => setErrorState(message ? { message, version: resetErrorVersion } : null);
  const [note, setNote] = useState('');
  const pending = useRef(false);
  const formRef = useRef<HTMLFormElement>(null);
  const startedFromUrl = useRef(false);
  useEffect(() => {
    if (startedFromUrl.current || initialText.trim().length < 3) return;
    startedFromUrl.current = true;
    formRef.current?.requestSubmit();
  }, [initialText]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = text.trim();
    if (normalized.length < 3) { setError('Mô tả ít nhất 3 ký tự.'); return; }
    if (pending.current) return;
    pending.current = true; setBusy(true); setError(''); setNote('');
    try {
      const result = await api<AiParse>('/kits/ai-parse', { method: 'POST', body: JSON.stringify({ text: normalized }) });
      if (!['PICNIC', 'DATE', 'BEACH'].includes(result.scenario) || (result.people !== null && (!Number.isInteger(result.people) || result.people < 1 || result.people > 8)) || (result.budget !== null && (!Number.isFinite(result.budget) || result.budget < 0)) || !Array.isArray(result.owned)) throw new Error('Invalid response');
      await onParsed(result);
      setNote(result.note || 'Đã điền thông tin gợi ý. Hãy kiểm tra và điều chỉnh trước khi tạo bộ.');
    } catch (failure: unknown) {
      const status = typeof failure === 'object' && failure !== null && 'status' in failure ? failure.status : undefined;
      const body = typeof failure === 'object' && failure !== null && 'body' in failure ? failure.body : undefined;
      const code = typeof body === 'object' && body !== null && 'code' in body ? body.code : undefined;
      setError(status === 422 && code === 'AI_PEOPLE_OUT_OF_RANGE'
        ? 'Số người phải từ 1 đến 8. Bạn hãy sửa lại số người trong mô tả hoặc chọn ở form bên dưới nhé.'
        : status === 422 ? 'Chưa hiểu rõ mô tả. Bạn có thể tự chọn thông tin ở các ô bên dưới.' : 'Trợ lý AI tạm thời chưa dùng được, bạn điền form bên cạnh nhé.');
    } finally { pending.current = false; setBusy(false); }
  }

  return <form ref={formRef} className="kit-ai-bar" onSubmit={submit}>
    <div className="kit-ai-heading"><span aria-hidden="true">✦</span><div><div className="kit-ai-eyebrow">TRỢ LÝ CHUYẾN ĐI <span>✦</span> DAYORA AI</div><label htmlFor="kit-ai-input">Kể mình nghe kế hoạch của bạn</label><p>Một câu chuyện nhỏ, một chuyến đi thật vừa vặn. DAYORA sẽ giúp bạn điền thông tin để bắt đầu.</p></div></div>
    <div className="kit-ai-fields"><input id="kit-ai-input" value={text} onChange={(event) => { setText(event.target.value); setError(''); }} maxLength={300} placeholder="Ví dụ: 4 người đi biển Chủ nhật, tầm 800k, đã có thảm" aria-invalid={!!error} aria-describedby={error ? 'kit-ai-error' : undefined} /><button type="submit" disabled={busy || !text.trim()}>{busy ? 'AI đang đọc…' : 'Điền giúp tôi ✦'}</button></div>
    {error && <p id="kit-ai-error" className="kit-ai-error" role="alert">{error}</p>}{note && <p className="kit-ai-note" role="status">{note}</p>}
    <p className="kit-ai-hint">✧ Bạn luôn có thể kiểm tra và chỉnh lại thông tin bên dưới.</p>
  </form>;
}
