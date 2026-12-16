/**
 * Điều khiển số lượng có giới hạn tối thiểu theo công dụng và đồ đã mang sẵn.
 */

import { useId, useState } from 'react';

type Props = {
  line: { quantity: number; minimumQuantity?: number; toBuy?: number; reason: string; lineTotal: number; sku: { product?: { name: string }; unit?: string } };
  label: string;
  people: number;
  busy: boolean;
  onChange: (quantity: number) => void;
  onEditOwned: () => void;
};

/**
 * Khóa nút giảm tại mức tối thiểu và giải thích ràng buộc, đồng thời chuyển thao tác tăng/giảm
 * hợp lệ cho trang tạo bộ.
 */
export default function KitLineQuantity({ line, label, people, busy, onChange, onEditOwned }: Props) {
  const hintId = useId();
  const errorId = useId();
  const [error, setError] = useState('');
  // Backend cung cấp mức tối thiểu theo cùng quy tắc dùng để kiểm tra yêu cầu điều chỉnh.
  // Giá trị dự phòng giữ khả năng tương thích khi frontend và API được triển khai lệch thời điểm.
  const minimum = Number.isSafeInteger(line.minimumQuantity) && line.minimumQuantity! >= 1 ? line.minimumQuantity! : 1;
  const unit = line.sku.unit?.toLocaleLowerCase('vi') || 'sản phẩm';
  const atMinimum = line.quantity <= minimum;
  const name = line.sku.product?.name ?? label;
  const limitText = `Tối thiểu ${minimum} ${unit}`;
  // Giải thích theo phần còn thiếu và đồ mang sẵn. Việc khóa nút chỉ hỗ trợ thao tác, máy chủ vẫn kiểm tra lại khi điều chỉnh.
  const reason = line.toBuy === 0
    ? `Bạn đã mang đủ cho hạng mục này. Nếu chọn mua thêm thì số lượng tối thiểu là 1 ${unit}. Chọn Bỏ món nếu không muốn mua thêm.`
    : `Nhóm ${people} người. ${line.reason} Với sản phẩm đang chọn, cần mua ít nhất ${minimum} ${unit} để đáp ứng phần còn thiếu. Vì vậy không thể giảm xuống ${minimum - 1}. Nếu mang thêm đồ sẵn có, hãy khai báo đúng số lượng để DAYORA tính lại phần cần mua.`;
  return <>
    <div className="kit-line-purchase">
      <div className="kit-demo-quantity">
        <span className="kit-quantity-decrease" title={atMinimum ? `${limitText}. ${reason}` : undefined}>
          <button type="button" aria-label={'Giảm ' + name} aria-describedby={atMinimum ? hintId : undefined} disabled={busy || atMinimum} onClick={() => { setError(''); onChange(line.quantity - 1); }}>−</button>
        </span>
        <input key={name + ':' + line.quantity + ':' + minimum} type="number" min={minimum} max="99" step="1" defaultValue={line.quantity} aria-label={'Số lượng ' + name} aria-invalid={!!error} aria-describedby={error ? errorId : atMinimum ? hintId : undefined} disabled={busy}
          onChange={() => setError('')}
          onBlur={event => {
            const value = event.currentTarget.valueAsNumber;
            event.currentTarget.value = String(line.quantity);
            if (!Number.isInteger(value) || value < minimum || value > 99) { setError(`Nhập số lượng từ ${minimum} đến 99. ${limitText} để hạng mục này vẫn đủ nhu cầu. Bạn có thể khai báo đồ mang sẵn hoặc đổi món phù hợp.`); return; }
            setError(''); if (value !== line.quantity) onChange(value);
          }}
          onKeyDown={event => { if (event.key === 'Enter') { event.preventDefault(); event.currentTarget.blur(); } }} />
        <button type="button" aria-label={'Tăng ' + name} disabled={busy || line.quantity >= 99} onClick={() => { setError(''); onChange(line.quantity + 1); }}>+</button>
      </div>
      <strong>{new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(line.lineTotal)}</strong>
    </div>
    {atMinimum && <details className="kit-quantity-explanation" key={name + ':' + minimum}>
      <summary id={hintId}><strong>{limitText}</strong><span>Vì sao không giảm được?</span></summary>
      <p>{reason}</p>
      {line.toBuy !== 0 && <button type="button" onClick={onEditOwned}>Khai báo đồ mang sẵn</button>}
    </details>}
    {error && <p className="kit-quantity-input-error" id={errorId} role="alert">{error}</p>}
  </>;
}
