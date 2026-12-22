/**
 * Trợ lý diễn giải chuyến đi và thu thập thông tin thiếu trước khi điền Kit Builder.
 */

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api } from '../lib/api';
import { answerTripQuestion, ownedNames, scenarioNames, tripQuestions, validAiTrip, type AiParse, type AiTrip, type TripQuestion } from '../lib/kit-ai-state';
import './kit-ai-prompt.css';
export type { AiParse } from '../lib/kit-ai-state';

type Props = {
  initialText?: string; resetErrorVersion: number; inputVersion: number; context: AiTrip; active: boolean;
  onParsed: (result: AiParse) => Promise<void>; onReset: () => void;
  onEdit: (field: 'scenario' | 'people' | 'budget' | 'owned') => void;
};

/**
 * Hiển thị câu hỏi bổ sung theo loại thông tin còn thiếu.
 */
function QuestionAnswer({ question, busy, onAnswer }: { question: TripQuestion; busy: boolean; onAnswer: (value: number) => void }) {
  const [draft, setDraft] = useState('');
  const [attempted, setAttempted] = useState(false);
  const valid = draft !== '' && Number.isInteger(Number(draft)) && Number(draft) >= 1 && Number(draft) <= question.max;
  /**
   * Chuyển câu trả lời hợp lệ về luồng cập nhật thông tin chuyến đi.
   */
  function apply() { setAttempted(true); if (valid) onAnswer(Number(draft)); }
  const id = 'ai-answer-' + question.key;
  return <div className="kit-ai-question">
    <label htmlFor={id}>{question.label}</label>
    <div className="kit-ai-choices">{question.choices.map(value => <button key={value} type="button" disabled={busy} onClick={() => onAnswer(value)}>{value}</button>)}</div>
    <div className="kit-ai-answer"><input id={id} type="number" min="1" max={question.max} step="1" inputMode="numeric" placeholder="Nhập số khác" value={draft} disabled={busy} aria-invalid={attempted && !valid} aria-describedby={attempted && !valid ? id + '-error' : undefined} onChange={event => setDraft(event.target.value)} onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); apply(); } }} /><button type="button" disabled={busy} onClick={apply}>Xác nhận</button></div>
    {attempted && !valid && <p id={id + '-error'} role="alert">Nhập số nguyên từ 1 đến {question.max}.</p>}
  </div>;
}

/**
 * Quản lý yêu cầu AI, câu hỏi bổ sung và thông tin chuyến đi đã hiểu.
 */
