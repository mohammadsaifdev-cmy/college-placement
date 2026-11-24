import os
import sys
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE
from pptx.dml.color import RGBColor

# ==============================================================================
# COLOR PALETTE (Modern Technical Engineering Theme)
# ==============================================================================
C_BG_DARK       = RGBColor(15, 23, 42)      # #0F172A (Deep Slate Navy)
C_BG_LIGHT      = RGBColor(248, 250, 252)   # #F8FAFC (Slate 50)
C_CARD_BG       = RGBColor(255, 255, 255)   # #FFFFFF
C_CARD_BORDER   = RGBColor(226, 232, 240)   # #E2E8F0
C_CODE_BG       = RGBColor(30, 41, 59)      # #1E293B (Dark Code Box)
C_CODE_BORDER   = RGBColor(51, 65, 85)      # #334155
C_CODE_TEXT     = RGBColor(241, 245, 249)   # #F1F5F9
C_CODE_KEYWORD  = RGBColor(96, 165, 250)    # #60A5FA (Blue)
C_CODE_STRING   = RGBColor(52, 211, 153)    # #34D399 (Green)
C_PRIMARY_BLUE  = RGBColor(37, 99, 235)     # #2563EB (Tech Blue)
C_ROYAL_BLUE    = RGBColor(29, 78, 216)     # #1D4ED8
C_PILL_BG       = RGBColor(239, 246, 255)   # #EFF6FF
C_PILL_BORDER   = RGBColor(191, 219, 254)   # #BFDBFE
C_PILL_TEXT     = RGBColor(30, 64, 175)     # #1E40AF
C_TEXT_DARK     = RGBColor(15, 23, 42)      # #0F172A
C_TEXT_BODY     = RGBColor(51, 65, 85)      # #334155
C_TEXT_MUTED    = RGBColor(100, 116, 139)   # #64748B
C_TEXT_WHITE    = RGBColor(255, 255, 255)   # #FFFFFF
C_EMERALD       = RGBColor(5, 150, 105)     # #059669
C_EMERALD_BG    = RGBColor(236, 253, 245)   # #ECFDF5
C_PURPLE        = RGBColor(124, 58, 237)    # #7C3AED
C_PURPLE_BG     = RGBColor(245, 243, 255)   # #F5F3FF
C_AMBER         = RGBColor(217, 119, 6)     # #D97706
C_AMBER_BG      = RGBColor(254, 243, 199)   # #FEF3C7
C_ROSE          = RGBColor(225, 29, 72)     # #E11D48
C_ROSE_BG       = RGBColor(255, 241, 242)   # #FFF1F2
C_CYAN          = RGBColor(8, 145, 178)     # #0891B2
C_CYAN_BG       = RGBColor(236, 254, 255)   # #ECFEFF

