import Translate from "./Translate";

import LegalLayout from "../components/LegalLayout";
import { useLanguage } from "../context/LanguageContext";

export default function Privacy() {
  const { language } = useLanguage();
  return (
    <LegalLayout
      eyebrow="LEGAL · YOUR PRIVACY"
      title="Privacy Policy"
      intro="We value your privacy and aim to handle information shared through this website with care and transparency."
    >
      <article className="legal-content">
        <h2><Translate>01. Information You Provide</Translate></h2>
        <p><Translate>Information submitted through the inquiry form is stored in the resort database so the team can review and respond to requests.</Translate></p>

        <h2><Translate>02. How Information Is Used</Translate></h2>
        <p><Translate>Account details, reservation requests and support messages are stored to provide the requested services. The resort must confirm its retention and access policies before launch.</Translate></p>
        <p>{language === "vi" ? "Hội thoại với trợ lý resort được lưu trong cơ sở dữ liệu để AI trả lời và nhân viên tiếp nhận khi cần. Khi AI được kết nối, câu hỏi và phần dữ liệu resort liên quan được gửi đến nhà cung cấp mô hình AI để tạo phản hồi. Vui lòng không gửi thông tin thanh toán hoặc dữ liệu nhạy cảm trong chat." : "Conversations with the resort concierge are stored so the AI can respond and resort staff can take over when needed. When AI is connected, your question and relevant resort information are sent to the AI provider to generate a reply. Please do not share payment or sensitive information in chat."}</p>

        <h2><Translate>03. Cookies and Website Data</Translate></h2>
        <p><Translate>Sign-in uses an HTTP-only session cookie. Any additional analytics or third-party services should be described here once confirmed.</Translate></p>
        <p>{language === "vi" ? "Khách chưa đăng nhập dùng cookie HTTP-only để chỉ mở lại hội thoại của chính trình duyệt đó. Cookie hội thoại có hiệu lực tối đa 30 ngày." : "For guests who are not signed in, an HTTP-only cookie lets the same browser reopen its conversation. The conversation cookie lasts up to 30 days."}</p>

        <h2><Translate>04. Your Privacy</Translate></h2>
        <p><Translate>Before this policy is used for a live service, the resort should confirm its actual data practices and applicable privacy obligations.</Translate></p>

        <h2><Translate>05. Contact</Translate></h2>
        <p><Translate>Please use the website inquiry page for general questions. A verified privacy contact should be added before launch.</Translate></p>
      </article>
    </LegalLayout>
  );
}