export default function KitAiPrompt({ initialText = '', resetErrorVersion, inputVersion, context, active, onParsed, onReset, onEdit }: Props) {
  const [text, setText] = useState(initialText.slice(0, 300));
  const [busy, setBusy] = useState(false);
  const [errorState, setErrorState] = useState<{ message: string; version: number } | null>(null);
  const error = errorState?.version === resetErrorVersion ? errorState.message : '';
  const [note, setNote] = useState('');
  const [showSummary, setShowSummary] = useState(false);
  const [lastRequest, setLastRequest] = useState('');
  const pending = useRef(false);
  const sequence = useRef(0);
  const controller = useRef<AbortController | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const startedFromUrl = useRef(false);
  const contextKey = JSON.stringify(context);
  const latest = useRef({ contextKey, inputVersion });
  useEffect(() => { latest.current = { contextKey, inputVersion }; }, [contextKey, inputVersion]);
  useEffect(() => () => { controller.current?.abort(); sequence.current += 1; }, []);
  useEffect(() => {
    if (startedFromUrl.current || initialText.trim().length < 3) return;
    const timer = window.setTimeout(() => { startedFromUrl.current = true; formRef.current?.requestSubmit(); }, 0);
    return () => window.clearTimeout(timer);
  }, [initialText]);

  /**
   * Gửi nội dung cùng ngữ cảnh, chỉ nhận kết quả còn thuộc lượt yêu cầu hiện tại.
   */
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = text.trim();
    if (normalized.length < 3) { setErrorState({ message: 'Mô tả ít nhất 3 ký tự.', version: resetErrorVersion }); return; }
    if (pending.current) return;
    const requestId = ++sequence.current;
    pending.current = true; setBusy(true); setErrorState(null); setNote('');
    const requestController = new AbortController(); controller.current = requestController;
    /**
     * Nhận biết phản hồi đã lỗi thời khi người dùng gửi lượt mới hoặc thay đổi phiên làm việc.
     */
    const stale = () => requestId !== sequence.current || latest.current.contextKey !== contextKey || latest.current.inputVersion !== inputVersion;
    try {
      const result = await api<AiParse>('/kits/ai-parse', { method: 'POST', signal: requestController.signal, body: JSON.stringify({ text: normalized, context }) });
      if (stale()) return;
      if (!validAiTrip(result)) throw new Error('Invalid response');
      await onParsed({ ...result, aiInteractionId: result.aiInteractionId });
      setLastRequest(normalized);
      setText('');
      setNote('Đã cập nhật chuyến đi.');
    } catch (failure: unknown) {
      if (stale() || requestController.signal.aborted) return;
      const status = typeof failure === 'object' && failure !== null && 'status' in failure ? failure.status : undefined;
      const body = typeof failure === 'object' && failure !== null && 'body' in failure ? failure.body : undefined;
      const code = typeof body === 'object' && body !== null && 'code' in body ? body.code : undefined;
      setErrorState({ version: resetErrorVersion, message: status === 422 && code === 'AI_PEOPLE_OUT_OF_RANGE'
        ? 'Số người phải từ 1 đến 8. Bạn hãy sửa mô tả hoặc chọn ở form bên dưới nhé.'
        : status === 429 ? 'Bạn đã dùng nhiều lượt AI. Hãy chờ một chút hoặc chỉnh trực tiếp thông tin bên dưới. Thông tin cũ vẫn được giữ.'
        : status === 422 ? 'Chưa hiểu rõ thay đổi này. Thông tin cũ vẫn được giữ, bạn có thể chỉnh ở các ô bên dưới.'
        : 'Trợ lý AI tạm thời chưa dùng được. Thông tin cũ vẫn được giữ, bạn có thể tiếp tục bằng form bên dưới.' });
    } finally { if (requestId === sequence.current) { pending.current = false; setBusy(false); } }
  }
  /**
   * Xóa ngữ cảnh chuyến đi tại giao diện để bắt đầu mô tả mới.
   */
  function resetTrip() {
    ++sequence.current; controller.current?.abort(); pending.current = false;
    setBusy(false); setText(''); setNote(''); setLastRequest(''); setShowSummary(false); setErrorState(null); onReset();
  }
  /**
   * Ghép câu trả lời bổ sung vào thông tin đã hiểu rồi cập nhật biểu mẫu.
   */
  function answer(key: string, value: number) {
    const next = answerTripQuestion(context, key, value);
    if (next !== context) void onParsed({ ...next, note: '' });
  }
  const questions = tripQuestions(context);
  const question = questions[0];
  return <div className="kit-ai-assistant">
    <form ref={formRef} className="kit-ai-bar" onSubmit={submit}>
    <div className="kit-ai-heading"><span aria-hidden="true">AI</span><label htmlFor="kit-ai-input">Kể chuyến đi của bạn</label></div>
    <div className="kit-ai-fields"><textarea id="kit-ai-input" aria-label="Kể mình nghe kế hoạch của bạn" value={text} onChange={event => { setText(event.target.value); setErrorState(null); }} maxLength={300} rows={3} placeholder="Ví dụ: 5 người đi biển Chủ nhật, tầm 800k, đã có 1 thảm 4 người" aria-invalid={!!error} aria-describedby={error ? 'kit-ai-error' : 'kit-ai-hint'} onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); formRef.current?.requestSubmit(); } }} /></div>
    <p id="kit-ai-hint" className="kit-ai-hint">Không nhập tên, số điện thoại hay địa chỉ. AI chỉ chỉnh form và bộ bên dưới, bạn vẫn chỉnh tay được.</p>
    <div className="kit-ai-controls"><button type="submit" disabled={busy}>{busy ? 'Đang đọc…' : 'Điền giúp tôi'}</button></div>
    {error && <p id="kit-ai-error" className="kit-ai-error" role="alert">{error}</p>}
    </form>
    {note && <p className="kit-ai-status" role="status">{note}</p>}
    {active && <div className="kit-ai-tools">
      {(!context.scenario || question) && <section className="kit-ai-followup" aria-label="Bổ sung thông tin chuyến đi">
        {!context.scenario ? <div className="kit-ai-question"><p>Bạn muốn đi đâu?</p><div className="kit-ai-choices">{Object.entries(scenarioNames).map(([value, label]) => <button type="button" key={value} disabled={busy} onClick={() => void onParsed({ ...context, scenario: value as AiTrip['scenario'], note: '' })}>{label}</button>)}</div></div>
          : question && <QuestionAnswer key={question.key} question={question} busy={busy} onAnswer={value => answer(question.key, value)} />}
      </section>}
      <button type="button" className="kit-ai-summary-toggle" aria-expanded={showSummary} aria-controls="kit-ai-trip-summary" onClick={() => setShowSummary(value => !value)}>{showSummary ? 'Ẩn thông tin đã hiểu' : 'Xem thông tin đã hiểu'}<span aria-hidden="true">{showSummary ? '−' : '+'}</span></button>
      <section id="kit-ai-trip-summary" className="kit-ai-summary" aria-label="Thông tin chuyến đi đã hiểu" hidden={!showSummary}>
        <div className="kit-ai-summary-top"><h2>Chuyến đi của bạn</h2><button type="button" className="kit-ai-reset" onClick={resetTrip}>Làm mới</button></div>
        <div className="kit-ai-summary-fields">
          <button type="button" onClick={() => onEdit('scenario')} aria-label="Chỉnh chuyến đi"><small>Chuyến đi</small><strong>{context.scenario ? scenarioNames[context.scenario] : 'Cần bổ sung'}</strong><span>Chỉnh</span></button>
          <button type="button" onClick={() => onEdit('people')} aria-label="Chỉnh số người"><small>Số người</small><strong>{context.people === null ? 'Cần bổ sung' : context.people + ' người'}</strong><span>Chỉnh</span></button>
          <button type="button" onClick={() => onEdit('budget')} aria-label="Chỉnh ngân sách"><small>Ngân sách</small><strong>{context.budget === null ? 'Chưa giới hạn' : new Intl.NumberFormat('vi-VN').format(context.budget) + ' đ'}</strong><span>Chỉnh</span></button>
        </div>
        <strong className="kit-ai-owned-summary">Đồ mang sẵn</strong>
        {context.owned.length ? <ul>{context.owned.map(item => <li key={item.useType}>{ownedNames[item.useType]}: {item.quantity ?? 'chưa rõ số lượng'}{item.useType === 'tissue' ? ' tờ' : ''}{item.useType === 'seating' ? ', mỗi thảm ' + (item.capacityPeople ?? 'chưa rõ') + ' chỗ' : ''}</li>)}</ul> : <p>Chưa khai báo đồ mang sẵn.</p>}
        <button type="button" className="kit-ai-edit-owned" onClick={() => onEdit('owned')}>Chỉnh đồ mang sẵn</button>
        {lastRequest && <p className="kit-ai-last-request"><small>Yêu cầu gần nhất</small>{lastRequest}</p>}
      </section>
    </div>}
  </div>;
}
