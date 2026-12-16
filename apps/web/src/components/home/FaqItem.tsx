/**
 * Hiển thị câu hỏi và vùng trả lời có trạng thái mở/đóng.
 */
/**
 * Thành phần hỏi đáp dùng trong các phần nội dung trang chủ.
 */

export function FaqItem({ question, answer }: { question: string; answer: string }) {
  return <details><summary>{question}</summary><p>{answer}</p></details>;
}
