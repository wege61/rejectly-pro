import { css } from "styled-components";

/* Maya Chen, the example: her designed resume (.d) and what an ATS reads in it (.x). 640 × 828. */
export const mayaCss = css`
.ly { position: absolute; inset: 0; }
/* layer: what Maya made */
.d { display: grid; grid-template-columns: 206px 1fr; font: 400 11.2px/1.55 "Avenir Next", "Helvetica Neue", Arial, sans-serif; color: #2b2b33; }
.d .sd { padding: 44px 22px; color: #ece8f4; background: #3b2c5a; }
.d h5 { margin: 20px 0 7px; font-size: 9.5px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; color: #f5c451; }
.d .sd h5:first-child { margin-top: 0; }
.d .ic { display: grid; grid-template-columns: 14px 1fr; gap: 7px; align-items: center; margin: 4px 0; }
.d .ic i { width: 11px; height: 11px; border-radius: 50%; background: #f5c451; }
.d table { border-collapse: collapse; width: 100%; }
.d td { padding: 5px 6px; border: 1px solid rgba(255,255,255,.22); }
.d .bars div { margin: 6px 0; }
.d .bars s { display: block; height: 5px; margin-top: 3px; border-radius: 3px; text-decoration: none; background: linear-gradient(90deg, #f5c451 var(--w), rgba(255,255,255,.18) var(--w)); }
.d .mn { padding: 42px 30px; }
.d .mn h3 { margin: 0; font-size: 31px; font-weight: 700; letter-spacing: -.01em; color: #3b2c5a; }
.d .mn .rtg { margin-top: 3px; font-size: 10px; letter-spacing: .32em; text-transform: uppercase; color: #e0a82e; }
.d .mn h5 { display: flex; align-items: center; gap: 8px; color: #3b2c5a; }
.d .mn h5::after { content: ""; flex: 1; height: 1.5px; background: #e0a82e; }
.d .mn ul { margin: 3px 0 6px; padding-left: 15px; }
.d .mn b { color: #3b2c5a; }
.d .mn p { margin: 0; }
.d .dt { color: #999; }

/* layer: what an ATS reads */
.x { padding: 44px 46px; font: 400 12.4px/1.75 var(--print); color: #26282c; }
.x .k { display: block; margin-bottom: 14px; font: 500 12px var(--ui); color: var(--ink-3); }
.x u { text-decoration: underline wavy var(--pen); text-decoration-thickness: 1.2px; text-underline-offset: 4px; text-decoration-skip-ink: none; }

`;

/** Her designed resume, then what an ATS reads in it, as two layers of one 640 × 828 page. */
export function Maya({ read = true }: { read?: boolean }) {
  return (
    <>
    {/* what Maya made */}
    <div className="ly d">
      <div className="sd">
        <h5>Contact me</h5>
        <div data-t="side">
          <div className="ic"><i />maya.chen@mail.com</div>
          <div className="ic"><i />(555) 014-2290</div>
          <div className="ic"><i />Lakeside, CA</div>
        </div>
        <h5>Computer skills</h5>
        <table data-t="sk">
          <tbody>
            <tr><td>SQL</td><td>Excel</td></tr>
            <tr><td>Python</td><td>Tableau</td></tr>
          </tbody>
        </table>
        <h5>Strengths</h5>
        <div className="bars">
          <div>Teamwork<s style={{ "--w": "86%" } as React.CSSProperties} /></div>
          <div>Communication<s style={{ "--w": "74%" } as React.CSSProperties} /></div>
          <div>Creativity<s style={{ "--w": "80%" } as React.CSSProperties} /></div>
        </div>
        <h5>Languages</h5>
        English, Mandarin
      </div>
      <div className="mn">
        <h3>Maya Chen</h3>
        <div className="rtg">Student</div>
        <h5>Profile</h5>
        <p>Economics student who loves working with data and telling stories with numbers.</p>
        <h5>Experience</h5>
        <p><b data-t="exp">Halden Analytics, Intern</b></p>
        <ul>
          <li>Helped the team with weekly reports in Tableau</li>
          <li><span data-t="resp">Responsible for data entry</span></li>
          <li>Attended client meetings</li>
        </ul>
        <p><b>Marketing Society, Volunteer</b> <span className="dt">2024 – now</span></p>
        <ul><li>Social media and events</li></ul>
        <h5>Projects</h5>
        <ul>
          <li>Worked on a group project predicting churn</li>
          <li>Used Python and made charts for class</li>
        </ul>
        <h5>Education</h5>
        <p><b>Lakeside University</b></p>
        <p><span data-t="edu">Economics, in progress</span></p>
        <h5>Activities</h5>
        <p>Marketing Society, Chess Club, Hiking</p>
      </div>
    </div>
    {/* what an ATS reads */}
    {read && (<div className="ly x">
      CONTACT ME Maya Chen<br />
      maya.chen@mail.com STUDENT<br />
      <u>(555) 014-2290 PROFILE Economics</u><br />
      <u>Lakeside, CA student who loves working</u><br />
      COMPUTER SKILLS with data and telling stories<br />
      <u>SQL Excel with numbers. EXPERIENCE</u><br />
      <u>Python Tableau Halden Analytics, Intern</u><br />
      STRENGTHS • Helped the team with weekly<br />
      Teamwork reports in Tableau<br />
      Communication • Responsible for data entry<br />
      Creativity • Attended client meetings<br />
      LANGUAGES Marketing Society, Volunteer<br />
      English, Mandarin 2024 – now<br />
      • Social media and events<br />
      PROJECTS • Worked on a group project<br />
      predicting churn • Used Python and made<br />
      charts for class EDUCATION Lakeside<br />
      University Economics, in progress<br />
      ACTIVITIES Marketing Society, Chess Club,<br />
      Hiking
    </div>)}
    </>
  );
}
