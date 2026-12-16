/**
 * Thông tin quyền riêng tư và hướng dẫn xóa dữ liệu tài khoản.
 */

import CatalogLayout from '../components/catalog/CatalogLayout.tsx';

/**
 * Hiển thị nội dung chính sách và các liên kết hỗ trợ xử lý dữ liệu cá nhân.
 */
export default function PrivacyPage() {
  return (
    <CatalogLayout title="Chính sách quyền riêng tư">
      <article className="mx-auto max-w-3xl space-y-6 leading-7">
        <h1 className="text-3xl font-extrabold">Chính sách quyền riêng tư</h1>
        <p>DAYORA là đồ án website bán đồ dùng picnic của nhóm sinh viên. Bản hiện tại phục vụ học tập và thử nghiệm.</p>
        <section aria-labelledby="du-lieu">
          <h2 id="du-lieu" className="text-xl font-bold">Dữ liệu chúng tôi lưu</h2>
          <p>Thông tin có thể bao gồm họ tên, email, số điện thoại bạn cung cấp, thông tin đăng nhập, giỏ hàng, người nhận và đơn hàng khi bạn sử dụng các chức năng tương ứng.</p>
        </section>
        <section aria-labelledby="muc-dich">
          <h2 id="muc-dich" className="text-xl font-bold">Dùng để làm gì</h2>
          <p>Thông tin được dùng để nhận diện tài khoản, cung cấp các chức năng bạn lựa chọn, hiển thị giỏ hàng và đơn hàng, kiểm thử và bảo vệ việc đăng nhập.</p>
        </section>
        <section aria-labelledby="cookie">
          <h2 id="cookie" className="text-xl font-bold">Cookie phiên đăng nhập</h2>
          <p>DAYORA dùng cookie để duy trì phiên đăng nhập. Bạn có thể đăng xuất khi không còn sử dụng.</p>
        </section>
        <section aria-labelledby="xoa-du-lieu">
          <h2 id="xoa-du-lieu" className="text-xl font-bold">Xóa dữ liệu của bạn</h2>
          <p>Dùng email gắn với tài khoản DAYORA gửi yêu cầu đến <a className="underline" href="mailto:liemnguyen.workspace@gmail.com?subject=DAYORA%20-%20Yeu%20cau%20xoa%20du%20lieu">liemnguyen.workspace@gmail.com</a>. Nhóm sẽ xác minh và phản hồi phạm vi xử lý; không gửi mật khẩu hoặc mã OTP.</p>
          <p>Xem <a className="underline" href={`${import.meta.env.BASE_URL}data-deletion/index.html`}>hướng dẫn yêu cầu xóa dữ liệu</a> để biết chi tiết. Gỡ liên kết Google/Facebook không tự xóa dữ liệu đã lưu tại DAYORA.</p>
        </section>
        <p>Đọc <a className="underline" href={`${import.meta.env.BASE_URL}privacy-policy/index.html`}>chính sách quyền riêng tư đầy đủ</a> của bản thử nghiệm.</p>
      </article>
    </CatalogLayout>
  );
}
