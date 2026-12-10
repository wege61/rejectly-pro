import type { ReactNode } from "react";
import { Grade } from "@/components/public/Public";

/*
 * Maya's resume, as the homepage shows it: the two-column original, what an ATS reads in it,
 * the page matched to a job, the fixed page, her letter, and what it costs.
 * Maya is a made-up sample; the page says so in the copy around her, never as a testimonial.
 * `tag` marks the lines the stage's threads point to; `inl` puts the notes under their lines
 * on narrow screens.
 */

export type NoteKind = "pen" | "y" | "miss" | "done";
export interface Note {
  /** The line it points to; empty for an ask nothing answers. */
  to: string;
  b: string;
  s?: string;
  kind: NoteKind;
}

export interface SheetOpts {
  tag?: boolean;
  inl?: Note[];
}

function marksFor({ tag, inl }: SheetOpts) {
  const t = (k: string) => (tag ? { "data-t": k } : {});
  const In = ({ k }: { k: string }) => (
    <>
      {(inl ?? [])
        .filter((n) => n.to === k)
        .map((n) => (
          <span key={n.b} className={`inote ${n.kind === "y" ? "y" : n.kind === "done" ? "done" : ""}`}>
            {n.b}
          </span>
        ))}
    </>
  );
  return { t, In };
}

export function WasSheet({ red, ...o }: { red?: boolean } & SheetOpts) {
  const { t, In } = marksFor(o);
  return (
    <article className={`sheet ${red ? "red" : ""}`}>
      {red && <Grade value={54} />}
      <div className="was">
        <h3>MAYA CHEN</h3>
        <div className="who">Student</div>
        <div className="two">
          <div className="side">
            <span className="pn" {...t("w-side")}>
              <b>CONTACT ME</b>
              <br />
              maya.chen@mail.com
              <br />
              (555) 014-2290
              <br />
              Lakeside, CA
            </span>
            <In k="w-side" />
            <br />
            <br />
            <b>COMPUTER SKILLS</b>
            <br />
            <table {...t("w-sk")}>
              <tbody>
                <tr>
                  <td>SQL</td>
                  <td>Excel</td>
                </tr>
                <tr>
                  <td>Python</td>
                  <td>Tableau</td>
                </tr>
              </tbody>
            </table>
            <In k="w-sk" />
          </div>
          <div>
            <h4>Profile</h4>
            <p>Economics student who loves working with data.</p>
            <h4>Experience</h4>
            <div className="row">
              <span className="pn" style={{ color: "#111", fontSize: "inherit", fontWeight: 700 }} {...t("w-exp")}>
                Halden Analytics, Intern
              </span>
            </div>
            <In k="w-exp" />
            <ul>
              <li>Helped the team with weekly reports in Tableau</li>
              <li>
                <span className="pn" {...t("w-resp")}>
                  Responsible for data entry
                </span>
                <In k="w-resp" />
              </li>
              <li>Attended client meetings</li>
            </ul>
            <h4>Projects</h4>
            <ul>
              <li>Worked on a group project predicting churn</li>
              <li>Used Python and made charts for class</li>
            </ul>
            <h4>Education</h4>
            <p>Lakeside University</p>
            <p>
              <span className="pn" {...t("w-edu")}>
                Economics, in progress
              </span>
            </p>
            <In k="w-edu" />
            <h4>Activities</h4>
            <p>Marketing Society, social media</p>
          </div>
        </div>
      </div>
    </article>
  );
}

export function XraySheet(o: SheetOpts) {
  const { t } = marksFor(o);
  return (
    <article className="sheet xr">
      <div className="xray">
        <span className="k2">PLAIN TEXT, READ LEFT TO RIGHT</span>
        MAYA CHEN Student CONTACT ME Profile maya.chen@mail.com Economics student who loves working with data.{" "}
        <s {...t("x-ph")}>(555) 014-2290 Experience Lakeside, CA Halden Analytics, Intern</s> COMPUTER SKILLS • Helped the team with weekly
        reports in Tableau <s {...t("x-sk")}>SQL Excel • Responsible for data entry Python Tableau</s> • Attended client meetings Projects •
        Worked on a group project predicting churn • Used Python and made charts for class Education Lakeside University Economics, in
        progress Activities Marketing Society, social media
      </div>
    </article>
  );
}

