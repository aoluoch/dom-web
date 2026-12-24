import { Link } from "react-router-dom"
import { LegalPage, Part } from "../components/Legal"
import { LEGAL_EMAIL } from "../lib/legal"

export default function Terms() {
  return (
    <LegalPage title="Terms and conditions" intro="The terms for using this website, our online services and DOM Institute.">
      <Part title="1. About these terms">
        <p>These terms are between you and David Owusu Ministries International (“DOM”, “we”, “us”), including DOM Institute. They apply when you use this website, join an online service, send us a form, apply for a course or use the portal. If you do not agree with them, please do not use the website.</p>
        <p>Nothing in these terms takes away rights that the law where you live says cannot be removed. Our <Link to="/privacy">privacy notice</Link> explains how we use personal information.</p>
      </Part>
      <Part title="2. Spiritual content is not professional advice">
        <p>Our teaching, prayer, prophecy, deliverance ministry, testimonies and courses are expressions of religious belief, offered for spiritual encouragement and learning. They are not medical, mental health, legal, financial or other professional advice.</p>
        <p><strong>Do not stop, delay or change medical treatment or medication, or put off professional help, because of anything on this website or said in a service, class or prayer.</strong> Speak to a qualified professional about those decisions. If you or someone else is in danger, contact your local emergency services. We do not monitor messages around the clock and cannot respond to emergencies.</p>
      </Part>
      <Part title="3. No promised results">
        <p>Testimonies describe individual people’s own experiences and beliefs. They do not promise that you will have the same result. We do not guarantee healing, employment, financial gain or any other particular outcome. Taking part is always your own free choice.</p>
      </Part>
      <Part title="4. Using the website fairly">
        <p>You agree not to:</p>
        <ul>
          <li>break the law, or harass, threaten, deceive or impersonate anyone;</li>
          <li>send false details, spam, harmful software or private information about others without permission;</li>
          <li>try to get into accounts, records or systems that are not yours, or disrupt the service;</li>
          <li>copy or collect personal information or content in bulk.</li>
        </ul>
        <p>If you find a security problem, please email us and give us time to fix it before telling others.</p>
      </Part>
      <Part title="5. Membership">
        <p>Sending the membership form asks our team to contact you. It does not create employment, a legal partnership, or any right to vote, own or manage part of DOM. You can ask to leave at any time.</p>
      </Part>
      <Part title="6. DOM Institute">
        <ul>
          <li>Applying does not guarantee a place. A place is confirmed when we make an offer and you accept it.</li>
          <li>We select students fairly and follow the equality laws that apply to us.</li>
          <li>Dates, teachers, topics and delivery may change. We will give reasonable notice of important changes, and you may withdraw if a change does not suit you.</li>
          <li>Unless we clearly say otherwise in writing, courses are religious and personal development training. They are not academic degrees, professional licences or government-recognised qualifications, and do not qualify you to give medical or psychological treatment.</li>
          <li>If a course has a fee, we will show the price, what it covers and the cancellation and refund terms before you pay. Any legal cancellation rights you have will apply.</li>
        </ul>
      </Part>
      <Part title="7. Portal accounts">
        <p>Your account is for you alone. Keep your password and private application link secret, and tell us quickly if you think someone else has used them. We may suspend an account to protect people or the service, or after a serious breach of these terms. Where it is safe and lawful, we will explain why and consider your reply.</p>
      </Part>
      <Part title="8. Live services and classes">
        <p>Online services and classes may be recorded or streamed. If you do not want to be seen or heard, keep your camera and microphone off and leave your full name out of your display name. Do not record or share classes, or other people’s images or words, without permission.</p>
      </Part>
      <Part title="9. Children and safeguarding">
        <p>If you are under 18, you need a parent’s or guardian’s permission to send us a form, join a course or use the portal. If you are worried about someone’s safety in connection with DOM, email us. In an emergency, contact your local emergency services first.</p>
      </Part>
      <Part title="10. Giving">
        <p>Gifts are voluntary. Giving is never a condition of prayer, membership or pastoral care, and does not buy a spiritual result. We never ask for card details, passwords or codes through our website forms. If you gave by mistake or suspect fraud, contact us quickly. Tax relief depends on your country and is not promised unless we confirm it in writing.</p>
      </Part>
      <Part title="11. Content and ownership">
        <p>The text, pictures, logos, recordings and course materials belong to DOM or to people who allow us to use them. You may view them and share links for personal, non-commercial use. Course materials are for enrolled students only. Ask us before copying, selling, editing or republishing anything, unless the law allows it.</p>
        <p>What you send us remains yours. You allow us to use it to respond to you and provide the service. We will ask for separate permission before publishing your testimony, name or picture.</p>
        <p>If you believe something here breaches your rights, email us with the page address, the reason and your contact details. We will review it promptly.</p>
      </Part>
      <Part title="12. Other websites">
        <p>We link to services such as Zoom, YouTube, WhatsApp and social media. We do not control them and are not responsible for their content, security or terms.</p>
      </Part>
      <Part title="13. Availability and accuracy">
        <p>We take care with this website but provide it as it is and as available. We cannot promise that it will always be accurate, uninterrupted or free from errors. Please confirm important details, such as event dates and addresses, before you travel or spend money.</p>
      </Part>
      <Part title="14. Our responsibility to you">
        <p><strong>We do not limit responsibility where the law does not allow it.</strong> This includes death or personal injury caused by our negligence, fraud, and your legal rights as a consumer.</p>
        <p>Otherwise, as far as the law allows, we are not responsible for loss that was not reasonably foreseeable, that was caused by events outside our reasonable control or by other people’s services, or that relates to a business. We are also not responsible for loss caused by relying on spiritual content as if it were professional advice.</p>
        <p>These limits also protect our trustees, leaders, staff and volunteers.</p>
      </Part>
      <Part title="15. Concerns, governing law and courts">
        <p>If something goes wrong, email <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>. We will try in good faith to settle it with you. This does not stop you from going to a regulator or court.</p>
        <p>The law of England and Wales governs these terms, and its courts can decide disputes. If you live elsewhere, you keep any protection your own country’s law gives you that cannot be removed by agreement, including any right to bring a claim in your local courts.</p>
      </Part>
      <Part title="16. General">
        <p>We may update these terms. The date at the top shows the latest version, and changes apply from then on, not to the past. If part of these terms cannot be enforced, the rest still applies. If we delay enforcing a term, we can still enforce it later. No one other than you, us and the people named in section 14 can enforce these terms.</p>
      </Part>
    </LegalPage>
  )
}
