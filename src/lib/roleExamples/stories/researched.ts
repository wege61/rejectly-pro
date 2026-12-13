import type { RoleStory } from "./types";

/* The four researched examples (night 4). None of these people is real. */

export const dataAnalyst: RoleStory = {
  "role": "Data analyst",
  "name": "Maya Chen",
  "sym": "◆",
  "head": {
    "b": "Student",
    "a": "Data Analyst"
  },
  "contact": [
    "Lakeside, CA",
    "(555) 014-2290",
    "maya.chen@mail.com",
    "linkedin.com/in/mayachen",
    "github.com/mayachen"
  ],
  "sum": {
    "b": "Passionate, detail-oriented economics student who loves turning data into stories.",
    "a": "Economics graduate (B.S., May 2026) with a data analyst internship and two public projects in SQL and Python. Builds Tableau dashboards and writes the queries behind them. Looking for an entry-level data analyst role."
  },
  "exp": [
    {
      "t": {
        "b": "Intern",
        "a": "Data Analyst Intern"
      },
      "org": "Halden Analytics",
      "loc": "Lakeside, CA",
      "d": {
        "b": "Summer 2025",
        "a": "Jun 2025 – Aug 2025"
      },
      "k": {
        "b": [
          "Helped the team with weekly reports in Tableau",
          "Responsible for data entry tasks",
          "Attended client meetings"
        ],
        "a": [
          "Rebuilt the weekly sales report as a Tableau dashboard fed by SQL queries, cutting prep from about 5 hours to 40 minutes a week",
          "Cleaned and merged 14 months of CRM and order data (about 210,000 rows) in Python (pandas) for a pricing review",
          "Found duplicate customer IDs on 3% of accounts and wrote the SQL check the team now runs every month",
          "Presented regional sales trends to 8 account managers; two of their questions became new dashboard filters"
        ]
      }
    },
    {
      "t": {
        "b": "Research Assistant",
        "a": "Research Assistant, Department of Economics"
      },
      "org": "Lakeside University",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2024 – 2026",
        "a": "Sep 2024 – May 2026"
      },
      "k": {
        "b": [
          "Assisted a professor with research"
        ],
        "a": [
          "Collected and cleaned county-level wage data from the Bureau of Labor Statistics (3,100 counties, 10 years) for a study on minimum wage",
          "Ran fixed-effects regressions in R and wrote the methods appendix of the working paper"
        ]
      }
    }
  ],
  "proj": [
    {
      "t": {
        "b": "Group project predicting churn",
        "a": "Subscription churn analysis – Python, scikit-learn, Tableau Public"
      },
      "d": {
        "b": "",
        "a": "Jan 2026 – May 2026"
      },
      "k": {
        "b": [
          "Used Python and made charts for class"
        ],
        "a": [
          "With a team of 4, built a logistic regression on a public telecom dataset of 7,043 customers that flagged likely cancellations with 80% accuracy",
          "Found that month-to-month customers left at about 15 times the rate of two-year customers; published the dashboard on Tableau Public"
        ]
      }
    },
    {
      "t": {
        "b": "",
        "a": "Lakeside bike-share demand – SQL (BigQuery), Looker Studio"
      },
      "d": {
        "b": "",
        "a": "Sep 2025 – Dec 2025"
      },
      "k": {
        "b": [],
        "a": [
          "Queried 1.2 million public trip records to find peak hours by station and wrote the findings up in a two-page memo"
        ]
      }
    }
  ],
  "edu": [
    {
      "deg": {
        "b": "Economics",
        "a": "B.S. Economics, minor in Statistics"
      },
      "org": "Lakeside University",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2022 – Present",
        "a": "May 2026"
      },
      "x": {
        "b": "",
        "a": "GPA 3.6. Dean’s List, four semesters. Coursework: Econometrics, Probability and Statistics, Database Systems, Data Visualization"
      }
    }
  ],
  "skills": {
    "img": [
      "Excel",
      "SQL",
      "Python",
      "Tableau"
    ],
    "b": "Excel, SQL, Python, Tableau",
    "a": [
      [
        "Languages",
        "SQL, Python (pandas, NumPy, scikit-learn), R"
      ],
      [
        "Tools",
        "Tableau, Power BI, Excel (pivot tables, XLOOKUP, Power Query), Google BigQuery, Looker Studio, Git"
      ],
      [
        "Methods",
        "Data cleaning, regression, A/B test analysis, data visualization"
      ]
    ]
  },
  "certs": {
    "b": "Google cert ✓",
    "a": "Google Data Analytics Professional Certificate (Coursera), 2025"
  },
  "extra": {
    "b": [
      "Social media for Marketing Society"
    ],
    "a": []
  },
  "search": {
    "who": "A recruiter filling an entry-level data analyst role",
    "g": [
      [
        "data analyst",
        "reporting analyst",
        "BI analyst"
      ],
      [
        "SQL"
      ],
      [
        "Tableau",
        "Power BI",
        "Looker"
      ],
      [
        "Python",
        "Excel"
      ]
    ]
  },
  "stat": "SQL is named in 71% of data analyst postings, Python in 46%, Power BI in 32%, Tableau in 31% and Excel in 29% (Huntr, 62,963 postings).",
  "knock": [
    [
      "Are you legally authorized to work in the United States?",
      "Yes · No"
    ],
    [
      "Will you now or in the future require visa sponsorship?",
      "Yes · No"
    ],
    [
      "Do you have a bachelor’s degree, or will you complete one by June 2026?",
      "Yes · No"
    ],
    [
      "This role is hybrid, three days a week in our Chicago office. Can you commit to that?",
      "Yes · No"
    ],
    [
      "How many years of SQL experience do you have?",
      "None · Less than 1 · 1–2 · 3+"
    ]
  ],
  "prep": "for a",
  "lede": "Maya has one internship, one research job and two class projects."
};