export function NowSheet({ mode, ...o }: { mode: "job" | "fixed" } & SheetOpts) {
  const { t, In } = marksFor(o);
  const job = mode === "job";
  const M = ({ k, children }: { k: string; children: ReactNode }) => (job ? <mark {...t(k)}>{children}</mark> : <>{children}</>);
  return (
    <article className="sheet">
      {job && (
        <div className="band4">
          Brightline Health <span>Data Analyst · Chicago</span>
        </div>
      )}
      <Grade value={job ? 78 : 93} />
      <h3>Maya Chen</h3>
      <div className="ct">maya.chen@mail.com • (555) 014-2290 • Lakeside, CA • linkedin.com/in/mayachen</div>
      <h4>Summary</h4>
      <p>
        <span {...t("r-sum")}>
          Economics graduate who builds weekly sales reports in <M k="j-tab">Tableau</M> and cleaned 12,000 CRM records. Works in SQL,
          Python and Excel.
        </span>
      </p>
      <In k="r-sum" />
      <h4>Experience</h4>
      <div className="row" {...t("r-date")}>
        Data Analyst Intern <span>June 2026 – August 2026</span>
      </div>
      <In k="r-date" />
      <div className="sub">Halden Analytics · Lakeside, CA</div>
      <ul>
        <li>
          Helped build <M k="j-rep">weekly sales reports in Tableau</M> for a team of 8
        </li>
        <li>
          <span {...t("r-crm")}>
            Handled data entry for 12,000 <M k="j-crm">CRM records and flagged duplicates</M>
          </span>
          <In k="r-crm" />
        </li>
      </ul>
      <div className="row">
        Marketing Society Volunteer <span>Sept 2024 – May 2026</span>
      </div>
      <div className="sub">Lakeside University</div>
      <ul>
        <li>Ran the society&apos;s social media accounts and posting calendar</li>
      </ul>
      <h4>Projects</h4>
      <ul>
        <li>
          Built a predictive model in <M k="j-py">Python</M> to flag customers likely to churn
        </li>
      </ul>
      <h4>Education</h4>
      <div className="row" {...t("r-edu")}>
        <span style={{ fontWeight: 700, color: "#111", fontSize: "inherit" }}>
          B.S. <M k="j-ed">Economics</M>
        </span>
        <span>May 2026</span>
      </div>
      <In k="r-edu" />
      <div className="sub">Lakeside University</div>
      <h4>Skills</h4>
      <p>
        <span {...t("r-sk")}>
          <M k="j-sql">SQL</M> • Python • Tableau • Excel
        </span>
      </p>
      <In k="r-sk" />
    </article>
  );
}

export function LetterSheet(o: SheetOpts) {
  const { t } = marksFor(o);
  return (
    <article className="sheet letter4">
      <h3>Maya Chen</h3>
      <div className="ct">maya.chen@mail.com • (555) 014-2290</div>
      <p className="dt">December 9, 2026</p>
      <p>Dear Brightline Health hiring team,</p>
      <p>
        Your posting asks for weekly dashboards people actually read. At Halden Analytics I{" "}
        <mark {...t("l-1")}>helped build weekly sales reports in Tableau for a team of 8</mark>.
      </p>
      <div className="split">
        <b>From your resume · Experience</b>
        <mark>Helped build weekly sales reports in Tableau for a team of 8</mark>
      </div>
      <p>
        You also ask for clean CRM data. I <mark>handled data entry for 12,000 CRM records and flagged duplicates</mark>.
      </p>
      <p>I haven&apos;t used Looker yet. I&apos;d like to learn it on your team.</p>
      <p style={{ marginTop: 20 }}>Maya Chen</p>
    </article>
  );
}

export function PriceReceipt() {
  return (
    <div className="rc print">
      <div className="rc-hd">
        <b>
          Rejectly<i className="pb-dot" aria-hidden="true" />
        </b>
        <span>WHAT IT COSTS</span>
      </div>
      <div className="rc-lab">FREE, ALWAYS</div>
      <Row z label="ATS scan, 19 checks" price="$0" />
      <Row z label="Match with a job" price="$0" />
      <Row z label="Cover letters" price="$0" />
      <hr />
      <div className="rc-lab">WHEN YOU APPLY</div>
      <Row label="Fix or tailor, 1 credit" price="$2" />
      <Row pick label="10 credits, 70¢ each" price="$7" />
      <Row label="Pro, 150 runs a month" price="$12/mo" />
      <hr />
      <div className="rc-fine">
        Credits never expire.
        <br />
        Unused packs refunded within 14 days.
        <br />
        No account needed to scan.
      </div>
    </div>
  );
}

function Row({ label, price, z, pick }: { label: string; price: string; z?: boolean; pick?: boolean }) {
  return (
    <div className={`rc-r ${z ? "z" : ""} ${pick ? "pick" : ""}`}>
      <span>{label}</span>
      <em aria-hidden="true" />
      <b>{price}</b>
    </div>
  );
}
