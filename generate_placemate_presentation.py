import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

# ==============================================================================
# COLOR PALETTE (Modern Executive Tech Theme)
# ==============================================================================
C_BG_DARK       = RGBColor(15, 23, 42)      # #0F172A (Deep Slate Navy)
C_BG_LIGHT      = RGBColor(248, 250, 252)   # #F8FAFC (Slate 50)
C_CARD_BG       = RGBColor(255, 255, 255)   # #FFFFFF
C_CARD_BORDER   = RGBColor(226, 232, 240)   # #E2E8F0
C_PRIMARY_BLUE  = RGBColor(37, 99, 235)     # #2563EB (Tech Blue)
C_ROYAL_BLUE    = RGBColor(29, 78, 216)     # #1D4ED8 (Darker Blue)
C_PILL_BG       = RGBColor(239, 246, 255)   # #EFF6FF
C_PILL_BORDER   = RGBColor(191, 219, 254)   # #BFDBFE
C_PILL_TEXT     = RGBColor(30, 64, 175)     # #1E40AF
C_TEXT_DARK     = RGBColor(15, 23, 42)      # #0F172A
C_TEXT_BODY     = RGBColor(51, 65, 85)      # #334155
C_TEXT_MUTED    = RGBColor(100, 116, 139)   # #64748B
C_TEXT_WHITE    = RGBColor(255, 255, 255)   # #FFFFFF
C_EMERALD       = RGBColor(5, 150, 105)     # #059669 (Success Green)
C_EMERALD_BG    = RGBColor(236, 253, 245)   # #ECFDF5
C_PURPLE        = RGBColor(124, 58, 237)    # #7C3AED
C_PURPLE_BG     = RGBColor(245, 243, 255)   # #F5F3FF
C_AMBER         = RGBColor(217, 119, 6)     # #D97706
C_AMBER_BG      = RGBColor(254, 243, 199)   # #FEF3C7
C_ROSE          = RGBColor(225, 29, 72)     # #E11D48
C_ROSE_BG       = RGBColor(255, 241, 242)   # #FFF1F2

