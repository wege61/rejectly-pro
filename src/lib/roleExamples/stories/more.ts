import type { RoleStory } from "./types";

/*
 * Eight more examples, written from each role page's first draft and finished
 * resume. None of these people is real; companies are fictional unless they're
 * public programs (IRS VITA, Habitat for Humanity, SHRM).
 */

const AUTH: [string, string] = ["Are you legally authorized to work in the United States?", "Yes · No"];
const SPONSOR: [string, string] = ["Will you now or in the future require visa sponsorship?", "Yes · No"];

export const productManager: RoleStory = {
  role: "Product manager",
  prep: "for a",
  name: "Jordan Lee",
  sym: "●",
  head: { b: "Future Product Leader", a: "Associate Product Manager" },
  contact: ["Lakeside, CA", "(555) 014-3368", "jordan.lee@mail.com", "linkedin.com/in/jordanlee"],
  sum: {
    b: "A passionate, results-driven future product leader who thrives at the intersection of business, technology and design.",
    a: "Business graduate (B.S., May 2026) with a computer science minor and a product management internship at a health tech startup. Writes requirements, runs user interviews and reads A/B test results in SQL. Looking for an associate product manager role.",
  },
  exp: [
    {
      t: { b: "Product Intern", a: "Product Management Intern" },
      org: "Lumen Health",
      loc: "Lakeside, CA",
      d: { b: "Summer 2025", a: "Jun 2025 – Aug 2025" },
      k: {
        b: ["Responsible for writing PRDs", "Worked with engineering on features", "Helped with user research"],
        a: [
          "Wrote 4 product requirements documents (PRDs) for the patient scheduling app and reviewed each with engineering and design",
          "Ran 12 user interviews with clinic staff and turned the findings into the team’s top 3 backlog items",
          "Sized the no-show problem with SQL on 9 months of appointments: 14% of booked visits were missed",
          "Tracked an A/B test of appointment reminders that cut missed appointments by 9% in the pilot clinics",
        ],
      },
    },
    {
      t: { b: "Product Club", a: "Vice President, Product Club" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "Sep 2024 – May 2026" },
      k: {
        b: [],
        a: ["Organized 6 product teardown workshops for 150+ members", "Started a mentoring program that paired 20 students with product managers at local startups"],
      },
    },
  ],
  proj: [
    {
      t: { b: "Lakeside Hackathon", a: "Campus parking finder – Lakeside Hackathon – Figma, Firebase" },
      d: { b: "", a: "Mar 2025" },
      k: { b: ["Made an app for campus parking"], a: ["Led a team of 4 to build a campus parking finder in 36 hours; wrote the user flows and the pitch, and placed 3rd of 22 teams"] },
    },
  ],
  edu: [
    {
      deg: { b: "Business", a: "B.S. Business Administration, minor in Computer Science" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "2022 – Present", a: "May 2026" },
      x: { b: "", a: "GPA 3.5. Coursework: Product Management, Statistics, Database Systems, Marketing Research" },
    },
  ],
  skills: {
    img: ["Leadership", "Communication", "Strategy", "Agile"],
    b: "Leadership, Communication, Strategy, Agile",
    a: [
      ["Product", "Product requirements documents (PRDs), user research, A/B testing, roadmapping, OKRs, user stories"],
      ["Tools", "SQL, Jira, Figma, Amplitude, Google Analytics, Excel"],
      ["Methods", "Agile (Scrum), prioritization (RICE), usability testing"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: ["Interests: startups, podcasts, travel"], a: [] },
  search: {
    who: "A recruiter filling an associate product manager role",
    g: [["associate product manager", "APM", "product manager"], ["product requirements", "PRD", "user stories"], ["SQL"], ["A/B testing", "user research"]],
  },
  knock: [
    AUTH,
    SPONSOR,
    ["Do you have a bachelor’s degree, or will you complete one by June 2026?", "Yes · No"],
    ["This role is in our San Francisco office four days a week. Can you commit to that?", "Yes · No"],
  ],
  lede: "Jordan has one product internship, a student club and a hackathon project.",
};

export const uxDesigner: RoleStory = {
  role: "UX designer",
  prep: "for a",
  name: "Amara Okafor",
  sym: "✦",
  head: { b: "Creative UX/UI Designer", a: "UX Designer" },
  contact: ["Lakeside, CA", "(555) 014-5512", "amara.okafor@mail.com", "linkedin.com/in/amaraokafor", "amaraokafor.design"],
  sum: {
    b: "I’m a creative, detail-oriented designer who loves making things beautiful and easy to use.",
    a: "Interaction design graduate (B.F.A., May 2026) with a UX internship at a product studio and two case studies on research-led redesigns, both at amaraokafor.design. Looking for an entry-level UX or product designer role.",
  },
  exp: [
    {
      t: { b: "Design Intern", a: "UX Design Intern" },
      org: "Brightline Studio",
      loc: "Lakeside, CA",
      d: { b: "Summer 2025", a: "Jun 2025 – Aug 2025" },
      k: {
        b: ["Designed screens for the app", "Did user testing", "Made the design system"],
        a: [
          "Designed 14 screens for a grocery delivery app’s checkout flow in Figma and handed them off to 3 engineers",
          "Ran 6 moderated usability tests and changed the checkout layout based on what users missed",
          "Built 40+ reusable components for the studio’s Figma design system, each with documented states",
        ],
      },
    },
  ],
  proj: [
    {
      t: { b: "Campus Eats redesign", a: "Campus Eats app redesign – Case study – Figma, Maze" },
      d: { b: "", a: "Jan 2026 – Apr 2026" },
      k: {
        b: ["Click here to see the case study"],
        a: ["Interviewed 10 students about ordering food on campus and cut the order flow from 7 steps to 4", "Tested the new flow with 5 students; every one of them finished an order without help"],
      },
    },
    {
      t: { b: "Bus tracker concept", a: "Campus bus tracker concept – Figma, ProtoPie" },
      d: { b: "", a: "Sep 2025 – Dec 2025" },
      k: { b: [], a: ["Designed and prototyped a real-time shuttle tracker with a high-contrast mode checked against WCAG AA"] },
    },
  ],
  edu: [
    {
      deg: { b: "Interaction Design", a: "B.F.A. Interaction Design" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "2022 – 2026", a: "May 2026" },
      x: { b: "", a: "Coursework: User Research Methods, Interaction Design, Prototyping, Accessibility" },
    },
  ],
  skills: {
    img: ["Figma", "Sketch", "Illustrator", "Prototyping"],
    b: "Figma, Sketch, Illustrator, Prototyping",
    a: [
      ["Design", "User research, usability testing, wireframing, prototyping, design systems, accessibility (WCAG)"],
      ["Tools", "Figma, ProtoPie, Maze, Adobe Illustrator, HTML and CSS"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: ["Say hello on Behance"], a: [] },
  search: {
    who: "A recruiter filling an entry-level UX designer role",
    g: [["UX designer", "product designer", "UI/UX designer"], ["Figma"], ["usability testing", "user research"], ["prototyping", "wireframing"]],
  },
  knock: [
    AUTH,
    SPONSOR,
    ["Please share a link to your portfolio.", "Required"],
    ["This role is hybrid, three days a week in our Austin office. Can you commit to that?", "Yes · No"],
  ],
  lede: "Amara has one design internship and two case studies.",
};

export const projectManager: RoleStory = {
  role: "Project manager",
  prep: "for a",
  name: "Marcus Johnson",
  sym: "■",
  head: { b: "Organized Team Player", a: "Project Coordinator" },
  contact: ["Lakeside, CA", "(555) 014-8820", "marcus.johnson@mail.com", "linkedin.com/in/marcusjohnson"],
  sum: {
    b: "To obtain a challenging position where I can utilize my organizational skills and grow professionally.",
    a: "Business graduate (B.S., May 2026) in operations management with a project coordinator internship on a three-site technology rollout. Keeps schedules, RAID logs and status reports. CAPM candidate. Looking for an entry-level project coordinator role.",
  },
  exp: [
    {
      t: { b: "Intern", a: "Project Coordinator Intern" },
      org: "Northgate Logistics",
      loc: "Lakeside, CA",
      d: { b: "", a: "Jun 2025 – Aug 2025" },
      k: {
        b: ["Managed schedules and deadlines", "Kept track of issues", "Wrote status reports for stakeholders"],
        a: [
          "Kept the schedule for a warehouse scanner rollout across 3 sites in Smartsheet and sent weekly status reports to 12 stakeholders",
          "Tracked 45 risks, issues and decisions in a RAID log and followed up until each had an owner and a date",
          "Logged rollout tasks in Jira and kept the decision log in Confluence up to date",
          "Organized 9 vendor meetings and sent the action items within a day of each",
        ],
      },
    },
    {
      t: { b: "Volunteer", a: "Build Project Lead (volunteer)" },
      org: "Habitat for Humanity, Lakeside University chapter",
      loc: "Lakeside, CA",
      d: { b: "", a: "Sep 2024 – May 2025" },
      k: {
        b: ["Led a team on a volunteer build"],
        a: ["Planned a 6-week home build with 30 volunteers and kept it within a $4,500 budget", "Set up a shift sign-up sheet and tool checklist that cut Saturday no-shows from about 1 in 4 to 1 in 10"],
      },
    },
  ],
  proj: [],
  edu: [
    {
      deg: { b: "Business", a: "B.S. Business Administration (Operations Management)" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "May 2026" },
      x: { b: "", a: "Coursework: Project Management, Operations Management, Supply Chain, Business Statistics" },
    },
  ],
  skills: {
    img: ["Team player", "Detail-oriented", "Hard worker", "Time management"],
    b: "Team player, Detail-oriented, Hard worker, Time management",
    a: [
      ["Project", "Scheduling, RAID logs, budget tracking, status reporting, stakeholder communication, Agile (Scrum)"],
      ["Tools", "Smartsheet, Microsoft Project, Jira, Confluence, Excel"],
    ],
  },
  certs: { b: "", a: "Certified Associate in Project Management (CAPM), Project Management Institute, expected Dec 2026" },
  extra: { b: ["References available upon request"], a: [] },
  search: {
    who: "A recruiter filling a project coordinator role",
    g: [["project coordinator", "project manager", "project assistant"], ["Smartsheet", "Microsoft Project"], ["Jira", "Confluence"], ["CAPM", "PMP", "Agile"]],
  },
  knock: [
    AUTH,
    ["Do you have a bachelor’s degree?", "Yes · No"],
    ["This role is on-site in Lakeside five days a week. Can you commit to that?", "Yes · No"],
    ["Do you hold, or are you working toward, a CAPM or PMP certification?", "Yes · No"],
  ],
  lede: "Marcus has one project internship and a volunteer build he led.",
};

export const salesRepresentative: RoleStory = {
  role: "Sales representative",
  prep: "for a",
  name: "Lucía Gómez",
  sym: "★",
  head: { b: "Sales Superstar 🚀", a: "Sales Development Representative" },
  contact: ["Lakeside, CA", "(555) 014-2783", "lucia.gomez@mail.com", "linkedin.com/in/luciagomez"],
  sum: {
    b: "Hungry, competitive closer who LOVES the thrill of the deal!!",
    a: "Communication graduate (B.A., May 2026) with a sales development internship at a software company, a year of retail sales and two years of phone fundraising. Comfortable making 50 calls a day. Looking for an SDR or BDR role.",
  },
  exp: [
    {
      t: { b: "Sales Intern", a: "Sales Development Intern" },
      org: "Quillstack",
      loc: "Lakeside, CA",
      d: { b: "Summer 2025", a: "Jun 2025 – Aug 2025" },
      k: {
        b: ["Crushed my call targets 🔥", "Booked tons of meetings", "Used a CRM"],
        a: [
          "Made 50 cold calls a day on average and booked 18 demos for the account executives in 10 weeks",
          "Wrote and tested 3 email sequences in HubSpot; the best one got a 12% reply rate",
          "Logged every call, email and next step in HubSpot so the account executives could pick up each lead",
        ],
      },
    },
    {
      t: { b: "Caller", a: "Student Caller, Alumni Phonathon" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "2024 – 2026", a: "Sep 2024 – May 2026" },
      k: { b: [], a: ["Raised $8,200 from alumni over 2 semesters of evening calls"] },
    },
    {
      t: { b: "Sales Associate", a: "Sales Associate" },
      org: "Harbor Outfitters",
      loc: "Lakeside, CA",
      d: { b: "2023 – 2024", a: "Jun 2023 – Aug 2024" },
      k: { b: ["Hit 110%!!"], a: ["Reached 110% of my monthly sales target in 4 of 6 months and opened 70+ loyalty accounts"] },
    },
  ],
  proj: [],
  edu: [
    {
      deg: { b: "Communication", a: "B.A. Communication" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "May 2026" },
      x: { b: "", a: "Coursework: Persuasion, Negotiation, Business Writing, Public Speaking" },
    },
  ],
  skills: {
    img: ["Closer", "Hunter", "People person", "Hustler"],
    b: "Closer, Hunter, People person, Hustler",
    a: [
      ["Sales", "Cold calling, prospecting, lead qualification, email outreach, objection handling, pipeline and quota tracking"],
      ["Tools", "HubSpot CRM, LinkedIn Sales Navigator, Excel"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: [], a: [] },
  search: {
    who: "A recruiter filling a sales development representative role",
    g: [["sales development", "SDR", "BDR"], ["cold calling", "prospecting"], ["HubSpot", "Salesforce"], ["quota", "target"]],
  },
  knock: [
    AUTH,
    ["This role is in our Denver office five days a week. Can you commit to that?", "Yes · No"],
    ["The pay is a base salary plus commission. Is that acceptable?", "Yes · No"],
    ["When can you start?", "Date"],
  ],
  lede: "Lucía has a sales internship, a year in retail and two years on a phonathon.",
};

export const teacher: RoleStory = {
  role: "Teacher",
  prep: "for a",
  name: "Jamal Wright",
  sym: "✎",
  head: { b: "Passionate Educator", a: "Elementary Teacher, Multiple Subject Credential" },
  contact: ["Lakeside, CA", "(555) 014-6245", "jamal.wright@mail.com", "linkedin.com/in/jamalwright"],
  sum: {
    b: "I believe every child can learn and deserves a safe, joyful classroom where curiosity is celebrated and every voice is heard.",
    a: "New elementary teacher with a preliminary California multiple subject credential and a full semester of student teaching in third grade, including 6 English learners. Looking for a first-year teaching position in grades 2 to 5.",
  },
  lic: {
    b: "Credential: Certified!",
    a: [
      ["Preliminary Multiple Subject Teaching Credential, California Commission on Teacher Credentialing", "Issued Jun 2026"],
      ["CPR and First Aid, American Red Cross", "Mar 2026"],
    ],
  },
  exp: [
    {
      t: { b: "Student Teacher", a: "Student Teacher, Grade 3" },
      org: "Maple Street Elementary, Lakeside Unified School District",
      loc: "Lakeside, CA",
      d: { b: "Spring 2026", a: "Jan 2026 – May 2026" },
      k: {
        b: ["Inspired young minds", "Taught lessons", "Managed the classroom"],
        a: [
          "Planned and taught daily math and reading lessons for a class of 26 students, 6 of them English learners",
          "Used weekly exit tickets to regroup students for small-group reading; the share meeting the fractions unit goal rose from 60% to 81%",
          "Led the class on my own for the last 4 weeks of the semester, following the school’s classroom management plan",
        ],
      },
    },
    {
      t: { b: "Tutoring", a: "Math and Reading Tutor" },
      org: "Lakeside Learning Center",
      loc: "Lakeside, CA",
      d: { b: "", a: "Sep 2024 – Dec 2025" },
      k: { b: [], a: ["Tutored 8 students in grades 2 to 5 each week and sent a short progress note to families after every session"] },
    },
    {
      t: { b: "Counselor", a: "Camp Counselor" },
      org: "Camp Willow",
      loc: "Lakeside, CA",
      d: { b: "Summer 2024", a: "Jun 2024 – Aug 2024" },
      k: { b: ["Worked with kids"], a: ["Led a cabin group of 10 campers aged 8 to 10 and ran 3 outdoor science activities a day"] },
    },
  ],
  proj: [],
  edu: [
    {
      deg: { b: "Liberal Studies", a: "B.A. Liberal Studies" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "May 2026" },
      x: { b: "", a: "Coursework: Teaching Reading, Mathematics Methods, Classroom Management, Teaching English Learners" },
    },
  ],
  skills: {
    img: ["Patience", "Creativity", "Kindness", "Organization"],
    b: "Patience, Creativity, Kindness, Organization",
    a: [
      ["Teaching", "Lesson planning, differentiated instruction, formative assessment, small-group reading, supporting English learners, classroom management"],
      ["Tools", "Google Classroom, Seesaw, Microsoft Office"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: ["References available upon request"], a: [] },
  search: {
    who: "A district recruiter filling elementary teaching positions",
    g: [["multiple subject", "elementary teacher"], ["credential"], ["English learners", "ELD"], ["classroom management", "differentiated instruction"]],
  },
  knock: [
    ["Do you hold, or will you hold by August 2026, a valid California multiple subject credential?", "Yes · No"],
    ["Do you have a current TB clearance and fingerprint clearance (Live Scan)?", "Yes · No"],
    AUTH,
    ["Which grade levels can you teach?", "Choose all that apply"],
  ],
  lede: "Jamal has a semester of student teaching, a year of tutoring and a summer at camp.",
};

export const humanResources: RoleStory = {
  role: "Human resources",
  prep: "in",
  name: "Ryan Patel",
  sym: "❖",
  head: { b: "People Person", a: "HR Coordinator" },
  contact: ["Lakeside, CA", "(555) 014-5376", "ryan.patel@mail.com", "linkedin.com/in/ryanpatel"],
  sum: {
    b: "Seeking an HR position where I can use my people skills to make a positive impact on employees.",
    a: "Human resource management graduate (B.S., May 2026) with an HR internship at a 400-person manufacturer and two years in a campus student employment office. Schedules interviews, runs onboarding and I-9s, and keeps records in Workday. Looking for an HR coordinator role.",
  },
  exp: [
    {
      t: { b: "HR Intern", a: "Human Resources Intern" },
      org: "Kestrel Manufacturing",
      loc: "Lakeside, CA",
      d: { b: "Summer 2025", a: "Jun 2025 – Aug 2025" },
      k: {
        b: ["Helped with recruiting", "Did onboarding", "Handled HR paperwork"],
        a: [
          "Scheduled 85 interviews for 14 open roles and kept candidate status current in Workday",
          "Ran onboarding paperwork for 22 new hires, including I-9 employment eligibility verification",
          "Audited 300+ employee files for missing forms and fixed or flagged each one with HR",
        ],
      },
    },
    {
      t: { b: "Student Employment Office", a: "Student Assistant, Student Employment Office" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "Sep 2024 – May 2026" },
      k: { b: ["Helped students find jobs"], a: ["Answered 40 student job questions a week and processed hiring paperwork for 150+ student workers each semester"] },
    },
    {
      t: { b: "SHRM Student Chapter", a: "Events Chair, SHRM Student Chapter" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "Sep 2024 – May 2025" },
      k: { b: [], a: ["Organized 5 talks with local HR leaders for 60 members"] },
    },
  ],
  proj: [],
  edu: [
    {
      deg: { b: "HR", a: "B.S. Human Resource Management" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "May 2026" },
      x: { b: "", a: "Coursework: Employment Law, Compensation and Benefits, Talent Acquisition, Organizational Behavior" },
    },
  ],
  skills: {
    img: ["HR", "People person", "Good listener", "HRIS"],
    b: "HR, People person, Good listener, HRIS",
    a: [
      ["HR", "Recruiting coordination, interview scheduling, onboarding, I-9 employment eligibility verification, benefits enrollment, employee records"],
      ["Systems", "Workday, applicant tracking systems, Excel, Microsoft Office"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: [], a: [] },
  search: {
    who: "A recruiter filling an HR coordinator role",
    g: [["HR coordinator", "human resources coordinator", "HR assistant"], ["onboarding"], ["Workday", "HRIS"], ["I-9", "benefits"]],
  },
  knock: [
    AUTH,
    ["Do you have a bachelor’s degree in human resources or a related field?", "Yes · No"],
    ["This role is on-site at our Lakeside plant five days a week. Can you commit to that?", "Yes · No"],
    ["Are you willing to complete a background check?", "Yes · No"],
  ],
  lede: "Ryan has an HR internship, two years in a student employment office and a club role.",
};

export const businessAnalyst: RoleStory = {
  role: "Business analyst",
  prep: "for a",
  name: "Elena Petrova",
  sym: "▶",
  head: { b: "Strategic Thinker & Problem Solver", a: "Business Analyst" },
  contact: ["Lakeside, CA", "(555) 014-8402", "elena.petrova@mail.com", "linkedin.com/in/elenapetrova"],
  sum: {
    b: "Results-driven analyst who leverages cross-functional synergies to drive data-driven, best-in-class business outcomes.",
    a: "Information systems graduate (B.S., May 2026) with a business analyst internship at a regional bank and a process redesign that campus dining piloted. Writes requirements and UAT cases, maps processes in BPMN, and queries data in SQL. Looking for an entry-level business analyst role.",
  },
  exp: [
    {
      t: { b: "BA Intern", a: "Business Analyst Intern" },
      org: "Riverton Bank",
      loc: "Lakeside, CA",
      d: { b: "Summer 2025", a: "Jun 2025 – Aug 2025" },
      k: {
        b: ["Wrote BRDs", "Supported UAT", "Leveraged data to drive insights"],
        a: [
          "Interviewed 9 loan officers and wrote the business requirements document (BRD) for a new loan intake form",
          "Mapped the loan intake process in Visio (BPMN) and found 2 of 9 steps that repeated data entry; both were removed",
          "Wrote 30 user acceptance testing (UAT) cases in Jira and tracked 11 defects to resolution before launch",
        ],
      },
    },
  ],
  proj: [
    {
      t: { b: "Campus Dining process project", a: "Campus dining order process redesign – SQL, Excel" },
      d: { b: "", a: "Jan 2026 – Apr 2026" },
      k: {
        b: ["Optimized workflows"],
        a: ["Timed 120 lunch orders and used SQL and Excel to show where the queue backed up", "Proposed a pre-order pickup shelf that dining services piloted; the average wait fell 36%, from 11 to 7 minutes, in the pilot week"],
      },
    },
    {
      t: { b: "Case Competition", a: "Lakeside Business Case Competition – Team of 4" },
      d: { b: "", a: "Oct 2025" },
      k: { b: [], a: ["Built the cost model in Excel for a retail inventory case and placed 2nd of 18 teams"] },
    },
  ],
  edu: [
    {
      deg: { b: "Information Systems", a: "B.S. Information Systems" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "", a: "May 2026" },
      x: { b: "", a: "Coursework: Systems Analysis and Design, Database Management, Business Process Management, Statistics" },
    },
  ],
  skills: {
    img: ["Strategic thinking", "Problem solving", "Synergy building"],
    b: "Strategic thinking, Problem solving, Synergy building",
    a: [
      ["Analysis", "Requirements gathering, BRDs, user stories, process mapping (BPMN), user acceptance testing (UAT)"],
      ["Tools", "SQL, Excel (pivot tables), Visio, Jira, Confluence, Tableau"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: [], a: [] },
  search: {
    who: "A recruiter filling an entry-level business analyst role",
    g: [["business analyst", "business systems analyst"], ["requirements"], ["SQL"], ["UAT", "user acceptance testing", "process mapping"]],
  },
  knock: [
    AUTH,
    SPONSOR,
    ["Do you have a bachelor’s degree, or will you complete one by June 2026?", "Yes · No"],
    ["This role is hybrid, two days a week in our Lakeside office. Can you commit to that?", "Yes · No"],
  ],
  lede: "Elena has one analyst internship, a process project and a case competition.",
};

export const accountant: RoleStory = {
  role: "Accountant",
  prep: "for an",
  name: "Omar Haddad",
  nameB: "Omar Haddad, CPA",
  sym: "▪",
  head: { b: "Future Big Four Leader", a: "Staff Accountant – CPA Exam Candidate" },
  contact: ["Lakeside, CA", "(555) 014-3091", "omar.haddad@mail.com", "linkedin.com/in/omarhaddad"],
  sum: {
    b: "Detail-oriented, 100% accurate accounting professional with a passion for numbers.",
    a: "Accounting graduate (B.S., May 2026) with an audit internship at a regional CPA firm and two seasons of volunteer tax preparation. CPA exam candidate. Looking for a staff accountant or audit associate role.",
  },
  exp: [
    {
      t: { b: "Audit Intern", a: "Audit Intern" },
      org: "Pryor & Webb LLP",
      loc: "Lakeside, CA",
      d: { b: "01/2026 – 04/2026", a: "Jan 2026 – Apr 2026" },
      k: {
        b: ["Did audit work", "Reconciled accounts", "Used accounting software"],
        a: [
          "Tested 60 cash and accounts payable samples for 3 nonprofit audit clients and documented each in the workpapers",
          "Reconciled 2,400 general ledger lines to bank statements in Excel using pivot tables and VLOOKUP",
          "Drafted the cash and accounts payable sections of the financial statements for the senior’s review",
        ],
      },
    },
    {
      t: { b: "Volunteer", a: "Volunteer Tax Preparer (IRS VITA)" },
      org: "Lakeside Community Center",
      loc: "Lakeside, CA",
      d: { b: "Spring ’25", a: "Feb 2025 – Apr 2026" },
      k: { b: ["Prepared tax returns"], a: ["Prepared 45 federal and state returns for low-income families over 2 tax seasons, each checked by a second preparer"] },
    },
    {
      t: { b: "Treasurer", a: "Treasurer, Accounting Society" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "Sep 2024 – Present", a: "Sep 2024 – May 2026" },
      k: { b: [], a: ["Kept the books for a $12,000 annual budget in QuickBooks and closed each month within 5 days"] },
    },
  ],
  proj: [],
  edu: [
    {
      deg: { b: "Accounting", a: "B.S. Accounting" },
      org: "Lakeside University",
      loc: "Lakeside, CA",
      d: { b: "2026", a: "May 2026" },
      x: { b: "", a: "Coursework: Intermediate Accounting I and II, Auditing, Federal Taxation, Cost Accounting. CPA exam candidate" },
    },
  ],
  skills: {
    img: ["Excel", "Accounting", "Attention to detail"],
    b: "Excel, Accounting, Attention to detail",
    a: [
      ["Accounting", "GAAP, account reconciliation, journal entries, accounts payable and receivable, month-end close, audit sampling, tax preparation"],
      ["Tools", "Excel (pivot tables, VLOOKUP), QuickBooks, NetSuite"],
    ],
  },
  certs: { b: "", a: "" },
  extra: { b: [], a: [] },
  search: {
    who: "A recruiter filling a staff accountant role",
    g: [["staff accountant", "audit associate", "accountant"], ["GAAP"], ["reconciliation", "reconciled"], ["QuickBooks", "NetSuite", "SAP"]],
  },
  knock: [
    AUTH,
    ["Do you have a bachelor’s degree in accounting?", "Yes · No"],
    ["Will you have 150 semester hours toward CPA licensure by your start date?", "Yes · No"],
    ["Busy season runs January to April, often 55 hours a week. Can you commit to that?", "Yes · No"],
  ],
  lede: "Omar has an audit internship, two seasons of volunteer tax returns and a club’s books.",
};
