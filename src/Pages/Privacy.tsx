import { Link } from "react-router-dom"
import { LegalPage, Part } from "../components/Legal"
import { LEGAL_EMAIL } from "../lib/legal"

const Mail = () => <a href={`mailto:${LEGAL_EMAIL}`}>{LEGAL_EMAIL}</a>

/** Must stay true to what the site does. Update LEGAL_DATE when this changes. */
export default function Privacy() {
  return (
    <LegalPage title="Privacy notice" intro="What we collect, why we use it, who sees it, and the choices you have, wherever you live.">
      <Part title="1. Who we are">
        <p>David Owusu Ministries International (“DOM”, “we”, “us”), including DOM Institute, runs this website and decides how the personal information collected here is used. Our UK office is at Unit 7–13 Argall Avenue, United Kingdom.</p>
        <p>For any privacy question or request, email <Mail /> with “Privacy” in the subject line.</p>
      </Part>
      <Part title="2. What we collect">
        <ul>
          <li><strong>Contact messages:</strong> your name, email address, phone number, topic and message.</li>
          <li><strong>Membership:</strong> your name, gender, date of birth, email address, phone number, country, town and any prayer request.</li>
          <li><strong>School registrations and course applications:</strong> your name, contact details, location, time zone, church and ministry background, your reasons for joining and, for some schools, your title, gender, date of birth, occupation, planning habits or support needs.</li>
          <li><strong>Portal accounts:</strong> your name, email address, role, protected password, two-step verification details, enrolments, completed topics, support messages and a record of important account changes.</li>
          <li><strong>Technical information:</strong> our service providers process your IP address and basic request details to deliver and protect the site. We also turn your IP address into a scrambled code to limit repeated form submissions; codes more than a day old are cleared as new forms are sent.</li>
        </ul>
        <p>We do not use advertising or analytics trackers on this website, and we do not buy information about you.</p>
      </Part>
      <Part title="3. Faith, health and other sensitive information">
        <p>Contacting a ministry can reveal your religious beliefs, and a prayer request may mention your health or family. Many laws give this information extra protection. We use it only with your explicit consent, which you give by ticking the box on the form, and only to respond to you, pray with you or consider your application.</p>
        <p>Please share only what you are comfortable sharing, and do not include private details about someone else without their permission. You can withdraw your consent at any time by emailing us. That does not affect what we did before you withdrew it.</p>
      </Part>
      <Part title="4. Why we use your information, and our legal reasons">
        <ul>
          <li><strong>To answer you and follow up membership or school interest:</strong> your consent.</li>
          <li><strong>To consider an application and run a course you join:</strong> steps you asked for before an agreement, and carrying out that agreement.</li>
          <li><strong>To keep the site and accounts secure and prevent misuse:</strong> our legitimate interest in protecting people and the service.</li>
          <li><strong>To meet legal duties and handle legal claims:</strong> where the law requires or permits it.</li>
        </ul>
        <p>We do not make decisions about you by automated means alone. People review every application.</p>
      </Part>
      <Part title="5. Who can see it">
        <ul>
          <li><strong>Administrators</strong> can see website forms, applications and accounts.</li>
          <li><strong>Teachers</strong> can see the names, email addresses and progress of students in their own classes.</li>
          <li><strong>Students</strong> can see only their own records.</li>
          <li><strong>Service providers</strong> act for us: Supabase (database, sign-in and files), Vercel (website hosting) and Resend (email). Contentful supplies the public articles, events and pictures.</li>
          <li><strong>Authorities or advisers</strong>, where the law requires it or to protect someone’s safety or legal rights.</li>
        </ul>
        <p>We do not sell your personal information or share it for advertising.</p>
      </Part>
      <Part title="6. Other services you may use">
        <p>Playing a sermon connects you to YouTube. Joining a service or class connects you to Zoom, and our social media and WhatsApp links open those services. Each has its own privacy terms, and we do not control how they use your information.</p>
      </Part>
      <Part title="7. Information that crosses borders">
        <p>Our main database is in Ireland. We serve people in many countries, so our team and service providers may handle your information outside the country where you live. Where the law requires safeguards for this, we rely on approved contract terms, official decisions that a country gives enough protection, or another lawful safeguard. You can ask us for details.</p>
      </Part>
      <Part title="8. How long we keep it">
        <p>We keep information only for as long as we need it for the reason you gave it, then delete it or make it anonymous. In deciding, we consider whether your enquiry or application is still open, whether you are still a member or student, whether you may need proof of a course you completed, and any legal duty or claim. You can ask us to delete your information sooner.</p>
      </Part>
      <Part title="9. How we protect it">
        <p>Information is encrypted while it travels. Access is limited by role in the database itself, staff must pass two-step verification, course files are private, and important account changes are recorded. No online service can promise complete security. If a breach is likely to put you at risk, we will tell you and the authorities as the law requires.</p>
      </Part>
      <Part title="10. Cookies and browser storage">
        <p>We use no advertising or analytics cookies. If you sign in to the portal, your browser stores what is needed to keep you signed in. It is cleared when you sign out, or when you close the tab unless you chose “Keep me signed in”. Because this is needed for a service you asked for, we do not show a cookie banner.</p>
      </Part>
      <Part title="11. Children and young people">
        <p>If you are under 18, please ask a parent or guardian to read this notice and agree before you send us a form or join a course. If you believe a child has sent us information without permission, tell us and we will delete it.</p>
      </Part>
      <Part title="12. Your rights">
        <p>Depending on where you live, you may have the right to see your information, get a copy, correct it, delete it, limit or object to its use, move it to another service, and withdraw consent. We offer these choices to everyone who contacts us, unless the law requires or allows us to refuse. We will not treat you unfairly for using your rights.</p>
        <p>Email <Mail />. We may ask you to confirm who you are, and we will reply within the time your local law allows, normally one month.</p>
        <ul>
          <li><strong>UK, European Union and wider Europe:</strong> these rights come from data protection law. You can complain to the <a href="https://ico.org.uk/make-a-complaint/" target="_blank" rel="noopener noreferrer">Information Commissioner’s Office</a> in the UK, or to your national authority.</li>
          <li><strong>Kenya, Nigeria, Ghana, South Africa and other African countries:</strong> you can complain to your national data protection authority or regulator.</li>
          <li><strong>United States and Canada:</strong> you may have further rights under state, provincial or federal law. We do not sell or share personal information as those laws define it.</li>
          <li><strong>Everywhere else:</strong> your local rights still apply, and you can contact your local regulator.</li>
        </ul>
        <p>We would like the chance to put things right first, but you do not have to contact us before you complain.</p>
      </Part>
      <Part title="13. Changes">
        <p>We may update this notice. The date at the top shows the latest version, and we will tell portal users or ask for consent again if an important change requires it. Please also read our <Link to="/terms">terms and conditions</Link>.</p>
      </Part>
    </LegalPage>
  )
}