export const softwareEngineer: RoleStory = {
  "role": "Software engineer",
  "name": "Sam Rivera",
  "sym": "</>",
  "head": {
    "b": "Coder – Builder – Learner",
    "a": "Software Engineer"
  },
  "contact": [
    "Austin, TX",
    "(555) 012-7730",
    "sam.rivera@mail.com",
    "linkedin.com/in/samrivera",
    "github.com/samrivera"
  ],
  "sum": {
    "b": "Passionate coder who loves solving problems and learning new technologies.",
    "a": "Computer science graduate (B.S., May 2026) with a backend internship in Java and Spring Boot and a full-stack app with 300 users. Looking for a new grad software engineer role."
  },
  "exp": [
    {
      "t": {
        "b": "SWE Intern",
        "a": "Software Engineering Intern"
      },
      "org": "Northwind Pay",
      "loc": "Austin, TX",
      "d": {
        "b": "Summer 2025",
        "a": "May 2025 – Aug 2025"
      },
      "k": {
        "b": [
          "Worked on backend features",
          "Wrote tests",
          "Fixed bugs"
        ],
        "a": [
          "Built a refund-status API endpoint in Java (Spring Boot) for the support team, cutting average lookup time from about 4 minutes to under 30 seconds",
          "Raised test coverage of the refunds service from 61% to 85% with JUnit unit and integration tests",
          "Closed 14 backlog bugs, each through code review, and shadowed two weeks of on-call"
        ]
      }
    },
    {
      "t": {
        "b": "TA",
        "a": "Teaching Assistant, Data Structures"
      },
      "org": "Lakeside University",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2024 – 2026",
        "a": "Aug 2024 – May 2026"
      },
      "k": {
        "b": [
          "Helped students"
        ],
        "a": [
          "Held weekly office hours for a class of 120 and wrote 40 autograder tests in Python"
        ]
      }
    }
  ],
  "proj": [
    {
      "t": {
        "b": "Book app",
        "a": "Shelfie, a book-swap web app – React, TypeScript, Node.js, PostgreSQL, Docker, AWS"
      },
      "d": {
        "b": "",
        "a": "Jan 2026 – Apr 2026"
      },
      "k": {
        "b": [
          "Made a website for swapping books"
        ],
        "a": [
          "Designed the schema and REST API; deployed with Docker on AWS (EC2, RDS); 300 sign-ups across two campuses"
        ]
      }
    },
    {
      "t": {
        "b": "",
        "a": "Raft consensus in Go – Distributed Systems course"
      },
      "d": {
        "b": "",
        "a": "Sep 2025 – Dec 2025"
      },
      "k": {
        "b": [],
        "a": [
          "Implemented leader election and log replication; passes all 50 course tests, including network partitions"
        ]
      }
    }
  ],
  "edu": [
    {
      "deg": {
        "b": "Computer Science",
        "a": "B.S. Computer Science"
      },
      "org": "Lakeside University",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2022 – Present",
        "a": "May 2026"
      },
      "x": {
        "b": "",
        "a": "GPA 3.5. Coursework: Data Structures, Algorithms, Operating Systems, Databases, Distributed Systems"
      }
    }
  ],
  "skills": {
    "img": [
      "Java",
      "Python",
      "React",
      "Git"
    ],
    "b": "Java, Python, React, Git",
    "a": [
      [
        "Languages",
        "Java, Python, TypeScript, Go, SQL, C"
      ],
      [
        "Frameworks",
        "Spring Boot, React, Node.js"
      ],
      [
        "Tools",
        "Git, Docker, AWS (EC2, S3, RDS), PostgreSQL, Linux, GitHub Actions"
      ]
    ]
  },
  "certs": {
    "b": "",
    "a": ""
  },
  "extra": {
    "b": [
      "Hackathon participant"
    ],
    "a": []
  },
  "search": {
    "who": "A recruiter filling a new grad software engineer role",
    "g": [
      [
        "software engineer",
        "software developer"
      ],
      [
        "Java",
        "Python",
        "Go"
      ],
      [
        "React",
        "Node.js",
        "Spring Boot"
      ],
      [
        "AWS",
        "Docker"
      ]
    ]
  },
  "stat": "Career centers advise 2 to 4 bullets per internship and one or two projects built in depth, with the stack named on the project line.",
  "knock": [
    [
      "Are you legally authorized to work in the United States?",
      "Yes · No"
    ],
    [
      "Will you now or in the future require visa sponsorship?",
      "Yes · No"
    ],
    [
      "When did you, or will you, graduate?",
      "Before Dec 2025 · Dec 2025 – Jun 2026 · After Jun 2026"
    ],
    [
      "Are you willing to relocate to Seattle, WA?",
      "Yes · No"
    ]
  ],
  "prep": "for a",
  "lede": "Sam has one internship, a teaching job and two projects."
};