def create_technical_presentation():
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

    # Helper: Slide Header
    def add_header(slide, tag, title, subtitle):
        # Section Pill
        pill = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.35), Inches(3.6), Inches(0.32))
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
        title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.72), Inches(11.7), Inches(0.85))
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

    # Helper: Card Container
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

    # Helper: Code Block Box
    def add_code_box(slide, left, top, width, height, filename, code_lines):
        # Code background
        c_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, left, top, width, height)
        c_box.fill.solid()
        c_box.fill.fore_color.rgb = C_CODE_BG
        c_box.line.color.rgb = C_CODE_BORDER
        c_box.line.width = Pt(1)

        # File header bar
        f_header = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, left + Inches(0.05), top + Inches(0.05), width - Inches(0.1), Inches(0.35))
        f_header.fill.solid()
        f_header.fill.fore_color.rgb = RGBColor(15, 23, 42)
        f_header.line.fill.background()
        tf_fh = f_header.text_frame
        tf_fh.margin_left = Inches(0.15)
        tf_fh.margin_top = Inches(0.06)
        p_fh = tf_fh.paragraphs[0]
        p_fh.text = f"📄 {filename}"
        p_fh.font.size = Pt(9.5)
        p_fh.font.bold = True
        p_fh.font.color.rgb = RGBColor(148, 163, 184)

        # Text Frame for Code
        tb = slide.shapes.add_textbox(left + Inches(0.15), top + Inches(0.45), width - Inches(0.3), height - Inches(0.5))
        tf = tb.text_frame
        tf.word_wrap = True
        tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
        
        for idx, line in enumerate(code_lines):
            p = tf.paragraphs[0] if idx == 0 else tf.add_paragraph()
            p.text = line
            p.font.size = Pt(9)
            p.font.name = "Consolas"
            p.font.color.rgb = C_CODE_TEXT
            p.space_before = Pt(1.5)
            
        return c_box

    # Helper: Add Speaker Notes
    def set_notes(slide, notes_text):
        notes_slide = slide.notes_slide
        tf = notes_slide.notes_text_frame
        tf.text = notes_text

    print("Generating 25 detailed technical presentation slides...")

    # ==============================================================================
    # SECTION 1: PROJECT OVERVIEW
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 1: TITLE SLIDE (Executive Technical Architecture)
    # ------------------------------------------------------------------------------
    s1 = prs.slides.add_slide(blank_layout)
    set_background(s1, C_BG_DARK)

    # Glow Card
    glow1 = s1.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.8), Inches(11.733), Inches(5.9))
    glow1.fill.solid()
    glow1.fill.fore_color.rgb = RGBColor(30, 41, 59)
    glow1.line.color.rgb = RGBColor(51, 65, 85)
    glow1.line.width = Pt(1.5)

    # Title Box (Clean top alignment without top badge)
    tb_t1 = s1.shapes.add_textbox(Inches(1.3), Inches(1.35), Inches(7.6), Inches(2.7))
    tf_t1 = tb_t1.text_frame
    tf_t1.word_wrap = True
    p1 = tf_t1.paragraphs[0]
    p1.text = "PlaceMate"
    p1.font.size = Pt(48)
    p1.font.bold = True
    p1.font.color.rgb = C_TEXT_WHITE
    
    p2 = tf_t1.add_paragraph()
    p2.text = "College Placement & Recruitment Management System"
    p2.font.size = Pt(21)
    p2.font.bold = True
    p2.font.color.rgb = RGBColor(147, 197, 253)
    p2.space_before = Pt(8)

    p3 = tf_t1.add_paragraph()
    p3.text = "Comprehensive technical analysis of full-stack MERN architecture, REST API design, deterministic eligibility matching algorithms, RBAC security, and MongoDB schema design."
    p3.font.size = Pt(12)
    p3.font.color.rgb = RGBColor(203, 213, 225)
    p3.space_before = Pt(10)

    # Hero picture
    hero_path = r"C:\Users\mohammad saif\.gemini\antigravity\scratch\placemate\frontend\src\assets\hero.png"
    if os.path.exists(hero_path):
        s1.shapes.add_picture(hero_path, Inches(9.2), Inches(1.3), Inches(2.8), Inches(2.8))

    # Divider
    l1 = s1.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(1.3), Inches(4.3), Inches(10.7), Inches(0.02))
    l1.fill.solid()
    l1.fill.fore_color.rgb = RGBColor(71, 85, 105)
    l1.line.fill.background()

    meta_s1 = [
        ("PROJECT TEAM", "1. Mohammad Saif\n2. Md Sohail\n3. Md Anas\n4. Md Shahzad"),
        ("FACULTY GUIDE", "Mr. Deepak Basera\nAssistant Professor, CSE"),
        ("DEPARTMENT", "Computer Science & Engineering (CSE)\nB.Tech Final Year (2025–26)"),
        ("INSTITUTE", "Shivalik College of Engineering\nDehradun, Uttarakhand")
    ]
    for i, (m_title, m_desc) in enumerate(meta_s1):
        mb = s1.shapes.add_textbox(Inches(1.3 + i * 2.75), Inches(4.45), Inches(2.6), Inches(2.0))
        tf_m = mb.text_frame
        tf_m.word_wrap = True
        tf_m.margin_left = tf_m.margin_top = tf_m.margin_right = tf_m.margin_bottom = 0
        pm_t = tf_m.paragraphs[0]
        pm_t.text = m_title
        pm_t.font.size = Pt(9.5)
        pm_t.font.bold = True
        pm_t.font.color.rgb = RGBColor(96, 165, 250)
        
        lines = m_desc.split('\n')
        for j, line_text in enumerate(lines):
            pm_d = tf_m.add_paragraph()
            pm_d.text = line_text
            pm_d.font.size = Pt(10)
            pm_d.font.color.rgb = RGBColor(241, 245, 249)
            pm_d.space_before = Pt(2.5 if j > 0 else 3.5)

    set_notes(s1,
        "SPEAKER SCRIPT:\n"
        "Respected external evaluators, guide Mr. Deepak Basera sir, and faculty members. Welcome to the technical architecture defense of PlaceMate. "
        "Presented by Mohammad Saif, Md Sohail, Md Anas, and Md Shahzad from Shivalik College of Engineering. "
        "Unlike a general project overview, this presentation is focused entirely on the internal engineering, algorithmic design, "
        "REST API request-response pipelines, database schema indexing, and security mechanisms implemented in the repository. "
        "Every single feature, API endpoint, schema definition, and algorithm presented here has been implemented in the codebase, "
        "verified across 235 automated tests, and audited for production deployment."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 2: PROJECT OVERVIEW & SCOPE
    # ------------------------------------------------------------------------------
    s2 = prs.slides.add_slide(blank_layout)
    set_background(s2)
    add_header(s2, "SECTION 1: OVERVIEW | SYSTEM SCOPE", "Project Purpose, Actors & System Scope",
               "Architectural scope of the multi-tenant campus placement management ecosystem.")

    s2_cards = [
        ("System Purpose & Problem Domain", C_PRIMARY_BLUE, "CORE PURPOSE", [
            ("Digitized Placement Workflow", "End-to-end management of campus hiring drives, from company registration to offer acceptance."),
            ("Deterministic Eligibility Engine", "Algorithmic validation of student academic metrics against corporate cutoff benchmarks in <10ms."),
            ("Data Integrity & Governance", "Eliminates student grade inflation through TPO verification and blocks unaccredited recruiters.")
        ]),
        ("Multi-Role Separation of Concerns", C_EMERALD, "ACTOR BOUNDARIES", [
            ("Student Persona (Candidate)", "Maintains profile (CGPA, backlogs, skills, resume), discovers eligible jobs, tracks stage pipeline."),
            ("Recruiter Persona (Hiring Manager)", "Manages company profile, publishes jobs with criteria rules, screens applicants, schedules interviews."),
            ("Admin Persona (Placement Officer)", "Authenticates academic records, vets companies, moderates job postings, analyzes metrics.")
        ]),
        ("Engineered Functional Capabilities", C_PURPLE, "FUNCTIONAL PILLARS", [
            ("Two-Tier Verification Gate", "Students must be verified by TPO; companies must be accredited before posting jobs."),
            ("Guaranteed Idempotence", "Database-level compound unique indexes block accidental duplicate application submissions."),
            ("In-App Communication", "Application-linked threaded messaging and real-time notification alerts.")
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(s2_cards):
        x = Inches(0.8 + i * 3.95)
        add_card(s2, x, Inches(1.8), Inches(3.75), Inches(5.0), accent_color=color)
        
        tb = s2.shapes.add_textbox(x + Inches(0.2), Inches(2.1), Inches(3.35), Inches(4.5))
        tf = tb.text_frame
        tf.word_wrap = True
        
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
        
        for bt, bd in bullets:
            pbt = tf.add_paragraph()
            pbt.text = f"✔ {bt}"
            pbt.font.size = Pt(11)
            pbt.font.bold = True
            pbt.font.color.rgb = color
            pbt.space_before = Pt(8)
            
            pbd = tf.add_paragraph()
            pbd.text = f"   {bd}"
            pbd.font.size = Pt(10)
            pbd.font.color.rgb = C_TEXT_BODY
            pbd.space_before = Pt(1)

    set_notes(s2,
        "SPEAKER SCRIPT:\n"
        "To begin, let us establish the system scope. PlaceMate is engineered to solve the data fragmentation problem in campus placements. "
        "The architecture enforces three strictly segregated personas: Students, Corporate Recruiters, and the Training and Placement Cell (TPO). "
        "Rather than treating placement management as a passive notice board, PlaceMate acts as an active enforcement engine: "
        "It gates student applications through an algorithmic eligibility check, guarantees that recruiters only review authenticated student records, "
        "and provides the placement cell with real-time auditability. Every functional capability shown here is fully backed by backend services."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 3: REQUIREMENTS & TECHNOLOGY STACK
    # ------------------------------------------------------------------------------
    s3 = prs.slides.add_slide(blank_layout)
    set_background(s3)
    add_header(s3, "SECTION 1: OVERVIEW | TECHNOLOGY STACK", "Technology Stack & Technical Requirements",
               "Production-grade full-stack JavaScript environment verified against production dependencies.")

    s3_tech = [
        ("Frontend Technologies", C_PRIMARY_BLUE, "CLIENT-SIDE", [
            ("React 19.3.1", "Functional components, custom hooks, context API for global session state."),
            ("Vite 8.3.4", "Next-gen frontend bundler with sub-second HMR and 428ms production build."),
            ("Tailwind CSS 4.3.3", "Modern CSS framework providing responsive utility classes across 10 viewports."),
            ("React Router 7.18.4", "Declarative client-side routing, protected role-guard wrappers."),
            ("Axios 1.20.0", "Configured HTTP client with credentials: true for HttpOnly cookie exchange.")
        ]),
        ("Backend Technologies", C_EMERALD, "SERVER-SIDE", [
            ("Node.js v20+", "Asynchronous, non-blocking single-threaded event-driven execution runtime."),
            ("Express.js 4.21.2", "RESTful web server, routing, middleware chaining, and error handling pipeline."),
            ("bcryptjs 3.0.3", "10-round adaptive salted password hashing algorithm for zero-plaintext storage."),
            ("jsonwebtoken 9.0.3", "Signed HMAC SHA-256 tokens for stateless session verification."),
            ("express-rate-limit 8.7", "In-memory rate limiter mitigating brute-force and credential stuffing attacks.")
        ]),
        ("Database & ODM", C_PURPLE, "PERSISTENCE TIER", [
            ("MongoDB 7.0+", "Distributed NoSQL document database offering high throughput and flexible JSON schemas."),
            ("Mongoose 8.10.1", "Object Document Modeling (ODM) providing rigid validation, middleware hooks, and population."),
            ("18+ Specialized Indexes", "Compound unique indexes, single-field query indexes, and full-text search indexes."),
            ("Atlas Compatible", "Supports cloud-native MongoDB Atlas replica sets with TLS connection encryption."),
            ("Mongoose Transforms", "Automated scrubbing of passwordHash and __v fields during JSON serialization.")
        ]),
        ("DevOps & Testing", C_AMBER, "ASSURANCE & DEVOPS", [
            ("Node Test Runner", "Native high-speed automated integration test runner executing 10 test suites."),
            ("Cookie-Parser 1.4.7", "Cookie parsing middleware enabling HttpOnly SameSite session tokens."),
            ("Oxlint 1.88.0", "Ultra-fast Rust-based static code linter maintaining zero frontend syntax errors."),
            ("RFC 4180 CSV Engine", "Sanitized placement data export with protection against spreadsheet formula injection."),
            ("Static Fallback Rules", "_redirects and vercel.json configurations enabling seamless SPA refresh handling.")
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(s3_tech):
        x = Inches(0.8 + i * 2.95)
        add_card(s3, x, Inches(1.8), Inches(2.8), Inches(5.0), accent_color=color)
        
        tb = s3.shapes.add_textbox(x + Inches(0.2), Inches(2.1), Inches(2.4), Inches(4.5))
        tf = tb.text_frame
        tf.word_wrap = True
        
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
        
        for bt, bd in bullets:
            pbt = tf.add_paragraph()
            pbt.text = f"• {bt}"
            pbt.font.size = Pt(10)
            pbt.font.bold = True
            pbt.font.color.rgb = color
            pbt.space_before = Pt(6)
            
            pbd = tf.add_paragraph()
            pbd.text = f"  {bd}"
            pbd.font.size = Pt(9)
            pbd.font.color.rgb = C_TEXT_BODY
            pbd.space_before = Pt(1)

    set_notes(s3,
        "SPEAKER SCRIPT:\n"
        "Slide 3 outlines our exact technical specifications. We did not use mock technologies or outdated setups. "
        "On the client, React 19 is paired with Vite 8 and Tailwind CSS 4, utilizing React Router 7 for declarative route guarding. "
        "Our backend runs on Node.js and Express 4.21, utilizing bcryptjs with 10 salt rounds and jsonwebtoken for session security. "
        "In the database tier, Mongoose 8.10 enforces schemas over MongoDB, utilizing 18 performance and uniqueness indexes. "
        "For DevOps, all 10 test suites run against an active database server, and client builds complete in under 500 milliseconds."
    )

    # ==============================================================================
    # SECTION 2: SYSTEM ARCHITECTURE
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 4: OVERALL SYSTEM ARCHITECTURE
    # ------------------------------------------------------------------------------
    s4 = prs.slides.add_slide(blank_layout)
    set_background(s4)
    add_header(s4, "SECTION 2: SYSTEM ARCHITECTURE | 5-TIER PIPELINE", "Overall System Architecture",
               "End-to-end component flow from client interaction to database persistence.")

    arch_tiers = [
        ("1. Client Presentation Tier", C_PRIMARY_BLUE, "React 19 SPA + Tailwind CSS",
         "Students, Recruiters, and Placement Administrators access dedicated, responsive interfaces across Desktop, Tablet, and Mobile browsers. Handles client state via AuthContext and dispatches requests via Axios."),
        ("2. Gateway & Security Tier", C_PURPLE, "Express Gateway Middleware",
         "CORS Origin Whitelist (process.env.CLIENT_URL) ➔ express-rate-limit (10 logins/15m) ➔ Security Headers (nosniff, DENY, HSTS) ➔ Cookie Parser ➔ express.json({ limit: '1mb' })."),
        ("3. Routing & Authorization Tier", C_PRIMARY_BLUE, "Express Routers & RBAC",
         "Authentication Middleware (verifyJwt from HttpOnly cookie/Bearer) ➔ RBAC Guard (authorizeRoles('student', 'recruiter', 'admin')) ➔ Input validation (ObjectId format checks)."),
        ("4. Business Logic & Controller Tier", C_EMERALD, "Controllers + Domain Services",
         "13 MVC REST Controllers executing business rules, interacting with EligibilityService (functional matching algorithm), ProfileCompletionService, and NotificationService."),
        ("5. Persistence & Database Tier", C_AMBER, "MongoDB Atlas + Mongoose ODM",
         "9 Mongoose Schemas enforcing validation constraints, pre/post middleware hooks, 18+ specialized indexes (including compound unique indexes), and audit history subdocuments.")
    ]

    for i, (t_name, color, sub, desc) in enumerate(arch_tiers):
        y = Inches(1.8 + i * 1.0)
        card = add_card(s4, Inches(0.8), y, Inches(11.733), Inches(0.85), accent_color=color)
        
        tb = s4.shapes.add_textbox(Inches(1.1), y + Inches(0.12), Inches(11.2), Inches(0.65))
        tf = tb.text_frame
        tf.word_wrap = True
        
        p = tf.paragraphs[0]
        p.text = f"{t_name}  —  [{sub}]"
        p.font.size = Pt(12)
        p.font.bold = True
        p.font.color.rgb = color
        
        pd = tf.add_paragraph()
        pd.text = desc
        pd.font.size = Pt(9.5)
        pd.font.color.rgb = C_TEXT_BODY
        pd.space_before = Pt(2)
        
        if i < len(arch_tiers) - 1:
            arrow = s4.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(6.45), y + Inches(0.85), Inches(0.4), Inches(0.14))
            arrow.fill.solid()
            arrow.fill.fore_color.rgb = RGBColor(148, 163, 184)
            arrow.line.fill.background()

    set_notes(s4,
        "SPEAKER SCRIPT:\n"
        "Slide 4 illustrates our overall 5-tier architecture. "
        "Tier 1 is the client layer, executing inside the user's browser. Axios communicates with the backend sending session credentials. "
        "Tier 2 is the Gateway and Security boundary. Notice that before any controller executes, the request is validated by CORS, "
        "rate limiters, security headers, and cookie parsers. "
        "Tier 3 is Routing and Authorization: authenticate verifies the JWT signature and retrieves the active user, "
        "while authorizeRoles checks if the user possesses the required permissions. "
        "Tier 4 contains our 13 controllers and domain services, including the eligibility evaluator. "
        "Tier 5 is MongoDB Atlas with Mongoose, ensuring that compound unique indexes and schema rules are enforced."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 5: PROJECT FOLDER STRUCTURE
    # ------------------------------------------------------------------------------
    s5 = prs.slides.add_slide(blank_layout)
    set_background(s5)
    add_header(s5, "SECTION 2: SYSTEM ARCHITECTURE | CODEBASE ORGANIZATION", "Project Folder Structure & Modular Organization",
               "Clear architectural separation between backend REST APIs and the frontend React application.")

    # Two column comparison cards: Backend vs Frontend
    # Column 1: Backend
    add_card(s5, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_EMERALD)
    tb_b = s5.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_b = tb_b.text_frame
    tf_b.word_wrap = True
    
    pb_t = tf_b.paragraphs[0]
    pb_t.text = "📂 backend/src/ — Server & Business Layer"
    pb_t.font.size = Pt(13)
    pb_t.font.bold = True
    pb_t.font.color.rgb = C_EMERALD

    b_folders = [
        ("config/db.js", "MongoDB connection initialization with event listeners for disconnection/errors."),
        ("controllers/", "13 MVC Controllers handling request parsing, HTTP status codes, and JSON responses."),
        ("middleware/", "authMiddleware (JWT verification), roleMiddleware (RBAC), rateLimiter (brute force defense)."),
        ("models/", "9 Mongoose Schemas (User, StudentProfile, Job, Application, Company, Notification, etc.)."),
        ("routes/", "Express modular routing files defining public, protected, and role-guarded endpoints."),
        ("services/", "eligibilityService (matching engine), notificationService, profileCompletionService."),
        ("tests/", "10 Automated integration test suites executing 235 verified assertions across all phases."),
        ("utils/token.js", "JWT signing, verification, and HttpOnly SameSite cookie helpers."),
        ("app.js & server.js", "Express app configuration, middleware binding, and HTTP listener entrypoint.")
    ]
    for fn, fdesc in b_folders:
        p = tf_b.add_paragraph()
        p.text = f"• {fn}: {fdesc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = C_TEXT_BODY
        p.space_before = Pt(3)

    # Column 2: Frontend
    add_card(s5, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_PRIMARY_BLUE)
    tb_f = s5.shapes.add_textbox(Inches(7.0), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_f = tb_f.text_frame
    tf_f.word_wrap = True
    
    pf_t = tf_f.paragraphs[0]
    pf_t.text = "📂 frontend/src/ — Client SPA Presentation Layer"
    pf_t.font.size = Pt(13)
    pf_t.font.bold = True
    pf_t.font.color.rgb = C_PRIMARY_BLUE

    f_folders = [
        ("components/", "Navbar (mobile drawer, badge counters), ProtectedRoute (role guards & fallback)."),
        ("context/AuthContext.jsx", "Global auth state, session restoration on mount via /api/auth/me, login/logout."),
        ("hooks/useAuth.js", "Custom React hook exposing user, loading, login, logout, and role dashboard paths."),
        ("pages/student/", "StudentDashboard, StudentProfile (academic editor), StudentApplications (status tracker)."),
        ("pages/recruiter/", "RecruiterDashboard, RecruiterProfile, CompanyForm, CreateJob, EditJob, JobApplications."),
        ("pages/admin/", "AdminDashboard (analytics), AdminStudents (academic verification), AdminCompanies, AdminJobs."),
        ("pages/jobs/", "JobList (search & eligibility badges), JobDetails (breakdown & application submission)."),
        ("pages/shared/", "CompanyDetails, Notifications (read/unread), Messages (conversation threads & chat)."),
        ("services/", "api.js (Axios base instance) + 8 dedicated API service modules (auth, job, student, etc.)."),
        ("App.jsx & main.jsx", "Client-side route declarations, AuthProvider wrapping, and React DOM root.")
    ]
    for fn, fdesc in f_folders:
        p = tf_f.add_paragraph()
        p.text = f"• {fn}: {fdesc}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = C_TEXT_BODY
        p.space_before = Pt(3)

    set_notes(s5,
        "SPEAKER SCRIPT:\n"
        "Slide 5 demonstrates our project folder structure. We enforce a clean separation of concerns. "
        "In the backend, config initializes our database; controllers handle HTTP requests and status codes; "
        "services isolate heavy business logic like the eligibility algorithm; models define Mongoose schemas and indexes; "
        "and tests contain our 10 automated test suites. "
        "In the frontend, components house reusable UI like our mobile-responsive Navbar and ProtectedRoute; "
        "context manages global authentication state; pages are modularized by role—student, recruiter, admin, and shared; "
        "and services centralize all Axios API calls. This organization ensures high maintainability and testability."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 6: FRONTEND ARCHITECTURE
    # ------------------------------------------------------------------------------
    s6 = prs.slides.add_slide(blank_layout)
    set_background(s6)
    add_header(s6, "SECTION 2: SYSTEM ARCHITECTURE | FRONTEND SPA", "Frontend Architecture & Client State Management",
               "React 19 SPA architecture utilizing Context API, protected routes, and Axios HTTP interceptors.")

    # Left: Explanation Cards (width: 5.75)
    add_card(s6, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_PRIMARY_BLUE)
    tb_fe = s6.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_fe = tb_fe.text_frame
    tf_fe.word_wrap = True
    
    pfe_t = tf_fe.paragraphs[0]
    pfe_t.text = "Client-Side Engineering Pillars"
    pfe_t.font.size = Pt(13)
    pfe_t.font.bold = True
    pfe_t.font.color.rgb = C_PRIMARY_BLUE

    fe_points = [
        ("Session Restoration on Mount", "AuthContext dispatches getCurrentUser() upon initial render. The loading flag prevents premature redirects before the HttpOnly session cookie is validated."),
        ("Declarative Role Protection", "ProtectedRoute evaluates user?.role against an allowedRoles array. Unauthorized roles receive an informative 'Access Restricted' card with a direct redirect to their dashboard."),
        ("Centralized Axios Client (api.js)", "Configures baseURL: import.meta.env.VITE_API_URL and withCredentials: true. Automatically sends and receives session cookies across cross-origin requests."),
        ("Responsive Layout & Drawers", "Navbar manages mobile slide-out navigation drawers, backdrop clicks, Escape key listeners, and polls unread notification and message counts every 12 seconds.")
    ]
    for pt_t, pt_d in fe_points:
        p1 = tf_fe.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_PRIMARY_BLUE
        p1.space_before = Pt(8)
        
        p2 = tf_fe.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    # Right: Actual Code Snippet Box (width: 5.75)
    code_fe = [
        "// frontend/src/components/ProtectedRoute.jsx",
        "export default function ProtectedRoute({ children, allowedRoles }) {",
        "  const { user, loading, getDashboardPath } = useAuth();",
        "  const location = useLocation();",
        "",
        "  if (loading) {",
        "    return <LoadingSpinner text='Verifying authentication...' />;",
        "  }",
        "",
        "  // 1. Not logged in -> Redirect to /login with state",
        "  if (!user) {",
        "    return <Navigate to='/login' state={{ from: location }} replace />;",
        "  }",
        "",
        "  // 2. Role restriction check -> Deny cross-role access",
        "  if (allowedRoles && !allowedRoles.includes(user.role)) {",
        "    return (",
        "      <AccessRestrictedCard",
        "        requiredRoles={allowedRoles}",
        "        currentRole={user.role}",
        "        dashboardUrl={getDashboardPath(user.role)}",
        "      />",
        "    );",
        "  }",
        "",
        "  return children; // Authorized access granted",
        "}"
    ]
    add_code_box(s6, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "frontend/src/components/ProtectedRoute.jsx", code_fe)

    set_notes(s6,
        "SPEAKER SCRIPT:\n"
        "Slide 6 dives into our frontend architecture. "
        "Notice the code snippet on the right from ProtectedRoute.jsx: "
        "When a user opens the app or refreshes the page, AuthContext calls /api/auth/me while setting loading to true. "
        "ProtectedRoute renders a loading spinner until the cookie is verified. "
        "If no active session exists, it redirects to /login preserving the return location. "
        "If a logged-in student tries to access /admin/dashboard or /recruiter/dashboard, "
        "the allowedRoles check catches them and renders an Access Restricted message rather than crashing or showing a 404. "
        "This gives a smooth, secure user experience."
    )

    # ==============================================================================
    # SECTION 3: BACKEND IMPLEMENTATION
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 7: BACKEND ARCHITECTURE & APPLICATION SETUP
    # ------------------------------------------------------------------------------
    s7 = prs.slides.add_slide(blank_layout)
    set_background(s7)
    add_header(s7, "SECTION 3: BACKEND IMPLEMENTATION | SERVER SETUP", "Backend Architecture & Application Setup",
               "Express.js modular configuration, middleware binding, database connection, and error handling.")

    add_card(s7, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_EMERALD)
    tb_be = s7.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_be = tb_be.text_frame
    tf_be.word_wrap = True
    
    pbe_t = tf_be.paragraphs[0]
    pbe_t.text = "Server Configuration & Middleware Pipeline"
    pbe_t.font.size = Pt(13)
    pbe_t.font.bold = True
    pbe_t.font.color.rgb = C_EMERALD

    be_points = [
        ("Decoupled App & Server (app.js vs server.js)", "app.js configures middleware and routes without listening. server.js binds the port and connects to MongoDB. This enables fast programmatic test runners without port contention."),
        ("Strict CORS Origin Whitelist", "Dynamic whitelist supporting comma-separated domains (process.env.CLIENT_URL) and credentials: true. Blocks unauthorized cross-origin requests with 403 Forbidden."),
        ("Payload & Body Size Limiting", "express.json({ limit: '1mb' }) prevents large payload Denial-of-Service attacks. Includes explicit handling for malformed JSON SyntaxErrors."),
        ("Centralized Error Handling Middleware", "Catches all unhandled exceptions. In production (NODE_ENV === 'production'), sensitive stack traces are suppressed and replaced with generic safe error messages.")
    ]
    for pt_t, pt_d in be_points:
        p1 = tf_be.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_EMERALD
        p1.space_before = Pt(8)
        
        p2 = tf_be.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_be = [
        "// backend/src/app.js (Centralized Error Middleware)",
        "app.use((err, req, res, next) => {",
        "  // 1. Handle malformed JSON body errors",
        "  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {",
        "    return res.status(400).json({",
        "      success: false,",
        "      message: 'Malformed JSON payload in request body.'",
        "    });",
        "  }",
        "",
        "  // 2. Handle CORS origin rejection",
        "  if (err.message && err.message.startsWith('CORS blocked')) {",
        "    return res.status(403).json({ success: false, message: err.message });",
        "  }",
        "",
        "  const isProd = process.env.NODE_ENV === 'production';",
        "  const statusCode = err.status || 500;",
        "",
        "  // 3. Suppress internal stack traces in production",
        "  res.status(statusCode).json({",
        "    success: false,",
        "    message: isProd && statusCode >= 500 ? 'Internal Server Error' : err.message",
        "  });",
        "});"
    ]
    add_code_box(s7, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/app.js", code_be)

    set_notes(s7,
        "SPEAKER SCRIPT:\n"
        "Slide 7 covers our backend server configuration. "
        "A key architectural decision was separating app.js from server.js. "
        "app.js configures Express, routes, security middleware, and error handling, but does not start listening on a network port. "
        "This allows our automated test suites to import app directly and spin up isolated in-memory test servers on dynamic ports. "
        "Notice the error handling middleware shown on the right: "
        "It catches malformed JSON syntax errors, handles CORS blocks, and most importantly, "
        "when NODE_ENV is set to production, it scrubs stack traces so internal server details are never leaked to an attacker."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 8: REQUEST-RESPONSE FLOW
    # ------------------------------------------------------------------------------
    s8 = prs.slides.add_slide(blank_layout)
    set_background(s8)
    add_header(s8, "SECTION 3: BACKEND IMPLEMENTATION | LIFECYCLE", "Complete Request-Response Lifecycle Flow",
               "Visual step-by-step trace of a client API invocation traversing the backend pipeline.")

    flow_steps = [
        ("Step 1: Client Request Ingress", C_PRIMARY_BLUE, "Axios sends HTTP request with withCredentials: true carrying JSON body and HttpOnly session cookies."),
        ("Step 2: Security & Header Defense", C_PURPLE, "CORS origin validation ➔ express-rate-limit ➔ Security headers (nosniff, DENY) ➔ cookieParser() extracts token."),
        ("Step 3: Authentication Middleware", C_PRIMARY_BLUE, "authenticate verifies JWT signature & expiry. Checks User.findById(decoded.userId) and verifies isActive === true."),
        ("Step 4: Role Authorization Middleware", C_PURPLE, "authorizeRoles('admin') compares req.user.role with allowed roles. Rejects unauthorized requests with 403 Forbidden."),
        ("Step 5: Controller & Parameter Validation", C_EMERALD, "Controller validates MongoDB ObjectId formats, checks required fields, and sanitizes input to prevent mass assignment."),
        ("Step 6: Service Layer & Business Rules", C_EMERALD, "Executes domain business logic (e.g. evaluateEligibility() or notification triggers) without tightly coupling to HTTP transport."),
        ("Step 7: Database Persistence & Queries", C_AMBER, "Mongoose executes indexed queries ($match, $group), checks compound unique constraints, and applies toJSON transforms."),
        ("Step 8: Standardized JSON Response", C_PRIMARY_BLUE, "Sends HTTP response { success: true, ...data } with appropriate status code (200, 201, 400, 401, 403, 404, 409).")
    ]

    for i, (st_name, color, st_desc) in enumerate(flow_steps):
        y = Inches(1.8 + i * 0.62)
        card = add_card(s8, Inches(0.8), y, Inches(11.733), Inches(0.55), accent_color=color)
        
        tb = s8.shapes.add_textbox(Inches(1.1), y + Inches(0.06), Inches(11.2), Inches(0.45))
        tf = tb.text_frame
        tf.word_wrap = True
        
        p = tf.paragraphs[0]
        p.text = f"{st_name}  ➔  {st_desc}"
        p.font.size = Pt(10)
        p.font.bold = False
        p.font.color.rgb = C_TEXT_BODY

    set_notes(s8,
        "SPEAKER SCRIPT:\n"
        "Slide 8 maps out the complete 8-step lifecycle of an API request. "
        "When a user performs an action—for example, submitting a job application—"
        "1. Axios sends a POST request with the session cookie. "
        "2. The gateway middleware parses cookies, validates CORS, and checks rate limits. "
        "3. authenticate intercepts the request, verifies the JWT, and verifies the user is active in the database. "
        "4. authorizeRoles verifies the user has the 'student' role. "
        "5. applicationController validates the Job ID format using mongoose.Types.ObjectId.isValid. "
        "6. evaluateEligibility checks if the student meets criteria. "
        "7. Application.save() creates the document, protected by the unique compound index. "
        "8. Finally, a populated JSON response is sent back with HTTP status 201 Created."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 9: DATABASE DESIGN & RELATIONSHIPS
    # ------------------------------------------------------------------------------
    s9 = prs.slides.add_slide(blank_layout)
    set_background(s9)
    add_header(s9, "SECTION 3: BACKEND IMPLEMENTATION | DATA MODELING", "Database Design & Entity Relationships",
               "9 verified Mongoose schemas, relational references, and performance indexing architecture.")

    # 3x3 Grid of actual Mongoose models
    models_s9 = [
        ("User", C_PRIMARY_BLUE, [
            "name, email (unique), passwordHash",
            "role: ['student', 'recruiter', 'admin']",
            "isActive (boolean, account deactivation)",
            "toJSON: scrubs passwordHash & __v"
        ]),
        ("StudentProfile", C_EMERALD, [
            "user (ref: User, unique 1-to-1)",
            "collegeName, degree, branch, graduationYear",
            "cgpa (0-10), tenthPercentage, twelfthPercentage",
            "activeBacklogs, totalBacklogs, skills, resume"
        ]),
        ("Company", C_PURPLE, [
            "companyName (unique), website, industry",
            "createdBy (ref: User), recruiters: [ref: User]",
            "verificationStatus: ['pending', 'verified', 'rejected']",
            "verificationHistory: [verificationAuditSchema]"
        ]),
        ("Job", C_AMBER, [
            "company (ref: Company), createdBy (ref: User)",
            "title, description, jobType, workMode, location",
            "eligibilityCriteria: { minCgpa, branches, backlogs }",
            "status: ['draft', 'pending_approval', 'published', 'closed']"
        ]),
        ("Application", C_ROSE, [
            "student (ref: User), job (ref: Job)",
            "studentProfile (ref: StudentProfile), resume",
            "status: ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn']",
            "INDEX: { student: 1, job: 1 } (UNIQUE)"
        ]),
        ("RecruiterProfile", C_PRIMARY_BLUE, [
            "user (ref: User, unique 1-to-1)",
            "designation, phoneNumber",
            "company (ref: Company, links recruiter to org)"
        ]),
        ("Notification", C_EMERALD, [
            "recipient (ref: User, indexed)",
            "type: ['application_submitted', 'status_changed', etc.]",
            "title, message, relatedEntity, isRead, readAt",
            "INDEX: { recipient: 1, isRead: 1, createdAt: -1 }"
        ]),
        ("Conversation", C_PURPLE, [
            "participants: [ref: User] (candidate & recruiter)",
            "job (ref: Job), application (ref: Application)",
            "company (ref: Company), lastMessage subdoc",
            "INDEX: { application: 1 } (UNIQUE per job app)"
        ]),
        ("Message", C_AMBER, [
            "conversation (ref: Conversation, indexed)",
            "sender (ref: User), recipient (ref: User)",
            "content (max 3000 chars), isRead, readAt",
            "INDEX: { conversation: 1, createdAt: 1 }"
        ])
    ]

    for i, (m_name, color, fields) in enumerate(models_s9):
        row = i // 3
        col = i % 3
        x = Inches(0.8 + col * 3.95)
        y = Inches(1.8 + row * 1.7)
        
        add_card(s9, x, y, Inches(3.75), Inches(1.55), accent_color=color)
        tb = s9.shapes.add_textbox(x + Inches(0.15), y + Inches(0.12), Inches(3.45), Inches(1.35))
        tf = tb.text_frame
        tf.word_wrap = True
        
        p = tf.paragraphs[0]
        p.text = f"📄 Model: {m_name}"
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        
        for f in fields:
            pf = tf.add_paragraph()
            pf.text = f"• {f}"
            pf.font.size = Pt(8.5)
            pf.font.color.rgb = C_TEXT_BODY
            pf.space_before = Pt(1)

    set_notes(s9,
        "SPEAKER SCRIPT:\n"
        "Slide 9 displays our complete database design. We have 9 Mongoose models in the repository. "
        "User stores core credentials with an email unique index and passwordHash scrubbed in toJSON. "
        "StudentProfile and RecruiterProfile maintain 1-to-1 relationships with User. "
        "Company stores corporate details and contains an array of recruiters. "
        "Job references the company and recruiter, and encapsulates the eligibilityCriteria subdocument. "
        "Application links student to job: notice the compound unique index on student and job. This guarantees no duplicate applications! "
        "Conversation has a unique index on application, ensuring exactly one chat thread per recruitment application."
    )

    # ==============================================================================
    # SECTION 4: AUTHENTICATION AND SECURITY
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 10: AUTHENTICATION IMPLEMENTATION
    # ------------------------------------------------------------------------------
    s10 = prs.slides.add_slide(blank_layout)
    set_background(s10)
    add_header(s10, "SECTION 4: AUTHENTICATION & SECURITY | SESSION MANAGEMENT", "Authentication & Session Management Architecture",
               "bcryptjs password hashing, JWT generation, HttpOnly SameSite cookie issuance, and logout.")

    add_card(s10, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_PRIMARY_BLUE)
    tb_au = s10.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_au = tb_au.text_frame
    tf_au.word_wrap = True
    
    pau_t = tf_au.paragraphs[0]
    pau_t.text = "Authentication Workflow Mechanics"
    pau_t.font.size = Pt(13)
    pau_t.font.bold = True
    pau_t.font.color.rgb = C_PRIMARY_BLUE

    au_points = [
        ("Adaptive Password Hashing", "Passwords hashed using bcryptjs with 10 salt rounds before storage. User.comparePassword() performs constant-time comparison to prevent timing attacks."),
        ("Privilege Escalation Defense", "Registration endpoint (/api/auth/register) strictly rejects attempts to register with role: 'admin' (returns 403 Forbidden). Admin accounts can only be seeded."),
        ("HttpOnly SameSite Cookies", "Session token stored in a hardened cookie (httpOnly: true, secure: isProd, sameSite: isProd ? 'none' : 'lax'). Client-side scripts cannot access the token, neutralizing XSS token theft."),
        ("Clean Logout Invalidation", "POST /api/auth/logout invokes clearTokenCookie(), purging the cookie from the browser and resetting frontend session state.")
    ]
    for pt_t, pt_d in au_points:
        p1 = tf_au.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_PRIMARY_BLUE
        p1.space_before = Pt(8)
        
        p2 = tf_au.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_au = [
        "// backend/src/utils/token.js",
        "export const getCookieOptions = () => {",
        "  const isProd = process.env.NODE_ENV === 'production';",
        "  return {",
        "    httpOnly: true, // Prevents XSS token reading",
        "    secure: isProd, // HTTPS only in production",
        "    sameSite: isProd ? 'none' : 'lax', // CSRF mitigation",
        "    maxAge: 7 * 24 * 60 * 60 * 1000 // 7-day expiration",
        "  };",
        "};",
        "",
        "export const sendTokenResponse = (user, statusCode, res) => {",
        "  const token = signToken({",
        "    userId: user._id.toString(),",
        "    role: user.role",
        "  });",
        "",
        "  res.cookie('token', token, getCookieOptions());",
        "  return res.status(statusCode).json({",
        "    success: true,",
        "    token, // Also provided for programmatic clients",
        "    user: user.toJSON ? user.toJSON() : user",
        "  });",
        "};"
    ]
    add_code_box(s10, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/utils/token.js", code_au)

    set_notes(s10,
        "SPEAKER SCRIPT:\n"
        "Slide 10 details our authentication architecture. "
        "A common flaw in student projects is storing JWTs in localStorage, which makes them vulnerable to XSS theft. "
        "In PlaceMate, we implemented HttpOnly cookies via token.js, shown on the right. "
        "The cookie options set httpOnly to true, secure to true in production, and sameSite to lax or none. "
        "Notice also that when users register via /api/auth/register, the controller blocks anyone attempting to register as 'admin' with a 403. "
        "Admins can only be initialized via our secure seed script createAdmin.js. "
        "On logout, the cookie is explicitly cleared with the same security flags."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 11: ROLE-BASED ACCESS CONTROL (RBAC)
    # ------------------------------------------------------------------------------
    s11 = prs.slides.add_slide(blank_layout)
    set_background(s11)
    add_header(s11, "SECTION 4: AUTHENTICATION & SECURITY | RBAC", "Role-Based Access Control (RBAC) Engine",
               "Middleware factory pattern enforcing multi-tenant role authorization and access segregation.")

    add_card(s11, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_PURPLE)
    tb_rb = s11.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_rb = tb_rb.text_frame
    tf_rb.word_wrap = True
    
    prb_t = tf_rb.paragraphs[0]
    prb_t.text = "Role Authorization Architecture"
    prb_t.font.size = Pt(13)
    prb_t.font.bold = True
    prb_t.font.color.rgb = C_PURPLE

    rb_points = [
        ("Three Distinct Institutional Roles", "1. 'student': Read published jobs, manage profile, submit/track applications.\n2. 'recruiter': Manage company, post jobs, review applicants, chat.\n3. 'admin': System oversight, verify students, approve jobs, export reports."),
        ("Middleware Factory Pattern", "authorizeRoles(...allowedRoles) returns a reusable Express middleware checking req.user.role. Guarantees that authentication has occurred before role validation."),
        ("Convenience Helpers", "Exports requireStudent, requireRecruiter, and requireAdmin for clean, expressive route declarations across backend routes."),
        ("Strict 403 Forbidden Enforcement", "If an authenticated user attempts to access a route outside their permitted roles, the request is immediately terminated with a descriptive 403 Forbidden JSON response.")
    ]
    for pt_t, pt_d in rb_points:
        p1 = tf_rb.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_PURPLE
        p1.space_before = Pt(8)
        
        p2 = tf_rb.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_rb = [
        "// backend/src/middleware/roleMiddleware.js",
        "export const authorizeRoles = (...allowedRoles) => {",
        "  return (req, res, next) => {",
        "    if (!req.user) {",
        "      return res.status(401).json({",
        "        success: false,",
        "        message: 'Authentication required before checking roles.'",
        "      });",
        "    }",
        "",
        "    if (!allowedRoles.includes(req.user.role)) {",
        "      return res.status(403).json({",
        "        success: false,",
        "        message: `Forbidden: Access requires one of [${allowedRoles.join(', ')}].`",
        "      });",
        "    }",
        "",
        "    next(); // Authorized role confirmed",
        "  };",
        "};",
        "",
        "export const requireAdmin = authorizeRoles('admin');",
        "export const requireRecruiter = authorizeRoles('recruiter');"
    ]
    add_code_box(s11, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/middleware/roleMiddleware.js", code_rb)

    set_notes(s11,
        "SPEAKER SCRIPT:\n"
        "Slide 11 covers our Role-Based Access Control implementation. "
        "In roleMiddleware.js, we implemented a higher-order middleware factory: authorizeRoles(...allowedRoles). "
        "It verifies that req.user was populated by authenticate. If not, it returns 401. "
        "Then it checks if req.user.role is contained in the allowedRoles array. "
        "If a student tries to invoke an admin endpoint like /api/admin/jobs/:id/approve, "
        "the middleware rejects it with a 403 Forbidden before the controller ever executes. "
        "We also created convenience helpers: requireAdmin, requireRecruiter, and requireStudent, keeping our routes clean and readable."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 12: SECURITY IMPLEMENTATION & OWASP HARDENING
    # ------------------------------------------------------------------------------
    s12 = prs.slides.add_slide(blank_layout)
    set_background(s12)
    add_header(s12, "SECTION 4: AUTHENTICATION & SECURITY | HARDENING", "Security Implementation & Vulnerability Hardening",
               "Verified technical defenses against OWASP Top 10 vulnerabilities across all application layers.")

    # 6 Security Cards (2x3 Grid)
    sec_cards = [
        ("Anti-IDOR Protection", C_PRIMARY_BLUE, "Access Isolation",
         "studentId is derived strictly from req.user._id session; recruiters can only access applications for jobs belonging to their own verified company."),
        ("Mass Assignment Prevention", C_EMERALD, "Field Whitelisting",
         "Controllers destructure only explicitly permitted fields. Critical fields like verificationStatus and reviewedBy are strictly excluded from update bodies."),
        ("Sensitive Data Scrubbing", C_PURPLE, "Zero Credential Leakage",
         "Mongoose toJSON hooks delete passwordHash and __v metadata. Public job endpoints strip internal admin notes and recruiter contact details."),
        ("CSV Formula Injection Defense", C_AMBER, "Spreadsheet Sanitization",
         "adminController prefixes cell values starting with '=', '+', '-', '@', '\\t', '\\r' with a single quote (') to prevent malicious formula execution in Excel."),
        ("Brute Force Rate Limiting", C_ROSE, "Credential Stuffing Defense",
         "express-rate-limit restricts login attempts (10 per 15 min per IP) and registration attempts (20 per hour per IP) on all authentication endpoints."),
        ("HTTP Security Headers", C_CYAN, "Protocol Hardening",
         "app.js enforces X-Content-Type-Options: nosniff, X-Frame-Options: DENY (clickjacking defense), X-XSS-Protection, and HSTS in production.")
    ]

    for i, (title, color, tag, desc) in enumerate(sec_cards):
        row = i // 3
        col = i % 3
        x = Inches(0.8 + col * 3.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s12, x, y, Inches(3.75), Inches(2.35), accent_color=color)
        tb = s12.shapes.add_textbox(x + Inches(0.2), y + Inches(0.18), Inches(3.35), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        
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
        pd.font.size = Pt(9.5)
        pd.font.color.rgb = C_TEXT_BODY
        pd.space_before = Pt(6)

    set_notes(s12,
        "SPEAKER SCRIPT:\n"
        "Slide 12 summarizes our comprehensive security audit and vulnerability mitigations. "
        "We systematically hardened the application against OWASP risks: "
        "1. IDOR prevention: student and recruiter IDs are taken from the session, never trusted from client parameters. "
        "2. Mass assignment: controllers explicitly destructure allowed fields—a student cannot set their own status to 'verified'. "
        "3. Sensitive data scrubbing: passwordHash is stripped in Mongoose toJSON transforms. "
        "4. Spreadsheet formula injection: CSV exports prefix symbols like =, +, -, @ with an apostrophe. "
        "5. Rate limiting: express-rate-limit stops brute force password attacks. "
        "6. HTTP headers: X-Frame-Options DENY blocks clickjacking, and nosniff stops MIME sniffing."
    )

    # ==============================================================================
    # SECTION 5: CORE BUSINESS LOGIC
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 13: STUDENT MODULE INTERNALS
    # ------------------------------------------------------------------------------
    s13 = prs.slides.add_slide(blank_layout)
    set_background(s13)
    add_header(s13, "SECTION 5: BUSINESS LOGIC | STUDENT MODULE", "Student Module: Profile, Metrics & Completion Engine",
               "Academic metric validation, subdocument management, and dynamic profile completion calculation.")

    add_card(s13, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_PRIMARY_BLUE)
    tb_st = s13.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_st = tb_st.text_frame
    tf_st.word_wrap = True
    
    pst_t = tf_st.paragraphs[0]
    pst_t.text = "Student Profile Architecture"
    pst_t.font.size = Pt(13)
    pst_t.font.bold = True
    pst_t.font.color.rgb = C_PRIMARY_BLUE

    st_points = [
        ("Strict Metric Validation Bounds", "CGPA bounded between 0.0 and 10.0; 10th and 12th percentages bounded 0% to 100%; graduation year validated between 2000 and 2040; backlogs constrained min: 0."),
        ("Rich Embedded Subdocument Arrays", "Stores structured subdocuments for projects (techStack, URLs), internships (company, role, dates), and certifications (issuer, date, credential link)."),
        ("Resume Snapshot on Application", "When a student applies for a job, the current resume metadata is permanently snapshotted into the Application document, preventing retro-active alteration."),
        ("Audited Academic Verification Status", "Maintains academicVerificationStatus: ['unverified', 'verified', 'rejected']. Students updating profiles reset to 'unverified' while preserving full historical audit entries.")
    ]
    for pt_t, pt_d in st_points:
        p1 = tf_st.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_PRIMARY_BLUE
        p1.space_before = Pt(8)
        
        p2 = tf_st.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_st = [
        "// backend/src/services/profileCompletionService.js",
        "export const calculateProfileCompletion = (profile) => {",
        "  if (!profile) return { percentage: 0, isComplete: false };",
        "",
        "  const sections = [",
        "    { key: 'academics', weight: 40, check: () => profile.cgpa && profile.branch },",
        "    { key: 'skills', weight: 20, check: () => profile.skills?.length > 0 },",
        "    { key: 'projects', weight: 20, check: () => profile.projects?.length > 0 },",
        "    { key: 'resume', weight: 20, check: () => profile.resume?.url }",
        "  ];",
        "",
        "  let score = 0;",
        "  const completed = [], missing = [];",
        "",
        "  for (const s of sections) {",
        "    if (s.check()) { score += s.weight; completed.push(s.key); }",
        "    else { missing.push(s.key); }",
        "  }",
        "",
        "  return { percentage: score, isComplete: score === 100, completed, missing };",
        "};"
    ]
    add_code_box(s13, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/services/profileCompletionService.js", code_st)

    set_notes(s13,
        "SPEAKER SCRIPT:\n"
        "Slide 13 explores the Student Module implementation. "
        "StudentProfile.js enforces rigorous schema bounds: CGPA must be between 0 and 10, percentages 0 to 100, and backlogs non-negative. "
        "A standout service is profileCompletionService.js, shown on the right: "
        "It evaluates weighted sections—40% for academics, 20% for skills, 20% for projects, and 20% for resume. "
        "It returns a score, a boolean isComplete flag, and arrays of completed and missing sections. "
        "This dynamic feedback is displayed on the student dashboard, motivating students to complete their credentials before placement drives begin."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 14: RECRUITER & COMPANY MODULE INTERNALS
    # ------------------------------------------------------------------------------
    s14 = prs.slides.add_slide(blank_layout)
    set_background(s14)
    add_header(s14, "SECTION 5: BUSINESS LOGIC | RECRUITER & COMPANY", "Recruiter & Corporate Partner Management",
               "Company registration lifecycle, two-tier accreditation gating, and recruiter access controls.")

    add_card(s14, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_EMERALD)
    tb_rc = s14.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_rc = tb_rc.text_frame
    tf_rc.word_wrap = True
    
    prc_t = tf_rc.paragraphs[0]
    prc_t.text = "Recruiter Operations & Company Lifecycle"
    prc_t.font.size = Pt(13)
    prc_t.font.bold = True
    prc_t.font.color.rgb = C_EMERALD

    rc_points = [
        ("Automatic Recruiter-Company Linkage", "When a recruiter creates a company via POST /api/companies, their RecruiterProfile.company field is automatically bound to the newly created company ID."),
        ("Mandatory TPO Verification Gate", "Newly registered companies default to verificationStatus: 'pending'. jobController verifies company.verificationStatus === 'verified' before allowing job creation."),
        ("Multi-Recruiter Association", "Company schema maintains an array of recruiters: [ref: User]. Multiple HR representatives from the same organization can collaborate under one corporate umbrella."),
        ("Cross-Company Access Protection", "Recruiters are restricted to their company's job postings and applications. Any attempt to inspect or modify another company's records yields a 403 Forbidden.")
    ]
    for pt_t, pt_d in rc_points:
        p1 = tf_rc.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_EMERALD
        p1.space_before = Pt(8)
        
        p2 = tf_rc.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_rc = [
        "// backend/src/controllers/jobController.js (Company Verification Check)",
        "export const createJob = async (req, res, next) => {",
        "  const recruiterId = req.user._id;",
        "  const profile = await RecruiterProfile.findOne({ user: recruiterId });",
        "",
        "  if (!profile || !profile.company) {",
        "    return res.status(400).json({",
        "      success: false,",
        "      message: 'You must register with a company before creating jobs.'",
        "    });",
        "  }",
        "",
        "  const company = await Company.findById(profile.company);",
        "  // Enforce TPO corporate verification requirement",
        "  if (company.verificationStatus !== 'verified') {",
        "    return res.status(403).json({",
        "      success: false,",
        "      message: 'Company must be verified by admin before posting jobs.'",
        "    });",
        "  }",
        "",
        "  // Proceed with job creation...",
        "};"
    ]
    add_code_box(s14, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/controllers/jobController.js", code_rc)

    set_notes(s14,
        "SPEAKER SCRIPT:\n"
        "Slide 14 covers the Recruiter and Company Module. "
        "Notice the code snippet from jobController.js on the right: "
        "Before creating a job, the system checks whether the recruiter is linked to a company, "
        "and crucially, whether company.verificationStatus is 'verified'. "
        "If an unverified recruiter tries to post a job, the API blocks them with a 403 Forbidden. "
        "This two-tier gating prevents fraudulent or blacklisted companies from interacting with our students. "
        "Once verified by the TPO, recruiters can define job descriptions, compensation, and eligibility criteria."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 15: JOB POSTING WORKFLOW
    # ------------------------------------------------------------------------------
    s15 = prs.slides.add_slide(blank_layout)
    set_background(s15)
    add_header(s15, "SECTION 5: BUSINESS LOGIC | JOB WORKFLOW", "Job Posting & Approval Lifecycle Workflow",
               "State progression model governing job creation, administrative moderation, and publishing.")

    job_steps = [
        ("1. Recruiter Creates Job", C_PRIMARY_BLUE, "Recruiter defines job title, responsibilities, compensation, openings, deadline, and eligibility criteria rules."),
        ("2. Status Initialization", C_AMBER, "Job document is saved with initial status: 'pending_approval' (or 'draft'). Recruiter cannot set status='published' directly."),
        ("3. Admin Approval Queue", C_PURPLE, "Job appears in the Admin review queue (GET /api/admin/jobs/pending). Admin audits job description, package, and deadline."),
        ("4. Admin Moderation Decision", C_EMERALD, "Admin either Approves (status becomes 'published', reviewedBy and reviewedAt recorded) or Rejects (with mandatory rejectionReason)."),
        ("5. Live Campus Publication", C_PRIMARY_BLUE, "Job becomes visible on the student public board (GET /api/jobs). Deadline must be in the future (applicationDeadline >= now)."),
        ("6. Re-Approval Security Trigger", C_ROSE, "If a recruiter updates core details of a published job, updateJob automatically reverts status back to 'pending_approval'!")
    ]

    for i, (st_name, color, st_desc) in enumerate(job_steps):
        y = Inches(1.8 + i * 0.8)
        card = add_card(s15, Inches(0.8), y, Inches(11.733), Inches(0.72), accent_color=color)
        
        tb = s15.shapes.add_textbox(Inches(1.1), y + Inches(0.08), Inches(11.2), Inches(0.55))
        tf = tb.text_frame
        tf.word_wrap = True
        
        p = tf.paragraphs[0]
        p.text = f"{st_name}  ➔  {st_desc}"
        p.font.size = Pt(10.5)
        p.font.color.rgb = C_TEXT_BODY
        
        if i < len(job_steps) - 1:
            arrow = s15.shapes.add_shape(MSO_SHAPE.DOWN_ARROW, Inches(6.45), y + Inches(0.72), Inches(0.35), Inches(0.12))
            arrow.fill.solid()
            arrow.fill.fore_color.rgb = RGBColor(148, 163, 184)
            arrow.line.fill.background()

    set_notes(s15,
        "SPEAKER SCRIPT:\n"
        "Slide 15 presents the complete Job Posting Workflow. "
        "A recruiter creates a job posting, but it is saved as 'pending_approval'. "
        "Even if a malicious recruiter passes status='published' in their HTTP body, our controller overrides it. "
        "The job enters the admin review queue. The placement officer verifies that the compensation and job roles meet college standards. "
        "Once approved, status transitions to 'published', and students can apply. "
        "Crucially, look at Step 6: what happens if a recruiter changes the criteria or CTC after approval? "
        "Our controller detects modifications to published jobs and automatically reverts them back to 'pending_approval' for re-moderation! "
        "This completely eliminates bait-and-switch tactics."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 16: STUDENT ELIGIBILITY MATCHING ENGINE (DEEP DIVE)
    # ------------------------------------------------------------------------------
    s16 = prs.slides.add_slide(blank_layout)
    set_background(s16)
    add_header(s16, "SECTION 5: BUSINESS LOGIC | MATCHING ENGINE", "Student Eligibility Matching Engine (Deep-Dive)",
               "Deterministic, multi-criteria algorithmic evaluation engine implemented in eligibilityService.js.")

    add_card(s16, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_EMERALD)
    tb_el = s16.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_el = tb_el.text_frame
    tf_el.word_wrap = True
    
    pel_t = tf_el.paragraphs[0]
    pel_t.text = "Algorithmic Rules & Evaluation Matrix"
    pel_t.font.size = Pt(13)
    pel_t.font.bold = True
    pel_t.font.color.rgb = C_EMERALD

    el_points = [
        ("1. Minimum CGPA", "actualCgpa >= requiredCgpa. Compares numeric values strictly. Handles unconfigured criteria gracefully as passing."),
        ("2. Branch Matching", "normalizedAllowed.includes(rawBranch.toUpperCase()). Case-insensitive comparison (e.g. 'cse' matches 'CSE')."),
        ("3. Backlog Constraint", "actualBacklogs <= allowedBacklogs. Ensures active backlogs do not exceed configured limits."),
        ("4. 10th & 12th Cutoffs", "actualPercentage >= requiredPercentage. Evaluates school metrics when required by elite recruiters."),
        ("5. Graduation Batch", "eligibleGraduationYears.includes(actualYear). Restricts drive to graduating batch (e.g., 2026)."),
        ("6. Incomplete Profile Handling", "Identifies specific missing criteria fields, returning status: 'incomplete_profile'."),
        ("7. Verification Indicator", "Flags provisional eligibility if academicVerificationStatus === 'unverified'.")
    ]
    for pt_t, pt_d in el_points:
        p = tf_el.add_paragraph()
        p.text = f"✔ {pt_t}: {pt_d}"
        p.font.size = Pt(9.5)
        p.font.color.rgb = C_TEXT_BODY
        p.space_before = Pt(3)

    code_el = [
        "// backend/src/services/eligibilityService.js",
        "export const evaluateEligibility = (studentProfile, job) => {",
        "  const criteria = job?.eligibilityCriteria || {};",
        "  const checks = [], missingFields = [];",
        "",
        "  if (!studentProfile) return { eligible: false, status: 'incomplete_profile' };",
        "",
        "  // 1. CGPA Check",
        "  if (criteria.minCgpa > 0) {",
        "    const passed = Number(studentProfile.cgpa) >= Number(criteria.minCgpa);",
        "    checks.push({ criterion: 'minCgpa', passed, required: criteria.minCgpa, actual: studentProfile.cgpa });",
        "  }",
        "",
        "  // 2. Branch Check (Case-Insensitive)",
        "  if (criteria.eligibleBranches?.length > 0) {",
        "    const allowed = criteria.eligibleBranches.map(b => b.toUpperCase());",
        "    const passed = allowed.includes(studentProfile.branch?.toUpperCase());",
        "    checks.push({ criterion: 'eligibleBranches', passed, required: allowed });",
        "  }",
        "",
        "  // 3. Overall Verdict: all configured checks must pass",
        "  const isEligible = checks.every(c => c.passed);",
        "  return { eligible: isEligible, status: isEligible ? 'eligible' : 'ineligible', checks };",
        "};"
    ]
    add_code_box(s16, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/services/eligibilityService.js", code_el)

    set_notes(s16,
        "SPEAKER SCRIPT:\n"
        "Slide 16 is one of the most critical slides: our Student Eligibility Matching Engine. "
        "In eligibilityService.js, we built a pure, deterministic functional service with zero side effects. "
        "It takes a studentProfile and a job, and evaluates six criteria: "
        "CGPA, branch, active backlogs, 10th percentage, 12th percentage, and graduation batch. "
        "Notice how branch comparison is handled: it normalizes strings to uppercase so that 'cse' correctly matches 'CSE'. "
        "If any required field is missing, it returns status 'incomplete_profile' and lists the exact missing fields. "
        "If a student has a 7.2 CGPA and the cutoff is 7.5, it marks that specific check as failed, gives an explanatory message, "
        "and sets overall eligible to false. This engine is tested with 22 dedicated test cases."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 17: APPLICATION MANAGEMENT LIFECYCLE
    # ------------------------------------------------------------------------------
    s17 = prs.slides.add_slide(blank_layout)
    set_background(s17)
    add_header(s17, "SECTION 5: BUSINESS LOGIC | APPLICATIONS", "Application Lifecycle & Concurrency Protection",
               "State machine transitions, historical audit tracking, and database duplicate prevention.")

    add_card(s17, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_ROSE)
    tb_ap = s17.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_ap = tb_ap.text_frame
    tf_ap.word_wrap = True
    
    pap_t = tf_ap.paragraphs[0]
    pap_t.text = "Application State Machine Mechanics"
    pap_t.font.size = Pt(13)
    pap_t.font.bold = True
    pap_t.font.color.rgb = C_ROSE

    ap_points = [
        ("Application Submission Constraints", "Checks: 1. Job is published; 2. Deadline has not passed; 3. Student profile exists; 4. evaluateEligibility().eligible === true. Rejects invalid requests with 400."),
        ("Concurrency & Duplicate Prevention", "Database-level compound unique index { student: 1, job: 1 } blocks concurrent double-clicks and race conditions, throwing MongoServerError E11000 duplicate key error."),
        ("Lifecycle Transitions", "applied ➔ under_review ➔ shortlisted ➔ selected / rejected. Recruiters cannot make arbitrary jumps (e.g. applied directly to selected is blocked)."),
        ("Audited Status History", "Every transition appends an entry to statusHistory: { previousStatus, status, changedBy, changedAt, reason }. Rejections require a non-empty feedback reason.")
    ]
    for pt_t, pt_d in ap_points:
        p1 = tf_ap.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_ROSE
        p1.space_before = Pt(8)
        
        p2 = tf_ap.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_ap = [
        "// backend/src/models/Application.js",
        "const applicationSchema = new mongoose.Schema({",
        "  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },",
        "  job: { type: mongoose.Schema.Types.ObjectId, ref: 'Job', required: true },",
        "  status: {",
        "    type: String,",
        "    enum: ['applied', 'under_review', 'shortlisted', 'selected', 'rejected', 'withdrawn'],",
        "    default: 'applied'",
        "  },",
        "  statusHistory: [{",
        "    previousStatus: String,",
        "    status: { type: String, required: true },",
        "    changedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },",
        "    changedAt: { type: Date, default: Date.now },",
        "    reason: { type: String, default: '' }",
        "  }]",
        "});",
        "",
        "// CRITICAL: Database unique constraint prevents race duplicates",
        "applicationSchema.index({ student: 1, job: 1 }, { unique: true });"
    ]
    add_code_box(s17, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/models/Application.js", code_ap)

    set_notes(s17,
        "SPEAKER SCRIPT:\n"
        "Slide 17 explains our Application Lifecycle Management. "
        "Look at the bottom line of the code snippet on the right: "
        "applicationSchema.index({ student: 1, job: 1 }, { unique: true }); "
        "This compound unique index is one of our best technical decisions. "
        "Even if a student double-clicks the apply button, or sends concurrent requests, "
        "MongoDB's storage engine enforces uniqueness and prevents duplicate records. "
        "Notice also the statusHistory array: every transition records who changed the status, "
        "the timestamp, the previous state, and the reason. "
        "This gives the placement cell and students a completely transparent audit trail of their hiring progress."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 18: NOTIFICATIONS AND MESSAGING
    # ------------------------------------------------------------------------------
    s18 = prs.slides.add_slide(blank_layout)
    set_background(s18)
    add_header(s18, "SECTION 5: BUSINESS LOGIC | MESSAGING", "Notifications & In-App Messaging Engine",
               "Event-driven notification triggers, unread counters, and application-linked communication threads.")

    add_card(s18, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_AMBER)
    tb_nm = s18.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_nm = tb_nm.text_frame
    tf_nm.word_wrap = True
    
    pnm_t = tf_nm.paragraphs[0]
    pnm_t.text = "Communication Subsystem Mechanics"
    pnm_t.font.size = Pt(13)
    pnm_t.font.bold = True
    pnm_t.font.color.rgb = C_AMBER

    nm_points = [
        ("Event-Driven Notification Generation", "notificationService.js triggers alerts automatically on: 1. Application submission (notifies recruiter); 2. Status change (notifies candidate); 3. Application withdrawal; 4. Direct chat messages."),
        ("High-Performance Compound Indexing", "Notification schema indexes { recipient: 1, isRead: 1, createdAt: -1 }, enabling instant calculation of unread notification counts."),
        ("Application-Linked Conversations", "Conversation schema enforces unique: true on application. Exactly one conversation exists per candidate-job application, preventing duplicated chat threads."),
        ("Participant Authorization Guards", "messageController.js verifies that req.user._id is present in conversation.participants before returning message history or saving new messages.")
    ]
    for pt_t, pt_d in nm_points:
        p1 = tf_nm.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_AMBER
        p1.space_before = Pt(8)
        
        p2 = tf_nm.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_nm = [
        "// backend/src/controllers/messageController.js",
        "export const sendMessage = async (req, res, next) => {",
        "  const { conversationId, content } = req.body;",
        "  const senderId = req.user._id;",
        "",
        "  const conversation = await Conversation.findById(conversationId);",
        "  if (!conversation) return res.status(404).json({ message: 'Not found' });",
        "",
        "  // Access Control: sender must be an authorized participant",
        "  const isParticipant = conversation.participants.some(p => p.equals(senderId));",
        "  if (!isParticipant) {",
        "    return res.status(403).json({ message: 'Forbidden: Not a chat participant' });",
        "  }",
        "",
        "  const recipientId = conversation.participants.find(p => !p.equals(senderId));",
        "  const message = await Message.create({",
        "    conversation: conversationId, sender: senderId, recipient: recipientId, content",
        "  });",
        "",
        "  // Update conversation lastMessage snapshot",
        "  conversation.lastMessage = { text: content, sender: senderId, sentAt: new Date() };",
        "  await conversation.save();",
        "  return res.status(201).json({ success: true, message });",
        "};"
    ]
    add_code_box(s18, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/controllers/messageController.js", code_nm)

    set_notes(s18,
        "SPEAKER SCRIPT:\n"
        "Slide 18 details our Notifications and In-App Messaging engine. "
        "Notifications are event-driven: when an application is submitted or shortlisted, notificationService triggers an alert. "
        "For direct messaging, we tied conversations directly to job applications via an application unique index. "
        "As you can see in messageController.js on the right, "
        "before a message can be viewed or sent, the controller validates that req.user._id is in conversation.participants. "
        "An unauthorized student or recruiter from another company cannot read or inject messages into other people's chats. "
        "The conversation automatically updates its lastMessage snapshot for instant sidebar previews."
    )

    # ==============================================================================
    # SECTION 6: ADMIN AND ANALYTICS
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 19: ADMIN DASHBOARD & GOVERNANCE QUEUE
    # ------------------------------------------------------------------------------
    s19 = prs.slides.add_slide(blank_layout)
    set_background(s19)
    add_header(s19, "SECTION 6: ADMIN & ANALYTICS | GOVERNANCE", "Admin Governance, Verification & Moderation Queues",
               "Administrative controls for student academic verification, company vetting, and job approval.")

    add_card(s19, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_PURPLE)
    tb_ad = s19.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_ad = tb_ad.text_frame
    tf_ad.word_wrap = True
    
    pad_t = tf_ad.paragraphs[0]
    pad_t.text = "Institutional Governance Controls"
    pad_t.font.size = Pt(13)
    pad_t.font.bold = True
    pad_t.font.color.rgb = C_PURPLE

    ad_points = [
        ("Student Academic Verification", "Admins inspect student grade sheets, marks, and backlogs against university records via PATCH /api/admin/students/:id/verify. Updates status and appends audit record."),
        ("Corporate Partner Accreditation", "Admins review corporate website, reputation, and scale via PATCH /api/admin/companies/:id/verify. Rejections require a documented audit reason."),
        ("Job Posting Moderation Queue", "Audit recruiter compensation packages, CTC/stipend, roles, and deadlines before publishing. Unverified companies are prevented from having jobs approved."),
        ("User Account Activation Control", "Admins can toggle isActive boolean on users. Inactive accounts are blocked on login and rejected on token middleware with 403 Forbidden.")
    ]
    for pt_t, pt_d in ad_points:
        p1 = tf_ad.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_PURPLE
        p1.space_before = Pt(8)
        
        p2 = tf_ad.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_ad = [
        "// backend/src/controllers/adminController.js (Academic Verification)",
        "export const verifyStudentAcademicProfile = async (req, res, next) => {",
        "  const { id } = req.params;",
        "  const { status, reason } = req.body;",
        "  const adminId = req.user._id;",
        "",
        "  const studentProfile = await StudentProfile.findById(id);",
        "  if (!studentProfile) return res.status(404).json({ message: 'Profile not found' });",
        "",
        "  studentProfile.academicVerificationStatus = status;",
        "  studentProfile.verifiedBy = adminId;",
        "  studentProfile.verifiedAt = new Date();",
        "  studentProfile.verificationNotes = reason || '';",
        "",
        "  // Append to permanent historical audit trail",
        "  studentProfile.academicVerificationHistory.push({",
        "    status, decidedBy: adminId, reason: reason || '', decidedAt: new Date()",
        "  });",
        "",
        "  await studentProfile.save();",
        "  return res.status(200).json({ success: true, student: studentProfile });",
        "};"
    ]
    add_code_box(s19, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/controllers/adminController.js", code_ad)

    set_notes(s19,
        "SPEAKER SCRIPT:\n"
        "Slide 19 focuses on Admin Governance. "
        "The Placement Cell has three moderation queues: students, companies, and jobs. "
        "In adminController.js, shown on the right, the verifyStudentAcademicProfile endpoint allows the TPO to review student grade sheets. "
        "When an admin marks a profile as 'verified', the system records the admin ID, the timestamp, and appends an entry to academicVerificationHistory. "
        "Similarly, companies must be accredited before posting jobs, and job postings are audited for fair compensation benchmarks. "
        "This maintains the integrity and reputation of the institution's placement drives."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 20: PLACEMENT ANALYTICS & CSV REPORTING
    # ------------------------------------------------------------------------------
    s20 = prs.slides.add_slide(blank_layout)
    set_background(s20)
    add_header(s20, "SECTION 6: ADMIN & ANALYTICS | REPORTING", "Placement Analytics & Secure CSV Reporting",
               "Aggregation pipelines, zero-double-counting metrics, and formula-injection-safe reporting.")

    add_card(s20, Inches(0.8), Inches(1.8), Inches(5.75), Inches(5.0), accent_color=C_EMERALD)
    tb_an = s20.shapes.add_textbox(Inches(1.05), Inches(2.05), Inches(5.25), Inches(4.5))
    tf_an = tb_an.text_frame
    tf_an.word_wrap = True
    
    pan_t = tf_an.paragraphs[0]
    pan_t.text = "Analytics Aggregation & CSV Generation"
    pan_t.font.size = Pt(13)
    pan_t.font.bold = True
    pan_t.font.color.rgb = C_EMERALD

    an_points = [
        ("MongoDB Aggregation Pipelines", "Uses $group, $match, and $facet to calculate live platform counts, status breakdowns, and branch placement distributions in a single round-trip."),
        ("Unique Placed Student Calculation", "Avoids double-counting candidates who receive multiple job offers by grouping by $student: Application.aggregate([{ $match: { status: 'selected' } }, { $group: { _id: '$student' } }])."),
        ("Spreadsheet Formula Injection Defense", "sanitizeCsvCell() checks if values begin with '=', '+', '-', '@', '\\t', or '\\r', prefixing them with an apostrophe (') and escaping double quotes per RFC 4180."),
        ("Compliance-Ready Output", "Exports student rosters, company lists, and application histories ready for NAAC and NBA accreditation audits.")
    ]
    for pt_t, pt_d in an_points:
        p1 = tf_an.add_paragraph()
        p1.text = f"✔ {pt_t}"
        p1.font.size = Pt(11)
        p1.font.bold = True
        p1.font.color.rgb = C_EMERALD
        p1.space_before = Pt(8)
        
        p2 = tf_an.add_paragraph()
        p2.text = f"   {pt_d}"
        p2.font.size = Pt(9.5)
        p2.font.color.rgb = C_TEXT_BODY
        p2.space_before = Pt(1)

    code_an = [
        "// backend/src/controllers/adminController.js (Formula Injection Mitigation)",
        "const sanitizeCsvCell = (value) => {",
        "  if (value === null || value === undefined) return '\"\"';",
        "  let str = String(value).trim();",
        "",
        "  // Defend against CSV injection if cell starts with =, +, -, @, \\t, or \\r",
        "  if (/^[=+\\-@\\t\\r]/.test(str)) {",
        "    str = `'${str}`;",
        "  }",
        "",
        "  // Escape embedded double quotes per RFC 4180",
        "  str = str.replace(/\"/g, '\"\"');",
        "  return `\"${str}\"`;",
        "};",
        "",
        "// Aggregation: Unique Selected Students (No Double Counting)",
        "const uniqueSelected = await Application.aggregate([",
        "  { $match: { status: 'selected' } },",
        "  { $group: { _id: '$student' } },",
        "  { $count: 'count' }",
        "]);"
    ]
    add_code_box(s20, Inches(6.75), Inches(1.8), Inches(5.75), Inches(5.0), "backend/src/controllers/adminController.js", code_an)

    set_notes(s20,
        "SPEAKER SCRIPT:\n"
        "Slide 20 explains our Analytics and CSV Reporting engine. "
        "A common technical mistake in placement systems is double-counting placed students: "
        "if an exceptional student gets offers from Google, Amazon, and Microsoft, simple counts say '3 placed', skewing the placement rate. "
        "In adminController.js, we use MongoDB's aggregation framework, shown on the right: "
        "it matches status 'selected' and groups by $student before counting, ensuring each placed student is counted exactly once! "
        "Furthermore, notice sanitizeCsvCell: if a student puts '=CMD|...' in their name, Excel would execute it as a formula. "
        "Our sanitizer detects leading arithmetic or command symbols and prefixes them with an apostrophe, ensuring safe CSV exports."
    )

    # ==============================================================================
    # SECTION 7: TESTING AND TECHNICAL DECISIONS
    # ==============================================================================

    # ------------------------------------------------------------------------------
    # SLIDE 21: TESTING STRATEGY & VERIFICATION
    # ------------------------------------------------------------------------------
    s21 = prs.slides.add_slide(blank_layout)
    set_background(s21)
    add_header(s21, "SECTION 7: TESTING & ARCHITECTURE | VERIFICATION", "Automated Testing Strategy & Verification Results",
               "10 comprehensive integration test suites verifying 235 passing automated test assertions.")

    test_suites = [
        ("Phase 2: Auth & RBAC", "13 / 13 Passed", C_PRIMARY_BLUE, "Registration, login, password comparison, role enforcement, inactive account blocks, logout."),
        ("Phase 3: Student Profiles", "10 / 10 Passed", C_EMERALD, "Profile creation, updates, completion percentage calculation, range boundary validation."),
        ("Phase 4: Recruiter & Company", "15 / 15 Passed", C_PURPLE, "Company creation, pending state, admin approval, recruiter linkage, self-verification blocks."),
        ("Phase 5: Job Management", "29 / 29 Passed", C_AMBER, "Job posting, approval gating, criteria validation, public query filtering, re-approval trigger."),
        ("Phase 6: Eligibility Engine", "22 / 22 Passed", C_EMERALD, "CGPA, branch, backlog, 10th/12th checks, incomplete profile guards, provisional indicators."),
        ("Phase 7: Student Applications", "24 / 24 Passed", C_ROSE, "1-click apply, eligibility enforcement, compound unique index duplicate blocks, withdrawal."),
        ("Phase 8: Candidate Decisions", "22 / 22 Passed", C_PRIMARY_BLUE, "Status transitions (under_review, shortlisted, selected), mandatory rejection reasons, history."),
        ("Phase 9: Notifications & Chat", "28 / 28 Passed", C_PURPLE, "Event-driven alerts, unread counts, application-linked conversations, participant auth."),
        ("Phase 10: Admin & Analytics", "31 / 31 Passed", C_AMBER, "KPI metrics, unique student counts, academic verification queue, CSV injection sanitization."),
        ("Phase 11: E2E Workflows & Security", "41 / 41 Passed", C_CYAN, "Full multi-persona E2E flows, IDOR defense, malformed JSON handling, HttpOnly cookie checks.")
    ]

    for i, (suite_name, count_str, color, desc) in enumerate(test_suites):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 1.02)
        
        card = add_card(s21, x, y, Inches(5.75), Inches(0.88), accent_color=color)
        tb = s21.shapes.add_textbox(x + Inches(0.2), y + Inches(0.1), Inches(5.35), Inches(0.7))
        tf = tb.text_frame
        tf.word_wrap = True
        
        p = tf.paragraphs[0]
        p.text = f"{suite_name}  —  "
        p.font.size = Pt(11)
        p.font.bold = True
        p.font.color.rgb = color
        
        # Add badge text
        run = p.add_run()
        run.text = f"[{count_str}]"
        run.font.bold = True
        run.font.color.rgb = C_EMERALD
        
        pd = tf.add_paragraph()
        pd.text = desc
        pd.font.size = Pt(9)
        pd.font.color.rgb = C_TEXT_BODY
        pd.space_before = Pt(2)

    set_notes(s21,
        "SPEAKER SCRIPT:\n"
        "Slide 21 presents our automated testing strategy. "
        "We did not rely on manual testing or postman clicks alone. "
        "The repository contains 10 comprehensive automated test suites covering Phases 2 through 11. "
        "Every single test suite connects to an active database server, creates test documents, asserts HTTP status codes and payloads, "
        "and tears down test data cleanly. "
        "All 235 tests pass with zero failures: from authentication and student profiles, to recruiter company verification, "
        "job approval state machines, eligibility edge cases, compound index race condition prevention, and E2E security audits."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 22: CHALLENGES AND SOLUTIONS
    # ------------------------------------------------------------------------------
    s22 = prs.slides.add_slide(blank_layout)
    set_background(s22)
    add_header(s22, "SECTION 7: TESTING & ARCHITECTURE | CHALLENGES", "Engineering Challenges & Implemented Technical Solutions",
               "Genuine technical difficulties encountered during development and their architectural resolutions.")

    challenges = [
        ("Challenge 1: Race Conditions & Double Submissions", C_ROSE, "Database Concurrency", [
            "Problem: Rapid double-clicking on the frontend could result in multiple duplicate application records.",
            "Solution: Implemented a compound unique index { student: 1, job: 1 } at the MongoDB engine level, throwing E11000 duplicate key error and returning 409 Conflict gracefully."
        ]),
        ("Challenge 2: Multi-Criteria Dynamic Eligibility", C_EMERALD, "Functional Engine", [
            "Problem: Evaluating 6 distinct criteria with varying data types (arrays, numbers) and case sensitivity without coupling to HTTP transport.",
            "Solution: Designed eligibilityService.js as an isolated, pure functional evaluator with string normalization and structured check results."
        ]),
        ("Challenge 3: Bait-and-Switch in Job Postings", C_AMBER, "Tamper Resistance", [
            "Problem: Recruiters could get a job approved by TPO, and subsequently alter the package or criteria secretly.",
            "Solution: updateJob controller detects modifications to published jobs and automatically reverts status back to 'pending_approval' for re-moderation."
        ]),
        ("Challenge 4: Accurately Counting Placed Students", C_PRIMARY_BLUE, "Aggregation Analytics", [
            "Problem: High-performing candidates with multiple job offers distorted placement percentage calculations.",
            "Solution: Designed a MongoDB aggregation pipeline utilizing $match: { status: 'selected' } followed by $group: { _id: '$student' } to calculate unique placements."
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(challenges):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s22, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        tb = s22.shapes.add_textbox(x + Inches(0.2), y + Inches(0.18), Inches(5.35), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        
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
        
        for b in bullets:
            pb = tf.add_paragraph()
            pb.text = f"• {b}"
            pb.font.size = Pt(9.5)
            pb.font.color.rgb = C_TEXT_BODY
            pb.space_before = Pt(4)

    set_notes(s22,
        "SPEAKER SCRIPT:\n"
        "Slide 22 addresses genuine engineering challenges we overcame during implementation. "
        "Challenge 1 was concurrency: if a student double-clicks 'Apply', how do you stop duplicate applications? "
        "We solved this at the database level using a compound unique index on student and job. "
        "Challenge 2 was dynamic eligibility: we designed an isolated functional service with string normalization. "
        "Challenge 3 was preventing bait-and-switch: if a recruiter modifies a published job, our controller automatically reverts it to pending approval. "
        "And Challenge 4 was analytics accuracy: we used MongoDB aggregation pipelines to group by student, ensuring students with multiple offers are counted once."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 23: TECHNICAL DIFFERENTIATORS
    # ------------------------------------------------------------------------------
    s23 = prs.slides.add_slide(blank_layout)
    set_background(s23)
    add_header(s23, "SECTION 7: TESTING & ARCHITECTURE | DIFFERENTIATORS", "What Makes PlaceMate Technically Unique?",
               "Architectural design choices that elevate PlaceMate above standard academic implementations.")

    diff_tech = [
        ("Deterministic Reusable Service", C_PRIMARY_BLUE, "Algorithmic Purity",
         "eligibilityService is decoupled from Express req/res objects. It can be invoked across job listings, individual detail checks, application creation, and background cron jobs without modification."),
        ("Multi-Tier State Machine", C_EMERALD, "State Enforcement",
         "Applications and job postings follow formal deterministic state machine transitions with mandatory transition guards, timestamps, and feedback reasons."),
        ("Native Concurrency Safeguards", C_PURPLE, "Database Engineering",
         "18+ specialized indexes in MongoDB, including unique compound indexes on { student: 1, job: 1 } and { application: 1 }, offload concurrency protection to the database engine."),
        ("Enterprise Cookie Security", C_AMBER, "Stateless Hardening",
         "Avoids insecure localStorage token storage. Implements HttpOnly SameSite cookies with automated environment toggles (secure: isProd, sameSite: isProd ? 'none' : 'lax')."),
        ("Dual-Direction Verification Gate", C_ROSE, "Institutional Trust",
         "Students cannot self-verify academic records; recruiters cannot post jobs without corporate accreditation. Preserves institutional reputation on both sides."),
        ("Context-Aware Threaded Chat", C_CYAN, "Domain-Linked Messaging",
         "Messaging conversations are not generic buddy lists; they are uniquely bound to specific job applications, ensuring all applicant-recruiter chats maintain recruitment context.")
    ]

    for i, (title, color, tag, desc) in enumerate(diff_tech):
        row = i // 3
        col = i % 3
        x = Inches(0.8 + col * 3.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s23, x, y, Inches(3.75), Inches(2.35), accent_color=color)
        tb = s23.shapes.add_textbox(x + Inches(0.2), y + Inches(0.18), Inches(3.35), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        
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
        pd.font.size = Pt(9.5)
        pd.font.color.rgb = C_TEXT_BODY
        pd.space_before = Pt(6)

    set_notes(s23,
        "SPEAKER SCRIPT:\n"
        "Slide 23 summarizes our technical differentiators. "
        "What makes PlaceMate an advanced engineering project? "
        "1. Our eligibility engine is built as an independent functional service. "
        "2. The multi-tier state machine strictly governs valid transitions. "
        "3. Concurrency is handled natively by MongoDB indexes rather than fragile application-level mutexes. "
        "4. Token storage uses HttpOnly SameSite cookies, neutralizing XSS vulnerabilities. "
        "5. Dual verification ensures neither students nor recruiters can abuse the platform. "
        "6. In-app chat is linked to specific job applications, keeping candidate conversations structured and auditable."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 24: FUTURE IMPROVEMENTS & ROADMAP
    # ------------------------------------------------------------------------------
    s24 = prs.slides.add_slide(blank_layout)
    set_background(s24)
    add_header(s24, "SECTION 7: TESTING & ARCHITECTURE | ROADMAP", "Future Improvements & Engineering Roadmap",
               "Planned technical enhancements for subsequent releases (Clearly labeled as future scope).")

    future_tech = [
        ("1. AI Resume Parsing & ATS Scoring", C_PRIMARY_BLUE, "PLANNED ENHANCEMENT", [
            "Integrate Python FastAPI microservice utilizing spaCy / pdfplumber to parse PDF resumes.",
            "Extract technical skills, work history, and calculate cosine similarity scores against job descriptions.",
            "Provide students with immediate ATS optimization tips prior to submitting applications."
        ]),
        ("2. Real-Time WebSockets & Push Notifications", C_EMERALD, "PLANNED ENHANCEMENT", [
            "Upgrade current HTTP polling architecture to Socket.io WebSockets for sub-second chat delivery.",
            "Integrate Firebase Cloud Messaging (FCM) to trigger native browser and OS push notifications.",
            "Connect Twilio / SendGrid APIs for automated SMS and email reminders for interview shortlists."
        ]),
        ("3. Dedicated Cross-Platform Mobile Application", C_PURPLE, "PLANNED ENHANCEMENT", [
            "Build native iOS and Android mobile applications using React Native / Expo.",
            "Reuse the existing Express RESTful API with biometrics (FaceID / Fingerprint) session persistence.",
            "Offline caching of applied jobs and interview schedules via SQLite / MMKV storage."
        ]),
        ("4. Machine Learning Predictive Placement Analytics", C_AMBER, "PLANNED ENHANCEMENT", [
            "Train random forest classification models on historical student placement datasets.",
            "Forecast student placement probability and identify students at risk of missing cutoffs early.",
            "Generate institutional curriculum recommendations based on recurring corporate skill deficits."
        ])
    ]

    for i, (title, color, tag, bullets) in enumerate(future_tech):
        row = i // 2
        col = i % 2
        x = Inches(0.8 + col * 5.95)
        y = Inches(1.8 + row * 2.55)
        
        add_card(s24, x, y, Inches(5.75), Inches(2.35), accent_color=color)
        tb = s24.shapes.add_textbox(x + Inches(0.2), y + Inches(0.18), Inches(5.35), Inches(2.0))
        tf = tb.text_frame
        tf.word_wrap = True
        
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
            pb.font.size = Pt(9.5)
            pb.font.color.rgb = C_TEXT_BODY
            pb.space_before = Pt(4)

    set_notes(s24,
        "SPEAKER SCRIPT:\n"
        "Slide 24 outlines our technical roadmap. We want to be completely clear: "
        "these are planned future enhancements following our successful core delivery: "
        "First, AI-based resume parsing using NLP microservices to calculate ATS compatibility scores. "
        "Second, upgrading our notification polling to WebSockets with Socket.io and Twilio/SendGrid for real-time push. "
        "Third, developing a React Native cross-platform mobile app reusing our authenticated REST endpoints. "
        "Fourth, implementing machine learning models to forecast student placement probability and recommend targeted training workshops."
    )

    # ------------------------------------------------------------------------------
    # SLIDE 25: CONCLUSION & TECHNICAL VIVA PREPARATION
    # ------------------------------------------------------------------------------
    s25 = prs.slides.add_slide(blank_layout)
    set_background(s25, C_BG_DARK)

    # Glow Box
    glow25 = s25.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.8), Inches(11.733), Inches(5.9))
    glow25.fill.solid()
    glow25.fill.fore_color.rgb = RGBColor(30, 41, 59)
    glow25.line.color.rgb = RGBColor(51, 65, 85)
    glow25.line.width = Pt(1.5)

    # Title & Subtitle
    tb_c25 = s25.shapes.add_textbox(Inches(1.2), Inches(1.1), Inches(10.9), Inches(1.2))
    tf_c25 = tb_c25.text_frame
    tf_c25.word_wrap = True
    
    p_ct25 = tf_c25.paragraphs[0]
    p_ct25.text = "Technical Summary & Viva Defense Readiness"
    p_ct25.font.size = Pt(26)
    p_ct25.font.bold = True
    p_ct25.font.color.rgb = C_TEXT_WHITE
    
    p_cs25 = tf_c25.add_paragraph()
    p_cs25.text = "PlaceMate delivers a fully engineered, audited, and production-tested MERN architecture certified ready for deployment."
    p_cs25.font.size = Pt(13)
    p_cs25.font.color.rgb = RGBColor(148, 163, 184)
    p_cs25.space_before = Pt(4)

    # 3 Summary Cards
    c25_cards = [
        ("Architecture Integrity", RGBColor(96, 165, 250), [
            "Strict MVC + Service pattern separating routing, validation, business logic, and database persistence.",
            "Robust 18+ index database strategy with native compound unique index concurrency defense.",
            "OWASP hardened: HttpOnly cookies, bcrypt hashing, rate limiting, and CSV formula sanitization."
        ]),
        ("Verification & Testing", RGBColor(52, 211, 153), [
            "235 / 235 automated tests executing across 10 discrete test suites with a 100% pass rate.",
            "Sub-second frontend production build (428ms) with Vite 8 and responsive Tailwind CSS 4.",
            "Comprehensive error handling pipeline suppressing production stack traces and preventing leakage."
        ]),
        ("Demonstration Readiness", RGBColor(192, 132, 252), [
            "Live multi-persona demonstration ready covering Student, Recruiter, and Admin portals.",
            "Prepared to walk through actual source code, database queries, and algorithmic edge cases.",
            "Open for code inspection, architectural questions, and viva examination."
        ])
    ]

    for i, (title, color, bullets) in enumerate(c25_cards):
        x = Inches(1.2 + i * 3.7)
        card = s25.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, Inches(2.4), Inches(3.5), Inches(3.2))
        card.fill.solid()
        card.fill.fore_color.rgb = RGBColor(15, 23, 42)
        card.line.color.rgb = color
        card.line.width = Pt(1.5)
        
        tb_card = s25.shapes.add_textbox(x + Inches(0.2), Inches(2.6), Inches(3.1), Inches(2.8))
        tf_card = tb_card.text_frame
        tf_card.word_wrap = True
        
        p = tf_card.paragraphs[0]
        p.text = title
        p.font.size = Pt(14)
        p.font.bold = True
        p.font.color.rgb = color
        
        for b in bullets:
            pb = tf_card.add_paragraph()
            pb.text = f"✔ {b}"
            pb.font.size = Pt(10)
            pb.font.color.rgb = RGBColor(226, 232, 240)
            pb.space_before = Pt(6)

    # Bottom Banner
    banner25 = s25.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(1.2), Inches(5.8), Inches(10.9), Inches(0.65))
    banner25.fill.solid()
    banner25.fill.fore_color.rgb = C_PRIMARY_BLUE
    banner25.line.fill.background()
    tf_b25 = banner25.text_frame
    pb25 = tf_b25.paragraphs[0]
    pb25.text = "Thank You! We Welcome Codebase Inspection, Architectural Questions & Live Demonstration."
    pb25.font.size = Pt(12.5)
    pb25.font.bold = True
    pb25.font.color.rgb = C_TEXT_WHITE
    pb25.alignment = PP_ALIGN.CENTER

    set_notes(s25,
        "SPEAKER SCRIPT:\n"
        "In conclusion, PlaceMate is not merely a prototype; it is an enterprise-grade, fully verified software engineering project. "
        "We have implemented clear separation of concerns, deterministic algorithms, database-enforced concurrency protection, "
        "and multi-tenant role authorization, verified across 235 automated tests with zero failures. "
        "Thank you to our guide and the evaluation panel for your time and guidance. "
        "We are now fully prepared for your technical viva questions, codebase walkthrough, and our live multi-persona demonstration!"
    )

    # Save presentation
    output_path = r"C:\Users\mohammad saif\.gemini\antigravity\scratch\placemate\PlaceMate_Technical_Architecture_Presentation.pptx"
    prs.save(output_path)
    print(f"Technical presentation saved successfully at: {output_path}")
    print(f"Total slides generated: {len(prs.slides)}")

if __name__ == '__main__':
    create_technical_presentation()
