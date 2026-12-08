import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Brand } from "../ui";

export const metadata: Metadata = {
  title: "Privacy Policy — Platewise",
  description: "How Platewise handles meal photos, on-device food logs, and nutrition data.",
};

const UPDATED = "December 8, 2026";
const CONTACT = "support@lowkeyaitech.com";

export default function PrivacyPage() {
  return (
    <div className="app-shell">
      <a className="skip-link" href="#main">Skip to content</a>
      <header className="topbar">
        <div className="topbar-inner">
          <Link
            href="/"
            style={{ textDecoration: "none", display: "inline-flex", alignItems: "center", minHeight: 44 }}
          >
            <Brand />
          </Link>
        </div>
      </header>
      <main className="main" id="main" tabIndex={-1}>
        <div className="narrow page-section">
          <Link
            href="/"
            className="button secondary"
            style={{ textDecoration: "none", marginBottom: 18 }}
          >
            <ArrowLeft size={18} aria-hidden="true" />
            Back to Platewise
          </Link>

          <h1>Privacy Policy</h1>
          <p className="lead">
            How Platewise keeps your food log on your device and handles meal photo scans.
          </p>
          <p className="fine" style={{ marginBottom: 22 }}>
            Last updated: {UPDATED} · Operated by Sammy First LLC
          </p>

          <div className="card" style={{ display: "grid", gap: 22 }}>
            <section aria-labelledby="overview-heading" style={{ display: "grid", gap: 8 }}>
              <h2 id="overview-heading">1. Who operates Platewise</h2>
              <p>
                Platewise is operated by <strong>Sammy First LLC</strong> (&ldquo;we,&rdquo;
                &ldquo;us,&rdquo; or &ldquo;our&rdquo;). This Privacy Policy explains how Platewise
                handles information when you use our web app or Android app.
              </p>
            </section>

            <section
              aria-labelledby="accounts-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="accounts-heading">2. No accounts or personal contact info</h2>
              <p>
                Platewise does not require you to create an account or sign in. We do not collect
                your name, email address, phone number, precise location, or contacts, and we do
                not sell your personal data or track you across third-party websites.
              </p>
            </section>

            <section
              aria-labelledby="storage-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="storage-heading">3. On-device food log storage</h2>
              <p>
                Your saved meals, food items, meal drafts, and daily calorie or macro goals are
                stored locally on your device in browser/app storage (<code>localStorage</code> key{" "}
                <code>platewise.journal.v1</code>). This journal data stays on your device and is
                not uploaded to a Platewise account server.
              </p>
              <p>
                You can delete all of your saved Platewise data at any time by opening the{" "}
                <strong>Goals</strong> tab and selecting <strong>Delete my data</strong>, or by
                clearing site data in your browser or device settings.
              </p>
            </section>

            <section
              aria-labelledby="photos-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="photos-heading">4. Meal photo scanning</h2>
              <p>
                Platewise uses your camera or photo library only when you choose to take or select a
                meal photo. When you tap <strong>Scan photo</strong>, the image is resized
                client-side and on our scan endpoint (<code>/api/scan</code>) and processed
                ephemerally by an AI vision service solely to identify foods and rough portions.
              </p>
              <p>
                When hosted online, meal scans are sent to <strong>OpenRouter</strong> free cloud
                vision; when self-hosted locally, scans run through your local{" "}
                <strong>Ollama</strong> instance. In both modes, the photo is discarded immediately
                after the scan completes. Platewise does not store your meal photos on its own
                servers or sell them.
              </p>
            </section>

            <section
              aria-labelledby="catalog-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="catalog-heading">5. Offline food nutrition catalog</h2>
              <p>
                Food names and nutrition values come from <strong>USDA FoodData Central</strong>{" "}
                and run offline from a local bundled dataset (<code>foods.json</code>). Searching
                foods and calculating portions work on your device without sending your food searches
                to an external server. If you tap an external USDA source link on a food item, your
                browser opens the USDA FoodData Central website directly.
              </p>
            </section>

            <section
              aria-labelledby="third-party-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="third-party-heading">6. Third-party services</h2>
              <p>Platewise relies on limited third-party infrastructure to run the hosted app:</p>
              <ul
                style={{
                  listStyle: "disc",
                  paddingLeft: 20,
                  display: "grid",
                  gap: 6,
                }}
              >
                <li>
                  <strong>Vercel:</strong> Hosts the web app and delivers encrypted HTTPS traffic
                  (standard web server request logs such as IP address and browser user-agent may be
                  processed for security and reliability).
                </li>
                <li>
                  <strong>OpenRouter:</strong> Processes meal photos ephemerally when you tap{" "}
                  <strong>Scan photo</strong> on the hosted version of Platewise.
                </li>
                <li>
                  <strong>Ollama (local self-hosting only):</strong> Runs meal photo vision locally
                  when you self-host Platewise without sending images to an external AI provider.
                </li>
              </ul>
            </section>

            <section
              aria-labelledby="children-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="children-heading">7. Children&apos;s privacy</h2>
              <p>
                Platewise is not directed to children under 13, and we do not knowingly collect
                personal information from children under 13. If you believe a child under 13 has
                provided personal information through Platewise, please contact us so we can take
                appropriate steps.
              </p>
            </section>

            <section
              aria-labelledby="updates-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="updates-heading">8. Changes to this policy</h2>
              <p>
                We may update this Privacy Policy from time to time. Any updates will appear on
                this page with a revised &ldquo;Last updated&rdquo; date.
              </p>
            </section>

            <section
              aria-labelledby="contact-heading"
              style={{ display: "grid", gap: 8, borderTop: "1px solid var(--line)", paddingTop: 18 }}
            >
              <h2 id="contact-heading">9. Contact us</h2>
              <p>
                If you have questions about this Privacy Policy or your data, email Sammy First LLC
                at{" "}
                <a href={`mailto:${CONTACT}`} style={{ fontWeight: 700 }}>
                  {CONTACT}
                </a>
                .
              </p>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}