export const nurse: RoleStory = {
  "role": "Nurse",
  "name": "Aisha Bello",
  "sym": "✚",
  "head": {
    "b": "Future Nurse",
    "a": "Registered Nurse (New Graduate)"
  },
  "contact": [
    "Lakeside, CA",
    "(555) 018-4471",
    "aisha.bello@mail.com",
    "linkedin.com/in/aishabello"
  ],
  "sum": {
    "b": "Caring and compassionate nursing graduate ready to make a difference!",
    "a": "New graduate RN (BSN, May 2026; licensed in California) with 765 clinical hours, including a 180-hour emergency department preceptorship, and two years as a patient care technician on a med-surg unit. BLS certified. Seeking a new graduate residency in medical-surgical or emergency nursing."
  },
  "lic": {
    "b": "NCLEX: passed!",
    "a": [
      [
        "Registered Nurse, California Board of Registered Nursing",
        "Active, issued Jul 2026"
      ],
      [
        "Basic Life Support (BLS), American Heart Association",
        "Expires Mar 2028"
      ]
    ]
  },
  "exp": [
    {
      "t": {
        "b": "PCT",
        "a": "Patient Care Technician, 4 West Medical-Surgical (28 beds)"
      },
      "org": "Lakeside General Hospital",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2024 – 2026",
        "a": "Jun 2024 – May 2026"
      },
      "k": {
        "b": [
          "Took vitals",
          "Helped patients",
          "Charting"
        ],
        "a": [
          "Took vital signs, blood glucose checks and intake and output for up to 10 patients a shift, documented in Epic",
          "Completed hourly rounding and reported changes in condition to the charge nurse",
          "Trained 5 new technicians on the unit’s fall-prevention and turning schedule",
          "Kept 100% of hourly rounding logs complete across 6 monthly charge-nurse audits"
        ]
      }
    }
  ],
  "rot": {
    "b": "Clinicals: Med-surg, Peds, OB, Psych, ICU, ER",
    "a": [
      [
        "Emergency Department preceptorship",
        "Lakeside General Hospital",
        "180 hrs",
        "Cared for 3–4 patients a shift with an RN preceptor in a 32-bed Level II trauma center; assisted with triage and started peripheral IVs under supervision"
      ],
      [
        "Medical-Surgical",
        "Lakeside General Hospital",
        "135 hrs",
        ""
      ],
      [
        "Critical Care (ICU)",
        "St. Anne Medical Center",
        "90 hrs",
        ""
      ],
      [
        "Pediatrics",
        "Children’s Hospital of Lakeside",
        "90 hrs",
        ""
      ],
      [
        "Obstetrics",
        "St. Anne Medical Center",
        "90 hrs",
        ""
      ],
      [
        "Mental Health",
        "Bayview Behavioral Health",
        "90 hrs",
        ""
      ],
      [
        "Community Health",
        "Lakeside County Public Health",
        "90 hrs",
        ""
      ]
    ]
  },
  "proj": [],
  "edu": [
    {
      "deg": {
        "b": "Nursing",
        "a": "Bachelor of Science in Nursing (BSN)"
      },
      "org": "Lakeside University School of Nursing",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2022 – 2026",
        "a": "May 2026"
      },
      "x": {
        "b": "",
        "a": "GPA 3.7. Sigma Theta Tau International Honor Society"
      }
    }
  ],
  "skills": {
    "img": [
      "Patient care",
      "Epic",
      "IVs",
      "Teamwork"
    ],
    "b": "Patient care, Epic, IVs, Teamwork",
    "a": [
      [
        "Clinical",
        "Medication administration, peripheral IV insertion, wound care, telemetry monitoring, patient education"
      ],
      [
        "Systems",
        "Epic, Pyxis MedStation"
      ],
      [
        "Languages",
        "English, Spanish (conversational)"
      ]
    ]
  },
  "certs": {
    "b": "",
    "a": ""
  },
  "extra": {
    "b": [
      "Volunteer"
    ],
    "a": []
  },
  "search": {
    "who": "A nurse recruiter filling a new graduate residency",
    "g": [
      [
        "registered nurse",
        "RN"
      ],
      [
        "BLS"
      ],
      [
        "new graduate",
        "graduate nurse",
        "new grad"
      ],
      [
        "medical-surgical",
        "med-surg",
        "emergency"
      ]
    ]
  },
  "stat": "Nursing guides from university career centers put the license and BLS near the top and list each rotation with its unit, site and hours.",
  "knock": [
    [
      "Do you hold an active RN license in California, or will you by your start date?",
      "Yes · No"
    ],
    [
      "Do you have a current BLS certification from the American Heart Association?",
      "Yes · No"
    ],
    [
      "Did you graduate from an accredited nursing program in the last 12 months?",
      "Yes · No"
    ],
    [
      "Can you work 12-hour shifts, including nights, weekends and holidays?",
      "Yes · No"
    ]
  ],
  "prep": "for a",
  "lede": "Aisha has 765 clinical hours and two years as a patient care technician."
};