def create_presentation():
    prs = Presentation()
    prs.slide_width = Inches(13.333)
    prs.slide_height = Inches(7.5)
    blank_layout = prs.slide_layouts[6]

    # Helper: Set slide background
    def set_background(slide, color=C_BG_LIGHT):
        bg = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, 0, 0, Inches(13.333), Inches(7.5))
        bg.fill.solid()
        bg.fill.fore_color.rgb = color
        bg.line.fill.background()
        return bg

    # Helper: Header with Category Pill, Title, Subtitle
    def add_header(slide, tag, title, subtitle):
        # Pill Tag
        pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.4), Inches(3.2), Inches(0.32))
        pill.fill.solid()
        pill.fill.fore_color.rgb = C_PILL_BG
        pill.line.color.rgb = C_PILL_BORDER
        pill.line.width = Pt(1)
        tf_pill = pill.text_frame
        tf_pill.word_wrap = True
        tf_pill.margin_top = Inches(0.04)
        p_pill = tf_pill.paragraphs[0]
        p_pill.text = tag.upper()
        p_pill.font.size = Pt(9.5)
        p_pill.font.bold = True
        p_pill.font.color.rgb = C_PILL_TEXT
        p_pill.alignment = PP_ALIGN.CENTER

        # Title Box
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.78), Inches(11.7), Inches(0.85))
        tf = title_box.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        p_title = tf.paragraphs[0]
        p_title.text = title
        p_title.font.size = Pt(21)
        p_title.font.bold = True
        p_title.font.color.rgb = C_TEXT_DARK
        
        p_sub = tf.add_paragraph()
        p_sub.text = subtitle
        p_sub.font.size = Pt(11.5)
        p_sub.font.color.rgb = C_TEXT_MUTED
        p_sub.space_before = Pt(3)

    # Helper: Clean Card with optional top accent stripe
    def add_card(slide, left, top, width, height, bg_color=C_CARD_BG, border_color=C_CARD_BORDER, accent_color=None):
        card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        card.fill.solid()
        card.fill.fore_color.rgb = bg_color
        card.line.color.rgb = border_color
        card.line.width = Pt(1)
        
        if accent_color:
            stripe = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left + Inches(0.08), top + Inches(0.05), width - Inches(0.16), Inches(0.08))
            stripe.fill.solid()
            stripe.fill.fore_color.rgb = accent_color
            stripe.line.fill.background()
            
        return card

    # Helper: Add Speaker Notes
    def set_notes(slide, notes_text):
        notes_slide = slide.notes_slide
        tf = notes_slide.notes_text_frame
        tf.text = notes_text

    # ==============================================================================
    # SLIDE 1: TITLE SLIDE (Executive Dark Gradient Styling)
    # ==============================================================================
    s1 = prs.slides.add_slide(blank_layout)
    set_background(s1, C_BG_DARK)

    # Decorative background glow card
    glow = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.8), Inches(11.733), Inches(5.9))
    glow.fill.solid()
    glow.fill.fore_color.rgb = RGBColor(30, 41, 59)
    glow.line.color.rgb = RGBColor(51, 65, 85)
    glow.line.width = Pt(1.5)

    # Project Title Box (Clean top alignment without top badge)
    t_box = s1.shapes.add_textbox(Inches(1.3), Inches(1.35), Inches(7.6), Inches(2.7))
    tf_t = t_box.text_frame
    tf_t.word_wrap = True
    tf_t.margin_left = tf_t.margin_top = tf_t.margin_right = tf_t.margin_bottom = 0
    
    p1 = tf_t.paragraphs[0]
    p1.text = "PlaceMate"
    p1.font.size = Pt(50)
    p1.font.bold = True
    p1.font.color.rgb = C_TEXT_WHITE
    
    p2 = tf_t.add_paragraph()
    p2.text = "College Placement & Recruitment Management System"
    p2.font.size = Pt(21)
    p2.font.bold = True
    p2.font.color.rgb = RGBColor(147, 197, 253) # Sky 300
    p2.space_before = Pt(8)

    p3 = tf_t.add_paragraph()
    p3.text = "A full-stack automated platform connecting Students, Corporate Recruiters, and the Training & Placement Cell with real-time eligibility evaluation and application tracking."
    p3.font.size = Pt(12)
    p3.font.color.rgb = RGBColor(203, 213, 225) # Slate 300
    p3.space_before = Pt(10)

    # Hero image on right side if available
    hero_path = r"C:\Users\mohammad saif\.gemini\antigravity\scratch\placemate\frontend\src\assets\hero.png"
    if os.path.exists(hero_path):
        s1.shapes.add_picture(hero_path, Inches(9.2), Inches(1.3), Inches(2.8), Inches(2.8))

    # Divider Line
    line = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.3), Inches(4.3), Inches(10.7), Inches(0.02))
    line.fill.solid()
    line.fill.fore_color.rgb = RGBColor(71, 85, 105)
    line.line.fill.background()

    # Metadata Grid (4 Info Columns)
    meta_cols = [
        ("PROJECT TEAM", "1. Mohammad Saif\n2. Md Sohail\n3. Md Anas\n4. Md Shahzad"),
        ("FACULTY GUIDE", "Mr. Deepak Basera\nAssistant Professor, CSE"),
        ("DEPARTMENT", "Computer Science & Engineering (CSE)\nB.Tech Final Year (2025–26)"),
        ("INSTITUTE", "Shivalik College of Engineering\nDehradun, Uttarakhand")
    ]
    for i, (m_title, m_desc) in enumerate(meta_cols):
        m_box = s1.shapes.add_textbox(Inches(1.3 + i * 2.75), Inches(4.45), Inches(2.6), Inches(2.0))
        tf_m = m_box.text_frame
        tf_m.word_wrap = True
        tf_m.margin_left = tf_m.margin_top = tf_m.margin_right = tf_m.margin_bottom = 0
        p_mt = tf_m.paragraphs[0]
        p_mt.text = m_title
        p_mt.font.size = Pt(9.5)
        p_mt.font.bold = True
        p_mt.font.color.rgb = RGBColor(96, 165, 250)
        
        lines = m_desc.split('\n')
        for j, line_text in enumerate(lines):
            p_md = tf_m.add_paragraph()
            p_md.text = line_text
            p_md.font.size = Pt(10)
            p_md.font.color.rgb = RGBColor(241, 245, 249)
            p_md.space_before = Pt(2.5 if j > 0 else 3.5)

    set_notes(s1, 
        "SPEAKER SCRIPT:\n"
        "Respected faculty guide Mr. Deepak Basera sir, department faculty members, project evaluators, and dear classmates, good morning/afternoon. "
        "Today, our team—Mohammad Saif, Md Sohail, Md Anas, and Md Shahzad from Shivalik College of Engineering, Department of Computer Science & Engineering—"
        "is proud to present our final-year capstone project: 'PlaceMate — College Placement & Recruitment Management System'. "
        "Campus recruitment is one of the most critical operations in any higher education institution. "
        "However, most colleges still struggle with manual spreadsheets, scattered student profiles, and missed deadlines. "
        "PlaceMate is a comprehensive, production-ready MERN-stack web platform built to solve these challenges by unifying "
        "Students, Corporate Recruiters, and the Training and Placement Cell into a single, automated, and transparent digital ecosystem."
    )

    # ==============================================================================
    # SLIDE 2: INTRODUCTION
    # ==============================================================================
    s2 = prs.slides.add_slide(blank_layout)
    set_background(s2)
    add_header(s2, "PROJECT OVERVIEW | CONTEXT", "Introduction to PlaceMate", 
               "Modernizing campus placements through automated eligibility, unified workflows, and data integrity.")

    cards_s2 = [
        ("WHAT IS PLACEMATE?", C_PRIMARY_BLUE, [
            ("A Purpose-Built MERN Platform", "Engineered to automate and streamline the entire lifecycle of campus placements."),
            ("Single Source of Truth", "Centralizes verified student credentials, corporate postings, and application decisions."),
            ("Automated Verification", "Replaces manual document cross-checking with systematic academic verification.")
        ]),
        ("THE CORE PROBLEM SOLVED", C_EMERALD, [
            ("Eliminates Human Error", "Automated criteria matching eliminates mistakes in filtering CGPA, branches, and backlogs."),
            ("Transparency & Tracking", "Students track their application status in real time across every recruitment round."),
            ("Accelerated Turnaround", "Reduces drive coordination time from several weeks to just a few hours.")
        ]),
        ("PRIMARY STAKEHOLDERS", C_PURPLE, [
            ("🎓 Students", "Maintain academic profiles, discover eligible jobs, apply in 1-click, and message recruiters."),
            ("🏢 Corporate Recruiters", "Post openings, define custom eligibility filters, review verified applicants, and extend offers."),
            ("🛡️ Placement Cell (TPO)", "Validate student marks, approve corporate partners, oversee jobs, and analyze metrics.")
        ])
    ]

    for i, (title, color, bullets) in enumerate(cards_s2):
        x = Inches(0.8 + i * 3.95)
        add_card(s2, x, Inches(1.8), Inches(3.75), Inches(5.0), accent_color=color)
        
        tb = s2.shapes.add_textbox(x + Inches(0.25), Inches(2.1), Inches(3.25), Inches(4.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        pt = tf.paragraphs[0]
        pt.text = title
        pt.font.size = Pt(14)
        pt.font.bold = True
        pt.font.color.rgb = color
        
        for b_title, b_desc in bullets:
            pb_t = tf.add_paragraph()
            pb_t.text = f"• {b_title}"
            pb_t.font.size = Pt(12)
            pb_t.font.bold = True
            pb_t.font.color.rgb = C_TEXT_DARK
            pb_t.space_before = Pt(10)
            
            pb_d = tf.add_paragraph()
            pb_d.text = f"  {b_desc}"
            pb_d.font.size = Pt(10.5)
            pb_d.font.color.rgb = C_TEXT_BODY
            pb_d.space_before = Pt(2)

    set_notes(s2, 
        "SPEAKER SCRIPT:\n"
        "To begin, what exactly is PlaceMate? "
        "PlaceMate is a comprehensive web portal designed specifically for colleges and universities to manage campus recruitment drives. "
        "Currently, colleges rely heavily on fragmented tools—Google Forms, manual Excel sheets, notice boards, and informal messaging groups. "
        "This leads to severe data inconsistencies, student anxiety, and heavy administrative overhead. "
        "PlaceMate bridges this gap by offering a cohesive three-role platform: "
        "Students get a unified dashboard to showcase verified achievements and apply to matching jobs; "
        "Recruiters can target qualified candidate pools with zero unqualified noise; "
        "And the Placement Cell exercises institutional governance, verifying marks and monitoring drive analytics in real time."
    )

    # ==============================================================================
    # SLIDE 3: PROBLEM STATEMENT
    # ==============================================================================
    s3 = prs.slides.add_slide(blank_layout)
    set_background(s3)
    add_header(s3, "CURRENT CHALLENGES | ROOT CAUSES", "Bottlenecks in Traditional Campus Placements",
               "Manual processes and fragmented data sources create severe inefficiencies for placement stakeholders.")

    problems = [
        ("Manual & Scattered Data Management", C_ROSE, "Data Fragmentation", [
            "Student records, marks, and resumes scattered across disparate spreadsheets and forms.",
            "High rate of data duplication, outdated student contact info, and missing documentation.",
            "Zero automated validation, leading to compromised records and accidental data loss."
        ]),
        ("Complex & Error-Prone Eligibility Checking", C_AMBER, "Filtering Bottlenecks", [
            "TPO officers manually filter thousands of records against varying company criteria.",
            "Frequent calculation errors: ineligible students get shortlisted while eligible students are missed.",
            "Inability to handle multi-constraint cutoffs (CGPA, 10th/12th marks, active backlogs) dynamically."
        ]),
        ("Severe Communication Gaps & Missed Deadlines", C_ROSE, "Communication Failure", [
            "Drive schedules and shortlist updates broadcast via noisy WhatsApp groups or physical notices.",
            "Students frequently miss critical application deadlines and test links due to message floods.",
            "Recruiters have no direct, authenticated channel to communicate with applicant cohorts."
        ]),
        ("Lack of Placement Analytics & Compliance Reporting", C_AMBER, "Lack of Visibility", [
            "Placement coordinators have zero real-time visibility into branch-wise hiring ratios.",
            "Manual generation of annual accreditation reports (NBA/NAAC) takes weeks of tedious data aggregation.",
            "Vulnerability to spreadsheet formula injection and unstandardized export formats."
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(problems):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s3, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        
        tb = s3.shapes.add_textbox(x + Inches(0.25), y + Inches(0.2), Inches(5.25), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        pt = tf.paragraphs[0]
        pt.text = title
        pt.font.size = Pt(13.5)
        pt.font.bold = True
        pt.font.color.rgb = color
        
        for b in bullets:
            pb = tf.add_paragraph()
            pb.text = f"• {b}"
            pb.font.size = Pt(10.5)
            pb.font.color.rgb = C_TEXT_BODY
            pb.space_before = Pt(4)

    set_notes(s3, 
        "SPEAKER SCRIPT:\n"
        "Let us look closely at the problem statement. Why did we build PlaceMate? "
        "During our research and interaction with our college placement cell, we identified four major bottlenecks: "
        "First, manual and scattered data: every placement drive requires another Google Form, leading to duplicate records and resume version mismatches. "
        "Second, eligibility filtering is painful: when a top tech company asks for 7.5 CGPA, no active backlogs, 75% in 10th and 12th, and only CSE/IT branches, "
        "the placement officer spends hours filtering Excel files. Human errors are inevitable. "
        "Third, communication gaps: broadcast channels fail when students miss updates buried under hundreds of chat messages. "
        "And finally, placement analytics: accreditation bodies like NAAC and NBA require audited placement reports, which currently take weeks to prepare manually."
    )

    # ==============================================================================
    # SLIDE 4: PROPOSED SOLUTION
    # ==============================================================================
    s4 = prs.slides.add_slide(blank_layout)
    set_background(s4)
    add_header(s4, "THE PLACEMATE ECOSYSTEM | SOLUTION DESIGN", "Proposed Solution: An Integrated Platform",
               "Delivering automation, transparency, and data integrity across every stage of the placement lifecycle.")

    sol_cards = [
        ("Centralized Role-Based Architecture", C_PRIMARY_BLUE, "1. PLATFORM ARCHITECTURE", [
            ("Three Tailored Portals", "Custom environments for Students, Recruiters, and Administrators with strict RBAC."),
            ("Secure Session Handling", "HttpOnly cookie-based JWT sessions prevent token theft and privilege escalation."),
            ("Complete Responsiveness", "Optimized across mobile phones, tablets, and desktop workstations.")
        ]),
        ("Automated Dynamic Eligibility Engine", C_EMERALD, "2. MATCHING ENGINE", [
            ("Algorithmic Criteria Evaluation", "Instant mathematical evaluation (<10ms) of CGPA, backlogs, branch, and pass-out year."),
            ("Visual Qualification Badges", "Students see immediate 'Eligible' vs 'Not Eligible' badges with clear criterion breakdowns."),
            ("Zero Disqualified Submissions", "Blocks ineligible submissions upfront, saving recruiter screening time.")
        ]),
        ("End-to-End Recruitment Pipeline", C_PURPLE, "3. PIPELINE AUTOMATION", [
            ("Standardized Stage Machine", "Tracks candidates through Applied ➔ Under Review ➔ Shortlisted ➔ Selected / Rejected."),
            ("Immutable Audit Logs", "Mandatory rejection reasons and full historical audit logs for compliance."),
            ("Integrated Messaging & Alerts", "In-app notifications and direct applicant-recruiter chat threads.")
        ])
    ]

    for i, (title, color, tag, items) in enumerate(sol_cards):
        x = Inches(0.8 + i * 3.95)
        add_card(s4, x, Inches(1.8), Inches(3.75), Inches(5.0), accent_color=color)
        
        tb = s4.shapes.add_textbox(x + Inches(0.25), Inches(2.1), Inches(3.25), Inches(4.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        # Tag
        ptag = tf.paragraphs[0]
        ptag.text = tag
        ptag.font.size = Pt(9.5)
        ptag.font.bold = True
        ptag.font.color.rgb = color
        
        # Title
        pt = tf.add_paragraph()
        pt.text = title
        pt.font.size = Pt(14)
        pt.font.bold = True
        pt.font.color.rgb = C_TEXT_DARK
        pt.space_before = Pt(3)
        
        for item_t, item_d in items:
            pi_t = tf.add_paragraph()
            pi_t.text = f"✔ {item_t}"
            pi_t.font.size = Pt(11.5)
            pi_t.font.bold = True
            pi_t.font.color.rgb = color
            pi_t.space_before = Pt(10)
            
            pi_d = tf.add_paragraph()
            pi_d.text = f"   {item_d}"
            pi_d.font.size = Pt(10.5)
            pi_d.font.color.rgb = C_TEXT_BODY
            pi_d.space_before = Pt(2)

    set_notes(s4, 
        "SPEAKER SCRIPT:\n"
        "Here is our proposed solution: PlaceMate. "
        "Instead of patching disparate tools, PlaceMate re-engineers the placement process around three pillars: "
        "First, a Centralized Role-Based Portal: Students, Recruiters, and the Placement Cell have dedicated dashboards with granular permissions. "
        "Second, an Automated Eligibility and Matching Engine: The platform evaluates candidate metrics against job requirements in milliseconds. "
        "Students see exactly why they are eligible or ineligible, and disqualified applications are blocked before reaching the recruiter. "
        "Third, an End-to-End Recruitment Pipeline: Applications move through formal lifecycle stages with full transparency, "
        "accompanied by in-app notification alerts and secure application-linked direct messaging."
    )

    # ==============================================================================
    # SLIDE 5: PROJECT OBJECTIVES
    # ==============================================================================
    s5 = prs.slides.add_slide(blank_layout)
    set_background(s5)
    add_header(s5, "GOALS & DELIVERABLES | CAPSTONE MILESTONES", "Project Objectives & Scope",
               "Tangible, functional objectives designed, implemented, and verified in the PlaceMate system.")

    objectives = [
        ("1. Automate Student-Job Eligibility Matching", C_PRIMARY_BLUE, [
            "Build a high-performance eligibility service evaluating CGPA, backlogs, branch, and pass-out year.",
            "Provide transparent pass/fail breakdowns on each criterion to guide student applications.",
            "Guarantee zero calculation errors and enforce cutoff rules at the database level."
        ]),
        ("2. Establish Two-Tier Verification & Trust", C_EMERALD, [
            "Implement mandatory student academic verification by college placement administrators.",
            "Require corporate accreditation review before companies can post jobs or view students.",
            "Safeguard student data privacy and eliminate unvetted recruitment agencies."
        ]),
        ("3. Standardize Recruiter Decision Workflows", C_PURPLE, [
            "Empower recruiters to manage applicant cohorts, filter candidates, and update hiring stages.",
            "Enforce valid lifecycle transitions (Applied ➔ Under Review ➔ Shortlisted ➔ Selected).",
            "Require recorded feedback reasons for candidate rejections to preserve auditability."
        ]),
        ("4. Provide Live Analytics & Compliance Export", C_AMBER, [
            "Deliver interactive placement KPI metrics: placed percentage, branch ratios, and active drives.",
            "Implement one-click CSV report generation compliant with RFC 4180 standards.",
            "Sanitize all cell values against spreadsheet formula injection attacks (=, +, -, @)."
        ])
    ]

    for i, (title, color, bullets) in enumerate(objectives):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s5, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        
        tb = s5.shapes.add_textbox(x + Inches(0.25), y + Inches(0.2), Inches(5.25), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        pt = tf.paragraphs[0]
        pt.text = title
        pt.font.size = Pt(13.5)
        pt.font.bold = True
        pt.font.color.rgb = color
        
        for b in bullets:
            pb = tf.add_paragraph()
            pb.text = f"• {b}"
            pb.font.size = Pt(10.5)
            pb.font.color.rgb = C_TEXT_BODY
            pb.space_before = Pt(4)

    set_notes(s5, 
        "SPEAKER SCRIPT:\n"
        "Our project objectives were defined with clear, measurable deliverables: "
        "Objective 1: Automate eligibility calculation. When a company arrives, student credentials must be verified algorithmically in milliseconds. "
        "Objective 2: Build institutional data integrity through two-tier verification: the TPO verifies student grades, and also accredits corporate recruiters. "
        "Objective 3: Provide corporate recruiters with professional applicant tracking tools, candidate filtering, and a structured decision pipeline. "
        "Objective 4: Equip the college administration with live placement analytics and secure CSV report exports for accreditation purposes."
    )

    # ==============================================================================
    # SLIDE 6: EXISTING VS PROPOSED SYSTEM
    # ==============================================================================
    s6 = prs.slides.add_slide(blank_layout)
    set_background(s6)
    add_header(s6, "COMPARATIVE EVALUATION | PERFORMANCE GAINS", "Existing System vs PlaceMate",
               "A direct comparison highlighting the operational transformation from legacy to automated processes.")

    # Table comparison
    table_shape = s6.shapes.add_table(6, 4, Inches(0.8), Inches(1.8), Inches(11.733), Inches(4.8))
    table = table_shape.table
    table.columns[0].width = Inches(2.3)
    table.columns[1].width = Inches(3.6)
    table.columns[2].width = Inches(3.8)
    table.columns[3].width = Inches(2.033)

    headers = ["Evaluation Metric", "Traditional Placement Process", "PlaceMate Automated Platform", "Impact / Benefit"]
    for j, h in enumerate(headers):
        cell = table.cell(0, j)
        cell.fill.solid()
        cell.fill.fore_color.rgb = C_PRIMARY_BLUE
        tf = cell.text_frame
        p = tf.paragraphs[0]
        p.text = h
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = C_TEXT_WHITE
        p.alignment = PP_ALIGN.CENTER

    data = [
        ("Data Storage & Integrity", "Dispersed Google Sheets & offline files; high risk of duplication", "Centralized MongoDB Atlas database with compound unique indexes", "100% Data Integrity; zero record loss"),
        ("Eligibility Verification", "Manual cross-referencing by staff taking hours per company drive", "Instant automated algorithmic engine evaluates criteria in <10ms", "Zero Human Calculation Error"),
        ("Application Submissions", "Email attachments / Google Forms with no duplicate prevention", "1-Click verified submission with resume snapshot & state machine", "Zero Duplicate Submissions Guaranteed"),
        ("Communication & Updates", "Chaotic WhatsApp groups & physical notice boards; missed deadlines", "Real-time in-app notification center & direct applicant chat", "Instant, Audited Delivery"),
        ("Placement Analytics", "Days of manual aggregation to compile basic branch hiring stats", "Live interactive KPI dashboard & 1-click sanitized CSV export", "Real-Time Institutional Visibility")
    ]

    for i, row in enumerate(data):
        row_idx = i + 1
        bg = C_CARD_BG if i % 2 == 0 else C_BG_LIGHT
        for j, val in enumerate(row):
            cell = table.cell(row_idx, j)
            cell.fill.solid()
            cell.fill.fore_color.rgb = bg
            tf = cell.text_frame
            tf.word_wrap = True
            p = tf.paragraphs[0]
            p.text = val
            p.font.size = Pt(10)
            if j == 0:
                p.font.bold = True
                p.font.color.rgb = C_TEXT_DARK
            elif j == 3:
                p.font.bold = True
                p.font.color.rgb = C_EMERALD
            else:
                p.font.color.rgb = C_TEXT_BODY

    set_notes(s6, 
        "SPEAKER SCRIPT:\n"
        "Slide 6 provides a side-by-side comparative analysis between traditional manual placement management and PlaceMate. "
        "Across every key metric—data integrity, eligibility evaluation, application management, communication, and analytics—"
        "PlaceMate delivers dramatic improvements. "
        "Where manual filtering takes hours and introduces human error, PlaceMate calculates qualification in milliseconds. "
        "Where traditional systems suffer from duplicate submissions and chaotic group messages, "
        "PlaceMate enforces database-level uniqueness constraints and provides targeted in-app notifications and chat."
    )

    # ==============================================================================
    # SLIDE 7: MAIN MODULES
    # ==============================================================================
    s7 = prs.slides.add_slide(blank_layout)
    set_background(s7)
    add_header(s7, "SYSTEM ARCHITECTURE | CORE MODULES", "Core Platform Modules",
               "A three-tier modular architecture tailored for Students, Recruiters, and Placement Administrators.")

    modules = [
        ("STUDENT MODULE", C_PRIMARY_BLUE, "🎓", "Candidate Experience", [
            "Placement Profile Management (Academics, Skills, Projects, Resume)",
            "Dynamic Profile Completion Tracker (0–100%)",
            "Smart Job Discovery with Real-Time Eligibility Tags",
            "1-Click Application Submission & Status Tracking",
            "In-App Notification Inbox & Recruiter Chat"
        ]),
        ("RECRUITER MODULE", C_EMERALD, "🏢", "Hiring Operations", [
            "Corporate Profile Onboarding & Verification Request",
            "Custom Job Posting Builder with Criteria Rules",
            "Applicant Review Pool with CGPA & Skill Filtering",
            "Structured Decision Pipeline (Shortlist / Select / Reject)",
            "Direct Messaging Channel with Shortlisted Candidates"
        ]),
        ("ADMIN (TPO) MODULE", C_PURPLE, "🛡️", "Governance & Analytics", [
            "Student Academic Record Verification & Audit History",
            "Corporate Partner Accreditation & Legitimacy Review",
            "Job Posting Moderation & Publish Approval Queue",
            "Live Placement Analytics & Department Metrics",
            "Sanitized RFC 4180 CSV Placement Report Generation"
        ])
    ]

    for i, (m_title, color, icon, role_desc, bullets) in enumerate(modules):
        x = Inches(0.8 + i * 3.95)
        add_card(s7, x, Inches(1.8), Inches(3.75), Inches(5.0), accent_color=color)
        
        tb = s7.shapes.add_textbox(x + Inches(0.25), Inches(2.1), Inches(3.25), Inches(4.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        p_icon = tf.paragraphs[0]
        p_icon.text = f"{icon}  {m_title}"
        p_icon.font.size = Pt(13.5)
        p_icon.font.bold = True
        p_icon.font.color.rgb = color
        
        p_role = tf.add_paragraph()
        p_role.text = role_desc
        p_role.font.size = Pt(10)
        p_role.font.bold = True
        p_role.font.color.rgb = C_TEXT_MUTED
        p_role.space_before = Pt(2)
        
        for b in bullets:
            pb = tf.add_paragraph()
            pb.text = f"✔ {b}"
            pb.font.size = Pt(10.5)
            pb.font.color.rgb = C_TEXT_BODY
            pb.space_before = Pt(8)

    set_notes(s7, 
        "SPEAKER SCRIPT:\n"
        "PlaceMate is structured into three foundational modules: "
        "The Student Module empowers candidates to maintain verified digital resumes, view eligible campus drives, and track applications. "
        "The Recruiter Module allows companies to register, define rigorous academic eligibility criteria, evaluate qualified applicants, and shortlist candidates. "
        "The Admin Module gives the Placement Officer absolute quality control: validating student marks, accrediting corporate partners, approving job postings, "
        "and visualizing campus hiring trends through real-time analytics."
    )

    # ==============================================================================
    # SLIDE 8: STUDENT FEATURES
    # ==============================================================================
    s8 = prs.slides.add_slide(blank_layout)
    set_background(s8)
    add_header(s8, "FUNCTIONAL MODULE | STUDENT EXPERIENCE", "Student Module: Features & Workflow",
               "Empowering students with profile building, transparent eligibility matching, and application tracking.")

    s_features = [
        ("Placement Profile & Academic Record", C_PRIMARY_BLUE, [
            ("Comprehensive Metrics", "Stores degree, branch, graduation year, CGPA, 10th & 12th percentages, and backlogs."),
            ("Portfolio Showcase", "Highlights technical skills, personal projects, internships, certifications, and GitHub/LinkedIn links."),
            ("Profile Completion Engine", "Dynamic percentage score (0–100%) indicating completed and missing profile sections.")
        ]),
        ("Smart Job Matching & Discovery", C_EMERALD, [
            ("Live Campus Job Board", "Multi-criteria search across job titles, skills, work mode (onsite/remote), and job type."),
            ("Real-Time Eligibility Tags", "Visual badges prominently display 'Eligible' (Green) or 'Not Eligible' (Red) per job."),
            ("Criteria Breakdown", "Detailed evaluation card explains exact reasons for qualification or disqualification.")
        ]),
        ("1-Click Application & Tracking", C_PURPLE, [
            ("Streamlined Submission", "Apply with tailored cover letter and automated resume snapshot from profile."),
            ("Status Lifecycle Tracker", "Live progression tracker: Applied ➔ Under Review ➔ Shortlisted ➔ Selected / Rejected."),
            ("Safe Withdrawal", "Allows candidates to withdraw applications before recruiter review commences.")
        ]),
        ("In-App Alerts & Recruiter Chat", C_AMBER, [
            ("Notification Center", "Instant alerts when application status changes (e.g. shortlisted for technical interview)."),
            ("Direct Messaging", "Threaded communication channel with hiring managers for interview coordination."),
            ("Unread Counters", "Real-time badge counters in the top navigation ensure zero missed updates.")
        ])
    ]

    for i, (title, color, items) in enumerate(s_features):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s8, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        
        tb = s8.shapes.add_textbox(x + Inches(0.25), y + Inches(0.18), Inches(5.25), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        pt = tf.paragraphs[0]
        pt.text = title
        pt.font.size = Pt(13)
        pt.font.bold = True
        pt.font.color.rgb = color
        
        for item_t, item_d in items:
            pi = tf.add_paragraph()
            pi.text = f"• {item_t}: {item_d}"
            pi.font.size = Pt(10)
            pi.font.color.rgb = C_TEXT_BODY
            pi.space_before = Pt(4)

    set_notes(s8, 
        "SPEAKER SCRIPT:\n"
        "Let us examine the Student Module in detail. "
        "First, students create an academic profile containing their CGPA, 10th and 12th marks, active and total backlogs, technical skills, projects, and resume. "
        "A profile completion service calculates their readiness score from 0 to 100%. "
        "Second, on the jobs board, students don't have to guess if they qualify. The matching engine evaluates their profile against company criteria in real time. "
        "If a student has a 7.2 CGPA but the job requires 7.5, the system displays a clear 'Not Eligible' tag with an explicit breakdown. "
        "Third, eligible students apply in a single click, snapshotting their resume, and track their application progress through every stage. "
        "Fourth, notification and messaging channels keep them updated instantly when they are shortlisted."
    )

    # ==============================================================================
    # SLIDE 9: RECRUITER FEATURES
    # ==============================================================================
    s9 = prs.slides.add_slide(blank_layout)
    set_background(s9)
    add_header(s9, "FUNCTIONAL MODULE | RECRUITER EXPERIENCE", "Recruiter Module: Hiring & Candidate Management",
               "Enabling verified corporate partners to post jobs, filter qualified candidates, and manage hiring pipelines.")

    r_features = [
        ("Company Onboarding & Verification", C_PRIMARY_BLUE, [
            ("Corporate Profile Setup", "Recruiters register with official company website, industry classification, size, and location."),
            ("Pending Verification Gate", "Job posting is strictly blocked until the placement cell verifies corporate credentials."),
            ("Trust & Accountability", "Ensures only authentic corporate partners can interact with students.")
        ]),
        ("Custom Job Posting & Criteria Builder", C_EMERALD, [
            ("Detailed Job Specifications", "Configure role descriptions, responsibilities, compensation/stipend, and openings."),
            ("Multi-Parameter Criteria", "Set min CGPA, eligible branches, backlog limits, and eligible graduation batches."),
            ("Re-Approval Safeguard", "Modifying core details of published jobs automatically returns them to admin review.")
        ]),
        ("Applicant Review & Filtering", C_PURPLE, [
            ("Pre-Screened Talent Pool", "Recruiters only receive applications from candidates meeting all academic cutoffs."),
            ("Candidate Deep-Dive", "Access verified student CGPA, percentage marks, projects, skills, and resume snapshots."),
            ("Keyword Search & Status Filter", "Quickly filter applicants by hiring stage or search by student name and email.")
        ]),
        ("Decision Pipeline & Student Outreach", C_AMBER, [
            ("Structured State Transitions", "Advance candidates: Applied ➔ Under Review ➔ Shortlisted ➔ Selected."),
            ("Mandatory Audit Reasons", "Rejections require non-empty feedback reasons recorded in the audit trail."),
            ("Application-Linked Chat", "Message candidates directly within the application context for interview links.")
        ])
    ]

    for i, (title, color, items) in enumerate(r_features):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s9, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        
        tb = s9.shapes.add_textbox(x + Inches(0.25), y + Inches(0.18), Inches(5.25), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        pt = tf.paragraphs[0]
        pt.text = title
        pt.font.size = Pt(13)
        pt.font.bold = True
        pt.font.color.rgb = color
        
        for item_t, item_d in items:
            pi = tf.add_paragraph()
            pi.text = f"• {item_t}: {item_d}"
            pi.font.size = Pt(10)
            pi.font.color.rgb = C_TEXT_BODY
            pi.space_before = Pt(4)

    set_notes(s9, 
        "SPEAKER SCRIPT:\n"
        "Turning to the Recruiter Module: "
        "Recruiters register their company profile, but they cannot post jobs immediately. The TPO must first verify the company, eliminating fraud. "
        "Once approved, recruiters create postings with granular eligibility rules—specifying min CGPA, target branches, and maximum backlogs. "
        "Because our eligibility engine filters out unqualified applicants automatically, recruiters receive a 100% qualified talent pool. "
        "They can view candidate resumes, filter applicants by round, transition candidates from 'Under Review' to 'Shortlisted' and 'Selected', "
        "and chat directly with applicants regarding interview logistics."
    )

    # ==============================================================================
    # SLIDE 10: ADMIN FEATURES
    # ==============================================================================
    s10 = prs.slides.add_slide(blank_layout)
    set_background(s10)
    add_header(s10, "FUNCTIONAL MODULE | TPO GOVERNANCE", "Admin Module: Governance & Analytics",
               "Empowering the Training & Placement Cell with verification controls, moderation, and placement intelligence.")

    a_features = [
        ("Student Academic Verification Queue", C_PRIMARY_BLUE, [
            ("Grade Sheet Authentication", "Admins inspect student-submitted CGPA, marks, and backlogs against university records."),
            ("Verification Audit Records", "Approve or reject academic profiles with audit timestamps and registrar notes."),
            ("Tamper Resistance", "Students cannot self-verify; verification history is preserved across profile updates.")
        ]),
        ("Corporate Partner & Job Moderation", C_EMERALD, [
            ("Company Vetting", "Review corporate legitimacy, website, and industry reputation before granting posting access."),
            ("Job Posting Quality Control", "Audit compensation packages, job roles, and deadlines before publishing to students."),
            ("Safeguards", "Jobs belonging to unverified companies cannot be published under any circumstances.")
        ]),
        ("Real-Time Placement Analytics", C_PURPLE, [
            ("Live KPI Dashboard", "Instant counts of total students, placed candidates, active companies, and live drives."),
            ("Branch Placement Rates", "Interactive department-wise breakdown comparing placed vs unplaced ratios."),
            ("No Double-Counting", "Aggregation pipeline calculates unique placed students even if candidates receive multiple offers.")
        ]),
        ("Secure RFC 4180 CSV Reporting", C_AMBER, [
            ("One-Click Report Export", "Export official student placement rosters, company lists, and application summaries."),
            ("Formula Injection Defense", "Sanitizes spreadsheet injection risks by escaping leading '=', '+', '-', '@' characters."),
            ("Audit & Accreditation Ready", "Formats output cleanly for immediate NBA / NAAC compliance submission.")
        ])
    ]

    for i, (title, color, items) in enumerate(a_features):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s10, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        
        tb = s10.shapes.add_textbox(x + Inches(0.25), y + Inches(0.18), Inches(5.25), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        pt = tf.paragraphs[0]
        pt.text = title
        pt.font.size = Pt(13)
        pt.font.bold = True
        pt.font.color.rgb = color
        
        for item_t, item_d in items:
            pi = tf.add_paragraph()
            pi.text = f"• {item_t}: {item_d}"
            pi.font.size = Pt(10)
            pi.font.color.rgb = C_TEXT_BODY
            pi.space_before = Pt(4)

    set_notes(s10, 
        "SPEAKER SCRIPT:\n"
        "The Administrator Module is the backbone of institutional governance. "
        "Placement officers have four core responsibilities: "
        "First, verifying student academic records. This prevents students from inflating their CGPA or hiding backlogs. "
        "Second, moderating corporate partners and job postings. TPOs can reject sub-standard job descriptions or unverified companies. "
        "Third, placement analytics: the dashboard provides real-time metrics on total placed students, branch-wise hiring percentages, "
        "and correctly counts unique students to avoid double-counting candidates who receive multiple offers. "
        "Fourth, official reporting: admins can export audit-ready CSV reports sanitized against spreadsheet formula injection attacks."
    )

    # ==============================================================================
    # SLIDE 11: TECHNOLOGY STACK
    # ==============================================================================
    s11 = prs.slides.add_slide(blank_layout)
    set_background(s11)
    add_header(s11, "IMPLEMENTATION DETAILS | SOFTWARE STACK", "Technology Stack",
               "A modern, robust, full-stack JavaScript architecture utilizing proven production-grade frameworks.")

    tech_layers = [
        ("Frontend Tier", C_PRIMARY_BLUE, "USER INTERFACE", [
            ("React 19.3", "Modern functional component architecture with hooks"),
            ("Vite 8.3", "Ultra-fast ESM build tool (builds in 428ms)"),
            ("Tailwind CSS 4.3", "Utility-first responsive styles across 10 viewports"),
            ("React Router 7.18", "Client-side routing with protected role guards"),
            ("Axios 1.20", "Promise-based HTTP client with HttpOnly cookie support")
        ]),
        ("Backend Tier", C_EMERALD, "SERVER RUNTIME", [
            ("Node.js v20+", "High-throughput asynchronous runtime"),
            ("Express.js 4.21", "RESTful routing, middleware pipeline & MVC pattern"),
            ("Service Layer", "Isolated business logic for matching & notifications"),
            ("Centralized Error Handler", "Safe 500 handling suppressing stack traces in prod"),
            ("Cookie Parser", "HttpOnly session cookie validation")
        ]),
        ("Database Tier", C_PURPLE, "PERSISTENCE & ODM", [
            ("MongoDB 7.0+", "Distributed NoSQL document database"),
            ("Mongoose 8.10", "Strict schema validation and model constraints"),
            ("Compound Unique Indexes", "{ student: 1, job: 1 } blocks duplicate submissions"),
            ("Full-Text Search Indexes", "Text indexes across job titles, skills & descriptions"),
            ("Atlas Cloud Compatible", "Ready for managed MongoDB Atlas clustering")
        ]),
        ("Security & DevOps", C_AMBER, "PROTECTION & INTEGRITY", [
            ("JWT (JSON Web Tokens)", "HMAC SHA-256 tokens with 7-day expiration"),
            ("bcryptjs (10 rounds)", "Salted adaptive password hashing"),
            ("express-rate-limit", "Brute-force mitigation on auth endpoints"),
            ("Security Headers", "nosniff, DENY, XSS-Protection, HSTS headers"),
            ("CSV Formula Sanitizer", "Prefixes =, +, -, @ to prevent spreadsheet exploit")
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(tech_layers):
        x = Inches(0.8 + i * 2.95)
        add_card(s11, x, Inches(1.8), Inches(2.8), Inches(5.0), accent_color=color)
        
        tb = s11.shapes.add_textbox(x + Inches(0.2), Inches(2.1), Inches(2.4), Inches(4.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        ptag = tf.paragraphs[0]
        ptag.text = tag
        ptag.font.size = Pt(8.5)
        ptag.font.bold = True
        ptag.font.color.rgb = color
        
        pt = tf.add_paragraph()
        pt.text = title
        pt.font.size = Pt(13)
        pt.font.bold = True
        pt.font.color.rgb = C_TEXT_DARK
        pt.space_before = Pt(2)
        
        for t_name, t_desc in bullets:
            pi_t = tf.add_paragraph()
            pi_t.text = f"✔ {t_name}"
            pi_t.font.size = Pt(10)
            pi_t.font.bold = True
            pi_t.font.color.rgb = color
            pi_t.space_before = Pt(8)
            
            pi_d = tf.add_paragraph()
            pi_d.text = f"   {t_desc}"
            pi_d.font.size = Pt(9)
            pi_d.font.color.rgb = C_TEXT_BODY
            pi_d.space_before = Pt(1)

    set_notes(s11, 
        "SPEAKER SCRIPT:\n"
        "Here is our verified technology stack. PlaceMate is built on the industry-standard MERN stack. "
        "On the frontend, we use React 19 with Vite 8.3 and Tailwind CSS 4. The production build takes just 428 milliseconds! "
        "On the backend, Node.js and Express.js handle RESTful APIs, organized cleanly into controllers, routes, and dedicated services. "
        "For database management, we use MongoDB with Mongoose ODM. We have implemented 18 specialized indexes, including compound unique constraints. "
        "For security, passwords are encrypted using bcryptjs with 10 salt rounds, sessions are stored in HttpOnly SameSite cookies, "
        "and auth routes are protected by rate limiters to prevent brute-force attacks."
    )

    # ==============================================================================
    # SLIDE 12: SYSTEM ARCHITECTURE
    # ==============================================================================
    s12 = prs.slides.add_slide(blank_layout)
    set_background(s12)
    add_header(s12, "SYSTEM DESIGN | PIPELINE ARCHITECTURE", "End-to-End System Architecture",
               "A 5-tier decoupled client-server architecture with strict security boundaries and data validation.")

    arch_layers = [
        ("Tier 1: Client Layer", C_PRIMARY_BLUE, "Browsers & Devices", "Students, Recruiters, and Placement Officers accessing portal across Desktop, Tablet, and Mobile devices (Responsive 320px – 1920px)"),
        ("Tier 2: Presentation Layer", C_PRIMARY_BLUE, "React 19 SPA + Vite", "React Router 7 role guards, AuthContext session state, Tailwind CSS UI components, and Axios API client with cookie credentials"),
        ("Tier 3: Security & Gateway Layer", C_PURPLE, "Express Middleware", "CORS Origin Whitelist, express-rate-limit brute force defense, Native Security Headers (nosniff, DENY), and JWT Cookie Authenticator"),
        ("Tier 4: Business Logic & Controllers", C_EMERALD, "Express MVC + Services", "13 REST Controllers (Auth, Student, Recruiter, Admin, Jobs, Applications) + Eligibility Matching Service & Notification Service"),
        ("Tier 5: Data Persistence Layer", C_AMBER, "MongoDB Atlas + Mongoose", "9 Mongoose Schemas, Compound Unique Indexes ({student, job}), Text Search Indexes, and Historical Audit Verification Schemas")
    ]

    for i, (layer_title, color, sub, desc) in enumerate(arch_layers):
        y = Inches(1.8 + i * 1.0)
        
        # Layer Card Box
        card = add_card(s12, Inches(0.8), y, Inches(11.733), Inches(0.85), accent_color=color)
        
        tb = s12.shapes.add_textbox(Inches(1.1), y + Inches(0.12), Inches(11.2), Inches(0.65))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        p = tf.paragraphs[0]
        p.text = f"{layer_title}  |  {sub}"
        p.font.size = Pt(12)
        p.font.bold = True
        p.font.color.rgb = color
        
        pd = tf.add_paragraph()
        pd.text = desc
        pd.font.size = Pt(10)
        pd.font.color.rgb = C_TEXT_BODY
        pd.space_before = Pt(2)
        
        # Flow arrow between layers
        if i < len(arch_layers) - 1:
            arrow = s12.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(6.45), y + Inches(0.85), Inches(0.4), Inches(0.14))
            arrow.fill.solid()
            arrow.fill.fore_color.rgb = RGBColor(148, 163, 184)
            arrow.line.fill.background()

    set_notes(s12, 
        "SPEAKER SCRIPT:\n"
        "Slide 12 illustrates the complete 5-tier system architecture of PlaceMate. "
        "At the top, Tier 1 represents the client devices—fully responsive across desktops, tablets, and smartphones. "
        "Tier 2 is our React Single Page Application, handling state management, role-based routing, and dynamic UI rendering. "
        "Tier 3 is the API Gateway and Security Layer: before any request reaches our business logic, "
        "it passes through CORS filtering, rate limiting, security headers, and JWT cookie authentication. "
        "Tier 4 contains our 13 REST controllers and dedicated business services, such as the eligibility evaluator. "
        "Finally, Tier 5 is the Persistence Layer with MongoDB and Mongoose, enforcing schema constraints, compound unique indexes, and audit logs."
    )

    # ==============================================================================
    # SLIDE 13: WHAT MAKES PLACEMATE UNIQUE?
    # ==============================================================================
    s13 = prs.slides.add_slide(blank_layout)
    set_background(s13)
    add_header(s13, "INNOVATION & DIFFERENTIATORS | CORE VALUE", "What Makes PlaceMate Unique?",
               "Six implemented, production-grade innovations that differentiate PlaceMate from generic placement portals.")

    differentiators = [
        ("Automated Dynamic Eligibility Engine", C_PRIMARY_BLUE, "Instant Criteria Checking", 
         "Calculates complex academic eligibility in <10ms. Evaluates CGPA, 10th/12th percentages, branch, and backlogs with detailed pass/fail feedback."),
        ("Two-Tier Institutional Trust Model", C_EMERALD, "Dual Verification Gates",
         "Admins authenticate student marks against university records and verify corporate partners before jobs can be published, eliminating fraud."),
        ("Zero-Duplicate Database Guarantee", C_PURPLE, "Compound Index Protection",
         "Enforces unique compound index { student: 1, job: 1 } at the database engine level, preventing accidental double applications even under concurrent loads."),
        ("Audited Lifecycle State Machine", C_AMBER, "Transparent Progress Tracking",
         "Strict status progression (Applied ➔ Under Review ➔ Shortlisted ➔ Selected) with mandatory rejection reasons and timestamped audit logs."),
        ("Application-Linked Direct Messaging", C_PRIMARY_BLUE, "Context-Aware Communication",
         "Two-way threaded chat tied directly to specific job applications allows candidates and hiring managers to coordinate interview rounds seamlessly."),
        ("Sanitized Compliance & Analytics", C_EMERALD, "Accreditation-Ready Reporting",
         "Live placement statistics without double-counting multi-offer candidates, plus RFC 4180 CSV exports sanitized against spreadsheet formula injection.")
    ]

    for i, (title, color, tag, desc) in enumerate(differentiators):
        row = i // 3
        col = i % 3
        x = Inches(0.8 + col * 3.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s13, x, y, Inches(3.75), Inches(2.35), accent_color=color)
        
        tb = s13.shapes.add_textbox(x + Inches(0.2), y + Inches(0.18), Inches(3.35), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        ptag = tf.paragraphs[0]
        ptag.text = tag.upper()
        ptag.font.size = Pt(8.5)
        ptag.font.bold = True
        ptag.font.color.rgb = color
        
        pt = tf.add_paragraph()
        pt.text = title
        pt.font.size = Pt(12)
        pt.font.bold = True
        pt.font.color.rgb = C_TEXT_DARK
        pt.space_before = Pt(2)
        
        pd = tf.add_paragraph()
        pd.text = desc
        pd.font.size = Pt(10)
        pd.font.color.rgb = C_TEXT_BODY
        pd.space_before = Pt(6)

    set_notes(s13, 
        "SPEAKER SCRIPT:\n"
        "What truly sets PlaceMate apart from basic mock projects or generic job portals? "
        "Here are six key differentiators that are completely built and verified: "
        "1. Our Automated Eligibility Engine gives instant pass/fail breakdowns, preventing disqualified applications before they start. "
        "2. The Two-Tier Trust Model ensures students cannot falsify marks and recruiters cannot post unvetted jobs. "
        "3. Database-level compound unique indexes guarantee zero duplicate applications under all conditions. "
        "4. The Audited State Machine records the full history of every application status change with mandatory feedback reasons. "
        "5. In-app messaging is context-aware and tied directly to specific applications. "
        "6. Our analytics dashboard eliminates double-counting of multi-offer students and exports secure, formula-injection-safe reports."
    )

    # ==============================================================================
    # SLIDE 14: FUTURE SCOPE
    # ==============================================================================
    s14 = prs.slides.add_slide(blank_layout)
    set_background(s14)
    add_header(s14, "FUTURE ROADMAP | SUBSEQUENT ENHANCEMENTS", "Future Scope & Technical Roadmap",
               "Planned future enhancements to expand PlaceMate beyond campus bounds (Clearly labeled as future scope).")

    roadmap = [
        ("AI-Powered Resume Parsing & ATS Scoring", C_PRIMARY_BLUE, "PLANNED ENHANCEMENT", [
            "Integrate Natural Language Processing (NLP) to parse PDF resumes automatically.",
            "Calculate semantic ATS match scores comparing student resumes with job descriptions.",
            "Highlight recommended skills to help students bridge resume gaps before applying."
        ]),
        ("Automated Multi-Channel Notifications", C_EMERALD, "PLANNED ENHANCEMENT", [
            "Integrate SendGrid and Twilio for instant SMS and email notifications on drive updates.",
            "Automate calendar invite generation (.ics) for scheduled interview slots and test links.",
            "Send weekly summary digests to students regarding newly published matching campus jobs."
        ]),
        ("Dedicated Cross-Platform Mobile Application", C_PURPLE, "PLANNED ENHANCEMENT", [
            "Develop native iOS and Android applications utilizing React Native / Flutter.",
            "Utilize existing secure REST APIs with persistent biometric authentication.",
            "Deliver device push notifications for urgent drive deadlines and interview calls."
        ]),
        ("Predictive Placement Analytics & AI Insights", C_AMBER, "PLANNED ENHANCEMENT", [
            "Apply Machine Learning regression models to forecast company hiring benchmarks.",
            "Predict department-wise placement trajectories and identify at-risk students early.",
            "Provide institutional skill-gap reports to help faculty design targeted placement training."
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(roadmap):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s14, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        
        tb = s14.shapes.add_textbox(x + Inches(0.25), y + Inches(0.18), Inches(5.25), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        ptag = tf.paragraphs[0]
        ptag.text = tag
        ptag.font.size = Pt(8.5)
        ptag.font.bold = True
        ptag.font.color.rgb = color
        
        pt = tf.add_paragraph()
        pt.text = title
        pt.font.size = Pt(13)
        pt.font.bold = True
        pt.font.color.rgb = C_TEXT_DARK
        pt.space_before = Pt(2)
        
        for b in bullets:
            pb = tf.add_paragraph()
            pb.text = f"• {b}"
            pb.font.size = Pt(10)
            pb.font.color.rgb = C_TEXT_BODY
            pb.space_before = Pt(4)

    set_notes(s14, 
        "SPEAKER SCRIPT:\n"
        "Looking forward, while PlaceMate is fully functional today with all 12 core phases complete, "
        "we have outlined an exciting roadmap for future institutional enhancements: "
        "First, AI-powered resume parsing and ATS scoring to automatically analyze resumes and suggest skill improvements. "
        "Second, multi-channel notifications via Twilio SMS and SendGrid email with calendar synchronization for interviews. "
        "Third, a dedicated React Native mobile app to deliver push notifications directly to students' pockets. "
        "Fourth, predictive analytics using machine learning to forecast placement trends and identify students who need remedial training before placement season begins."
    )

    # ==============================================================================
    # SLIDE 15: CONCLUSION
    # ==============================================================================
    s15 = prs.slides.add_slide(blank_layout)
    set_background(s15, C_BG_DARK)

    # Decorative glow container
    c_glow = s15.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.8), Inches(11.733), Inches(5.9))
    c_glow.fill.solid()
    c_glow.fill.fore_color.rgb = RGBColor(30, 41, 59)
    c_glow.line.color.rgb = RGBColor(51, 65, 85)
    c_glow.line.width = Pt(1.5)

    # Title & Subtitle
    tb_c = s15.shapes.add_textbox(Inches(1.2), Inches(1.1), Inches(10.9), Inches(1.2))
    tf_c = tb_c.text_frame
    tf_c.word_wrap = True
    
    p_ct = tf_c.paragraphs[0]
    p_ct.text = "Conclusion & Project Summary"
    p_ct.font.size = Pt(26)
    p_ct.font.bold = True
    p_ct.font.color.rgb = C_TEXT_WHITE
    
    p_cs = tf_c.add_paragraph()
    p_cs.text = "PlaceMate transforms chaotic, manual placement operations into a secure, automated, and data-driven ecosystem."
    p_cs.font.size = Pt(13)
    p_cs.font.color.rgb = RGBColor(148, 163, 184)
    p_cs.space_before = Pt(4)

    # 3 Summary Cards
    concl_cards = [
        ("Engineering Success", RGBColor(96, 165, 250), [
            "Completed 12 development phases spanning authentication, matching, applications, and messaging.",
            "All 235 automated tests executed across 10 test suites with a 100% pass rate and zero failures.",
            "Strict adherence to MVC + Service architecture, OWASP security guidelines, and clean code principles."
        ]),
        ("Institutional Impact", RGBColor(52, 211, 153), [
            "Eliminates 90%+ of manual eligibility filtering overhead for the Training & Placement Cell.",
            "Provides students with complete transparency on why they qualify or do not qualify for opportunities.",
            "Delivers corporate recruiters with high-caliber, pre-screened talent cohorts with zero unqualified noise."
        ]),
        ("Production Readiness", RGBColor(192, 132, 252), [
            "Fully responsive across all 10 standard screen viewports (320px mobile to 1920px widescreen).",
            "Secured against IDOR, mass assignment, CSRF, and spreadsheet formula injection vulnerabilities.",
            "Pre-configured for turnkey cloud deployment on MongoDB Atlas, Render, and Vercel/Netlify."
        ])
    ]

    for i, (title, color, bullets) in enumerate(concl_cards):
        x = Inches(1.2 + i * 3.7)
        card = s15.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.4), Inches(3.5), Inches(3.2))
        card.fill.solid()
        card.fill.fore_color.rgb = RGBColor(15, 23, 42)
        card.line.color.rgb = color
        card.line.width = Pt(1.5)
        
        tb_card = s15.shapes.add_textbox(x + Inches(0.2), Inches(2.6), Inches(3.1), Inches(2.8))
        tf_card = tb_card.text_frame
        tf_card.word_wrap = True
        tf_card.margin_left = tf_card.margin_top = tf_card.margin_right = tf_card.margin_bottom = 0
        
        p = tf_card.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = color
        
        for b in bullets:
            pb = tf_card.add_paragraph()
            pb.text = f"✔ {b}"
            pb.font.size = Pt(10.5)
            pb.font.color.rgb = RGBColor(226, 232, 240)
            pb.space_before = Pt(8)

    # Bottom Thank You & Q&A Banner
    banner = s15.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(5.8), Inches(10.9), Inches(0.72))
    banner.fill.solid()
    banner.fill.fore_color.rgb = RGBColor(37, 99, 235)
    banner.line.fill.background()
    tf_ban = banner.text_frame
    p_ban = tf_ban.paragraphs[0]
    p_ban.text = "Thank You! We are now open for Questions & Live Demonstration."
    p_ban.font.size = Pt(13)
    p_ban.font.bold = True
    p_ban.font.color.rgb = C_TEXT_WHITE
    p_ban.alignment = PP_ALIGN.CENTER
    
    p_cred = tf_ban.add_paragraph()
    p_cred.text = "Project Team: Mohammad Saif, Md Sohail, Md Anas, Md Shahzad  |  Guide: Mr. Deepak Basera  |  Dept. of CSE, Shivalik College of Engineering"
    p_cred.font.size = Pt(9.5)
    p_cred.font.color.rgb = RGBColor(219, 234, 254)
    p_cred.alignment = PP_ALIGN.CENTER
    p_cred.space_before = Pt(3)

    set_notes(s15, 
        "SPEAKER SCRIPT:\n"
        "In conclusion, PlaceMate proves that modern software engineering can completely revolutionize traditional campus recruitment. "
        "By replacing manual spreadsheets with an automated, responsive MERN-stack web system, "
        "we have eliminated human filtering errors, safeguarded student academic integrity, and connected students and recruiters seamlessly. "
        "With 235 passing tests, robust security, and full device responsiveness, PlaceMate is ready for real-world institutional deployment. "
        "Thank you to our guide, department faculty, and the evaluation committee. We are now open for any questions and our live demonstration!"
    )

    # Save presentation
    output_path = r"C:\Users\mohammad saif\.gemini\antigravity\scratch\placemate\PlaceMate_Project_Presentation.pptx"
    prs.save(output_path)
    print(f"Presentation saved successfully at: {output_path}")
    print(f"Total slides generated: {len(prs.slides)}")

if __name__ == '__main__':
    create_presentation()