export const marketing: RoleStory = {
  "role": "Marketing",
  "name": "Priya Nair",
  "sym": "★",
  "head": {
    "b": "Creative Storyteller",
    "a": "Marketing Coordinator"
  },
  "contact": [
    "Portland, OR",
    "(555) 016-2208",
    "priya.nair@mail.com",
    "linkedin.com/in/priyanair",
    "priyanair.work"
  ],
  "sum": {
    "b": "Creative, social-media-savvy storyteller with a passion for brands!",
    "a": "Communications graduate (B.A., May 2026) with a marketing internship at a regional coffee brand and two years running a student union’s social accounts. Plans content calendars, writes email, and reports results in GA4. Looking for a marketing coordinator role."
  },
  "exp": [
    {
      "t": {
        "b": "Marketing Intern",
        "a": "Marketing Intern"
      },
      "org": "Fernhill Coffee Co.",
      "loc": "Portland, OR",
      "d": {
        "b": "Summer 2025",
        "a": "Jun 2025 – Aug 2025"
      },
      "k": {
        "b": [
          "Managed social media",
          "Helped with emails",
          "Worked on analytics"
        ],
        "a": [
          "Planned and posted 3 Instagram and TikTok posts a week from a monthly content calendar; followers grew from 4,100 to 5,600 over the summer",
          "Wrote the biweekly email newsletter in Mailchimp for 9,000 subscribers, with a 41% average open rate",
          "Set up GA4 events for online-order clicks, giving the team its first conversion reporting"
        ]
      }
    },
    {
      "t": {
        "b": "Social Media Lead",
        "a": "Social Media Lead"
      },
      "org": "Lakeside Student Union",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2024 – 2026",
        "a": "Sep 2024 – May 2026"
      },
      "k": {
        "b": [
          "Ran Instagram"
        ],
        "a": [
          "Ran the union’s Instagram (2,300 followers) and promoted 20 or more events a semester",
          "Built a Canva template kit now used by 6 student clubs"
        ]
      }
    }
  ],
  "proj": [],
  "edu": [
    {
      "deg": {
        "b": "Communications",
        "a": "B.A. Communications, minor in Business"
      },
      "org": "Lakeside University",
      "loc": "Lakeside, CA",
      "d": {
        "b": "2022 – Present",
        "a": "May 2026"
      },
      "x": {
        "b": "",
        "a": "Coursework: Digital Marketing, Consumer Behavior, Public Relations Writing, Marketing Analytics"
      }
    }
  ],
  "skills": {
    "img": [
      "Social",
      "Canva",
      "Email",
      "Writing"
    ],
    "b": "Social, Canva, Email, Writing",
    "a": [
      [
        "Marketing",
        "Social media marketing, content calendars, email marketing, copywriting, event promotion"
      ],
      [
        "Tools",
        "HubSpot, Mailchimp, Google Analytics 4 (GA4), Meta Business Suite, Later, Canva, Excel"
      ]
    ]
  },
  "certs": {
    "b": "",
    "a": "Google Analytics Certification, 2025 – HubSpot Inbound Marketing Certification, 2025"
  },
  "extra": {
    "b": [
      "Portfolio available"
    ],
    "a": []
  },
  "search": {
    "who": "A recruiter filling a marketing coordinator role",
    "g": [
      [
        "marketing coordinator",
        "marketing assistant",
        "marketing associate"
      ],
      [
        "social media"
      ],
      [
        "HubSpot",
        "Mailchimp"
      ],
      [
        "Google Analytics",
        "GA4"
      ]
    ]
  },
  "stat": "Marketing resume guides advise naming each platform twice: in Skills, and again in the bullet where you used it, with its number (open rate, followers, clicks).",
  "knock": [
    [
      "Are you legally authorized to work in the United States?",
      "Yes · No"
    ],
    [
      "This role is on-site in Portland four days a week. Can you commit to that?",
      "Yes · No"
    ],
    [
      "Please share a link to your portfolio or work samples.",
      "Required"
    ],
    [
      "What are your salary expectations?",
      "Free text"
    ]
  ],
  "prep": "in",
  "lede": "Priya has one internship and two years running a student union’s social accounts."
};

