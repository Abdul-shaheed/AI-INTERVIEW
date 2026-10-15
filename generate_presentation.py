import os
import sys
import pptx
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.shapes import MSO_SHAPE

# 16:9 Widescreen dimensions
SLIDE_WIDTH = Inches(13.333)
SLIDE_HEIGHT = Inches(7.5)

# Color Palette: Modern Executive Dark Tech Theme
BG_COLOR = RGBColor(0x0F, 0x17, 0x2A)        # #0F172A Deep Navy Slate
CARD_BG = RGBColor(0x1E, 0x29, 0x3B)         # #1E293B Slate Surface
CARD_BORDER = RGBColor(0x33, 0x41, 0x55)     # #334155 Slate Border
ACCENT_BLUE = RGBColor(0x38, 0xBD, 0xF8)     # #38BDF8 Sky Cyan
ACCENT_PURPLE = RGBColor(0x8B, 0x5C, 0xF6)   # #8B5CF6 Violet
ACCENT_GREEN = RGBColor(0x10, 0xB9, 0x81)    # #10B981 Emerald
ACCENT_RED = RGBColor(0xEF, 0x44, 0x44)      # #EF4444 Rose Red
ACCENT_AMBER = RGBColor(0xF5, 0x9E, 0x0B)    # #F59E0B Amber
TEXT_WHITE = RGBColor(0xF8, 0xFA, 0xFC)      # #F8FAFC Pure Light
TEXT_MUTED = RGBColor(0x94, 0xA3, 0xB8)      # #94A3B8 Secondary Text
TEXT_DARK = RGBColor(0x0F, 0x17, 0x2A)

def set_slide_background(slide):
    """Fills slide background with sleek dark slate."""
    bg = slide.background
    fill = bg.fill
    fill.solid()
    fill.fore_color.rgb = BG_COLOR

def add_header(slide, title_text, category_badge="CSE V SEMESTER PROJECT"):
    """Adds a standardized top header banner."""
    # Category Pill
    badge_box = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.8), Inches(0.4), Inches(2.8), Inches(0.32))
    badge_box.fill.solid()
    badge_box.fill.fore_color.rgb = CARD_BG
    badge_box.line.color.rgb = ACCENT_BLUE
    badge_box.line.width = Pt(1)
    tf_b = badge_box.text_frame
    tf_b.word_wrap = True
    p_b = tf_b.paragraphs[0]
    p_b.alignment = PP_ALIGN.CENTER
    r_b = p_b.add_run()
    r_b.text = category_badge
    r_b.font.name = "Arial"
    r_b.font.size = Pt(9)
    r_b.font.bold = True
    r_b.font.color.rgb = ACCENT_BLUE

    # Title
    title_box = slide.shapes.add_textbox(Inches(0.8), Inches(0.75), Inches(11.7), Inches(0.7))
    tf = title_box.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.LEFT
    run = p.add_run()
    run.text = title_text
    run.font.name = "Arial"
    run.font.size = Pt(22)
    run.font.bold = True
    run.font.color.rgb = TEXT_WHITE

    # Underline Accent
    line = slide.shapes.add_shape(MSO_SHAPE.RECTANGLE, Inches(0.8), Inches(1.48), Inches(11.7), Inches(0.02))
    line.fill.solid()
    line.fill.fore_color.rgb = CARD_BORDER
    line.line.color.rgb = CARD_BORDER

def add_card(slide, x, y, w, h, title="", subtitle="", border_color=CARD_BORDER, fill_color=CARD_BG):
    """Draws a modern rounded glassmorphic card container."""
    card = slide.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h)
    card.fill.solid()
    card.fill.fore_color.rgb = fill_color
    card.line.color.rgb = border_color
    card.line.width = Pt(1.2)
    
    if title:
        tb = slide.shapes.add_textbox(x + Inches(0.2), y + Inches(0.15), w - Inches(0.4), Inches(0.4))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = title
        r.font.name = "Arial"
        r.font.size = Pt(13)
        r.font.bold = True
        r.font.color.rgb = TEXT_WHITE

    if subtitle:
        tb_sub = slide.shapes.add_textbox(x + Inches(0.2), y + Inches(0.45), w - Inches(0.4), Inches(0.3))
        tf_sub = tb_sub.text_frame
        tf_sub.word_wrap = True
        p_sub = tf_sub.paragraphs[0]
        r_sub = p_sub.add_run()
        r_sub.text = subtitle
        r_sub.font.name = "Arial"
        r_sub.font.size = Pt(9.5)
        r_sub.font.italic = True
        r_sub.font.color.rgb = ACCENT_BLUE

    return card

def add_speaker_notes(slide, notes_text):
    """Attaches complete speaker notes to the slide."""
    notes_slide = slide.notes_slide
    text_frame = notes_slide.notes_text_frame
    text_frame.text = notes_text

def build_presentation(output_path="project_submission/AI_Interview_Mock_Test_Presentation.pptx"):
    prs = Presentation()
    prs.slide_width = SLIDE_WIDTH
    prs.slide_height = SLIDE_HEIGHT
    blank_layout = prs.slide_layouts[6] # Blank slide

    # =========================================================================
    # SLIDE 1: TITLE SLIDE
    # =========================================================================
    slide1 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide1)

    # Decorative background glows / card
    card_title = add_card(slide1, Inches(0.8), Inches(0.7), Inches(11.733), Inches(6.1), border_color=ACCENT_BLUE)

    # College Name
    tb_c = slide1.shapes.add_textbox(Inches(1.2), Inches(0.95), Inches(10.9), Inches(0.5))
    p_c = tb_c.text_frame.paragraphs[0]
    p_c.alignment = PP_ALIGN.CENTER
    r_c = p_c.add_run()
    r_c.text = "KVG COLLEGE OF ENGINEERING, SULLIA"
    r_c.font.name = "Arial"
    r_c.font.size = Pt(17)
    r_c.font.bold = True
    r_c.font.color.rgb = ACCENT_BLUE

    tb_d = slide1.shapes.add_textbox(Inches(1.2), Inches(1.35), Inches(10.9), Inches(0.4))
    p_d = tb_d.text_frame.paragraphs[0]
    p_d.alignment = PP_ALIGN.CENTER
    r_d = p_d.add_run()
    r_d.text = "DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING"
    r_d.font.name = "Arial"
    r_d.font.size = Pt(12)
    r_d.font.bold = True
    r_d.font.color.rgb = TEXT_WHITE

    tb_sub = slide1.shapes.add_textbox(Inches(1.2), Inches(1.68), Inches(10.9), Inches(0.35))
    p_sub = tb_sub.text_frame.paragraphs[0]
    p_sub.alignment = PP_ALIGN.CENTER
    r_sub = p_sub.add_run()
    r_sub.text = "Kurunjibag, Sullia, D.K., Karnataka – 574 327 | Affiliated to VTU Belagavi"
    r_sub.font.name = "Arial"
    r_sub.font.size = Pt(9.5)
    r_sub.font.color.rgb = TEXT_MUTED

    # Project Title Badge
    tb_badge = slide1.shapes.add_textbox(Inches(1.2), Inches(2.25), Inches(10.9), Inches(0.4))
    p_b = tb_badge.text_frame.paragraphs[0]
    p_b.alignment = PP_ALIGN.CENTER
    r_b = p_b.add_run()
    r_b.text = "V SEMESTER B.E. MINI PROJECT PRESENTATION (ACADEMIC YEAR 2026–2027)"
    r_b.font.name = "Arial"
    r_b.font.size = Pt(10.5)
    r_b.font.bold = True
    r_b.font.color.rgb = ACCENT_AMBER

    # Big Title Box
    title_box = slide1.shapes.add_textbox(Inches(1.2), Inches(2.65), Inches(10.9), Inches(1.2))
    p_t = title_box.text_frame.paragraphs[0]
    p_t.alignment = PP_ALIGN.CENTER
    r_t = p_t.add_run()
    r_t.text = "AI-Powered Interview Mock Test\nand Preparation Platform"
    r_t.font.name = "Arial"
    r_t.font.size = Pt(28)
    r_t.font.bold = True
    r_t.font.color.rgb = TEXT_WHITE

    # Two detail cards at bottom: Left for Students, Right for Guide
    card_stu = add_card(slide1, Inches(1.2), Inches(4.2), Inches(5.3), Inches(2.2), 
                        title="PRESENTED BY:", border_color=CARD_BORDER)
    tb_st = slide1.shapes.add_textbox(Inches(1.4), Inches(4.7), Inches(4.9), Inches(1.6))
    tf_st = tb_st.text_frame
    tf_st.word_wrap = True
    p1 = tf_st.paragraphs[0]
    p1.add_run().text = "• [INSERT STUDENT NAME 1]  (USN: [INSERT USN 1])\n"
    p1.add_run().text = "• [INSERT STUDENT NAME 2]  (USN: [INSERT USN 2])\n"
    p1.add_run().text = "• [INSERT STUDENT NAME 3]  (USN: [INSERT USN 3])\n"
    p1.add_run().text = "• [INSERT STUDENT NAME 4]  (USN: [INSERT USN 4])\n"
    p1.add_run().text = "Class: V Semester, Section A | CSE Department"
    for r in p1.runs:
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE if "[" not in r.text else ACCENT_AMBER

    card_gd = add_card(slide1, Inches(6.8), Inches(4.2), Inches(5.3), Inches(2.2), 
                       title="UNDER THE GUIDANCE OF:", border_color=CARD_BORDER)
    tb_g = slide1.shapes.add_textbox(Inches(7.0), Inches(4.7), Inches(4.9), Inches(1.6))
    tf_g = tb_g.text_frame
    tf_g.word_wrap = True
    pg = tf_g.paragraphs[0]
    pg.add_run().text = "Project Guide:\n"
    pg.add_run().text = "[INSERT GUIDE NAME, DESIGNATION]\n\n"
    pg.add_run().text = "Department of Computer Science and Engineering\n"
    pg.add_run().text = "KVG College of Engineering, Sullia"
    for r in pg.runs:
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE if "[" not in r.text else ACCENT_AMBER

    add_speaker_notes(slide1, 
        "Good morning respected evaluators, project coordinators, and faculty members. "
        "Welcome to our V Semester Computer Science and Engineering mini-project presentation. "
        "Our project is titled 'AI-Powered Interview Mock Test and Preparation Platform'. "
        "This platform is developed to address the acute interview readiness gap faced by engineering undergraduates "
        "when preparing for campus placement drives and technical software engineering interviews. "
        "I am presenting this project on behalf of our team under the Department of Computer Science & Engineering at KVG College of Engineering."
    )

    # =========================================================================
    # SLIDE 2: INTRODUCTION
    # =========================================================================
    slide2 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide2)
    add_header(slide2, "1. INTRODUCTION & BACKGROUND")

    # 3 Cards Layout: What is it, Why is it needed, Target Beneficiaries
    card_w = add_card(slide2, Inches(0.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                      title="What is the Platform?", subtitle="Intelligent In-Browser Mock Simulation")
    tb = slide2.shapes.add_textbox(Inches(1.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• Autonomous AI Mock Interviewer: An interactive web application that replicates an authentic corporate technical interview.\n\n"
        "• Multimodal Turn-Taking: Uses real-time speech recognition (STT) and voice synthesis (TTS) paired with an interactive 3D AI avatar.\n\n"
        "• Dynamic LLM Intelligence: Employs Google Gemini 2.5 models to evaluate spoken and coding answers and formulate adaptive follow-ups.\n\n"
        "• Zero-Installation Access: Operates entirely inside modern web browsers with no dedicated GPU or backend server requirements."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    card_why = add_card(slide2, Inches(4.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                        title="Why is it Crucial?", subtitle="Bridging the 'Execution Gap'")
    tb = slide2.shapes.add_textbox(Inches(5.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• The Engineering Dilemma: Students grasp theoretical concepts in DSA, DBMS, and OS, but freeze during verbal technical grilling.\n\n"
        "• Articulation Under Stress: Real interviews demand coherent architectural explanation and trade-off justification under time limits.\n\n"
        "• Cognitive Anxiety: High-stakes campus drives induce severe interview anxiety that can only be diminished through repeated simulation.\n\n"
        "• Pacing & Body Language: Verbal fillers ('um', 'uh') and loss of gaze composure often undermine strong technical candidates."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    card_who = add_card(slide2, Inches(8.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                        title="Who Will Benefit?", subtitle="Primary Stakeholders")
    tb = slide2.shapes.add_textbox(Inches(9.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• V–VIII Sem CSE Students: Prepares students systematically for upcoming campus placement drives and summer internship interviews.\n\n"
        "• Entry-Level Job Seekers: Provides self-paced practice tailored to specific company formats (Google, Amazon, Startups).\n\n"
        "• College Placement Cells: Offers an automated, zero-cost training tool that departments can recommend to entire cohorts.\n\n"
        "• Dual Practice Modes: Supports Voice Mode (spoken conceptual and architectural answers) and Coding Mode (live algorithmic problem solving)."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide2, 
        "Moving to Slide 2: What exactly is this platform, and why did we build it? "
        "As V Semester Computer Science students, we recognized that while our coursework gives us strong theoretical understanding "
        "in subjects like Data Structures, DBMS, Operating Systems, and Networks, students face what we call the 'Execution Gap' during live interviews. "
        "In a real placement drive, you are not just writing code on paper; you have to verbally justify your complexity choices, "
        "explain trade-offs, and handle follow-up probing while staying composed. "
        "Our platform bridges this gap by offering a fully interactive in-browser mock interview environment with a 3D AI interviewer avatar, "
        "real-time speech recognition, and instant dynamic feedback powered by Google Gemini."
    )

    # =========================================================================
    # SLIDE 3: PROBLEM STATEMENT
    # =========================================================================
    slide3 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide3)
    add_header(slide3, "2. PROBLEM STATEMENT")

    # 4 distinct problem cards in 2x2 grid
    probs = [
        ("1. Prohibitive Cost of Mentorship", 
         "Commercial 1-on-1 human mock interview services charge between Rs. 1,500 and Rs. 5,000 per hour. This creates an unfair economic barrier, making continuous practice inaccessible to the vast majority of engineering students.",
         ACCENT_RED),
        ("2. Competitive Platforms Ignore Spoken Skills", 
         "Popular platforms like LeetCode and HackerRank focus strictly on passing automated unit tests in isolation. They completely ignore oral communication, spoken problem deconstruction, and architectural explanation.",
         ACCENT_AMBER),
        ("3. Generic Chatbots Lack Pacing & Multimodal Tracking", 
         "Standard prompt wrappers around vanilla ChatGPT lack turn-taking timers, speech delivery tracking (Words Per Minute), vocal filler detection ('um', 'uh'), and webcam gaze estimation.",
         ACCENT_BLUE),
        ("4. Vague Feedback Without Remedial Action", 
         "Candidates typically receive subjective qualitative feedback such as 'improve your confidence' rather than quantified radar metrics across Accuracy, Communication, and Problem Solving with concrete code study guides.",
         ACCENT_PURPLE)
    ]

    for idx, (p_title, p_desc, border_c) in enumerate(probs):
        x = Inches(0.8 + (idx % 2) * 5.95)
        y = Inches(1.7 + (idx // 2) * 2.65)
        card = add_card(slide3, x, y, Inches(5.75), Inches(2.45), title=p_title, border_color=border_c)
        tb = slide3.shapes.add_textbox(x + Inches(0.2), y + Inches(0.65), Inches(5.35), Inches(1.6))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = p_desc
        r.font.name = "Arial"
        r.font.size = Pt(10.5)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide3, 
        "On Slide 3, we detail the core Problem Statement. "
        "Why can't students simply practice with existing options? "
        "First, human coaching is prohibitively expensive—commercial platforms charge upwards of fifteen hundred to five thousand rupees per single hour session. "
        "Second, coding platforms like LeetCode only check test cases; they don't assess how well you explain your logic or communicate edge cases. "
        "Third, asking generic ChatGPT for interview questions does not simulate an actual interview: there's no speaking pressure, no timer, no filler word tracking, and no gaze monitoring. "
        "Finally, existing feedback is almost always vague. Our platform specifically addresses each of these four structural pain points."
    )

    # =========================================================================
    # SLIDE 4: EXISTING SYSTEM & LIMITATIONS
    # =========================================================================
    slide4 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide4)
    add_header(slide4, "3. EXISTING SYSTEM VS. LIMITATIONS")

    # Comparison Table / 3 Columns
    col1 = add_card(slide4, Inches(0.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                    title="Manual Mock Interviews", subtitle="Senior Mentors / Alumni Panels", border_color=CARD_BORDER)
    tb = slide4.shapes.add_textbox(Inches(1.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• Characteristics:\nConducted by faculty, alumni, or paid industry professionals.\n\n"
        "• Major Bottlenecks:\n"
        "- Severe scheduling and availability bottlenecks.\n"
        "- High financial cost for repeated practice.\n"
        "- Highly subjective evaluation differing between interviewers.\n"
        "- Cannot scale to hundreds of graduating students simultaneously."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    col2 = add_card(slide4, Inches(4.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                    title="Competitive Coding Checker", subtitle="LeetCode, HackerRank, CodeChef", border_color=CARD_BORDER)
    tb = slide4.shapes.add_textbox(Inches(5.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• Characteristics:\nAutomated online judges executing test suites against submitted code.\n\n"
        "• Major Bottlenecks:\n"
        "- Purely silent problem solving with zero verbal interaction.\n"
        "- No behavioral, HR, or architectural system design assessment.\n"
        "- Does not evaluate how candidates articulate thought processes.\n"
        "- Encourages brute memorization of standard solutions."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    col3 = add_card(slide4, Inches(8.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                    title="Generic AI Chatbots", subtitle="Standard Prompts on ChatGPT / Claude", border_color=CARD_BORDER)
    tb = slide4.shapes.add_textbox(Inches(9.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• Characteristics:\nConversational text queries without domain scaffolding.\n\n"
        "• Major Bottlenecks:\n"
        "- Text-heavy chats that fail to replicate high-pressure verbal speech.\n"
        "- No speech rate (WPM) or vocal filler monitoring.\n"
        "- Absence of anti-memorization safeguards; repeats identical questions.\n"
        "- Lacks integrated code compilation and radar scoring analytics."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide4, 
        "On Slide 4, we examine existing preparation methods fairly and objectively. "
        "Manual mock interviews conducted by alumni or teachers are high quality but cannot scale: faculty and alumni have limited time, "
        "and paid commercial panels cost thousands of rupees. "
        "Coding platforms like HackerRank and LeetCode are great for syntax and test cases, but software engineering interviews require speaking, "
        "explaining trade-offs, and discussing system architecture. "
        "Finally, generic AI chatbots are text-only: they do not time your answers, track your speech pacing, check eye contact, "
        "or evaluate behavioral STAR responses with weighted radar charts. This clearly demonstrates the need for our proposed system."
    )

    # =========================================================================
    # SLIDE 5: PROPOSED SYSTEM OVERVIEW
    # =========================================================================
    slide5 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide5)
    add_header(slide5, "4. PROPOSED SYSTEM OVERVIEW")

    # Left Card: Core Philosophy; Right: 4 Key Capabilities
    card_phil = add_card(slide5, Inches(0.8), Inches(1.7), Inches(4.2), Inches(5.2), 
                         title="Core Philosophy", subtitle="Multimodal & Adaptive Simulation", border_color=ACCENT_BLUE)
    tb = slide5.shapes.add_textbox(Inches(1.0), Inches(2.4), Inches(3.8), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "The proposed platform provides an autonomous, accessible, end-to-end interview simulation ecosystem:\n\n"
        "1. Active Verbal Engagement: Students speak answers aloud using their microphone, replicating an authentic panel conversation.\n\n"
        "2. Multi-Turn Adaptive Intelligence: Google Gemini dynamically evaluates response completeness and adjusts subsequent difficulty.\n\n"
        "3. Anti-Memorization Architecture: Token-similarity filtering guarantees diverse, unpredictable question variations.\n\n"
        "4. Actionable Diagnostic Output: Generates objective radar scores and structured study guides persisted in local storage."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    # 4 Feature Pills on the Right
    feats = [
        ("Multimodal Interaction Tier", 
         "Combines Web Speech API (speech-to-text and voice synthesis) with a 3D animated Three.js AI interviewer avatar reacting to audio states.", 
         ACCENT_BLUE),
        ("Adaptive Prompt Engine", 
         "Google Gemini 2.5 REST API calculates accuracy (0-100), detects concepts, modulates difficulty across 8 tiers, and asks contextual follow-ups.", 
         ACCENT_PURPLE),
        ("Real-Time Behavioral Coach", 
         "Live HUD tracking Words Per Minute (WPM), speech filler words ('um', 'uh', 'like'), and camera-based gaze/attention stability indicators.", 
         ACCENT_GREEN),
        ("Integrated Coding Sandbox & Radar Analytics", 
         "In-browser multi-language code editor with AI Big-O review, paired with post-interview radar diagnostics persisted in HTML5 LocalStorage.", 
         ACCENT_AMBER)
    ]
    for idx, (f_title, f_desc, f_color) in enumerate(feats):
        y = Inches(1.7 + idx * 1.32)
        card = add_card(slide5, Inches(5.3), y, Inches(7.233), Inches(1.2), title=f_title, border_color=f_color)
        tb = slide5.shapes.add_textbox(Inches(5.5), y + Inches(0.48), Inches(6.8), Inches(0.65))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = f_desc
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide5, 
        "Moving to Slide 5: The Proposed System. "
        "Our platform provides a complete web-based mock interview environment tailored specifically to engineering recruitment. "
        "It centers around four foundational pillars: "
        "First, a Multimodal Tier that combines browser speech recognition, text-to-speech voice synthesis, and a 3D avatar. "
        "Second, an Adaptive Intelligence Engine built on Google Gemini 2.5 that actively listens, evaluates technical accuracy, and dynamically alters difficulty or asks follow-up questions. "
        "Third, a real-time speech coach HUD that tracks your speaking pace in Words Per Minute, counts filler words, and checks gaze attention. "
        "And fourth, an in-browser coding sandbox with instant Big-O complexity feedback and radar score analytics. "
        "All of this runs directly inside standard web browsers without complex server setups."
    )

    # =========================================================================
    # SLIDE 6: PROJECT OBJECTIVES
    # =========================================================================
    slide6 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide6)
    add_header(slide6, "5. PROJECT OBJECTIVES")

    objs = [
        ("1. Zero-Cost Accessible Practice Environment", 
         "To develop a high-performance web-based mock interview platform accessible on standard browsers with zero subscription costs or dedicated GPU prerequisites.",
         ACCENT_BLUE),
        ("2. Dynamic Adaptive Questioning Pipeline", 
         "To engineer multi-turn prompt architecture using Google Gemini LLMs that dynamically calibrates question complexity across 8 levels and probes candidate answers with targeted follow-ups.",
         ACCENT_PURPLE),
        ("3. Anti-Memorization Quality Control", 
         "To implement semantic token fingerprinting and Jaccard similarity thresholding to ensure generated questions are non-repetitive and fresh across sessions.",
         ACCENT_GREEN),
        ("4. Real-Time Multimodal Speech Coaching", 
         "To monitor candidate verbal delivery in real time, calculating Words Per Minute (WPM), detecting vocal filler crutches, and tracking gaze/attention indicators.",
         ACCENT_AMBER),
        ("5. Embedded Coding Sandbox with Complexity Review", 
         "To provide an in-browser code editor supporting JS, Python, Java, C++, and C with simulated testing and AI-driven Big-O time/space complexity analysis.",
         ACCENT_BLUE),
        ("6. Objective Multidimensional Radar Diagnostics", 
         "To compute weighted performance scores across Technical Accuracy, Communication, Problem Solving, and Confidence, generating personalized remedial study roadmaps persisted in local storage.",
         ACCENT_PURPLE)
    ]

    for idx, (o_title, o_desc, o_color) in enumerate(objs):
        x = Inches(0.8 + (idx % 2) * 5.95)
        y = Inches(1.7 + (idx // 2) * 1.75)
        card = add_card(slide6, x, y, Inches(5.75), Inches(1.6), title=o_title, border_color=o_color)
        tb = slide6.shapes.add_textbox(x + Inches(0.2), y + Inches(0.52), Inches(5.35), Inches(1.0))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = o_desc
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide6, 
        "Slide 6 outlines our six concrete project objectives. "
        "Every objective listed here directly matches features we have genuinely designed and verified in the source code: "
        "One: Delivering a zero-cost browser-based platform without requiring proprietary hardware. "
        "Two: Building an adaptive questioning engine using Google Gemini across eight calibrated difficulty tiers. "
        "Three: Incorporating anti-memorization algorithms using token similarity so questions don't repeat. "
        "Four: Providing real-time multimodal speech coaching with WPM and filler word detection. "
        "Five: Providing an embedded coding sandbox with algorithmic complexity reviews. "
        "And six: Producing post-interview radar diagnostics and remedial roadmaps stored directly in the browser."
    )

    # =========================================================================
    # SLIDE 7: SYSTEM ARCHITECTURE / BLOCK DIAGRAM
    # =========================================================================
    slide7 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide7)
    add_header(slide7, "6. SYSTEM ARCHITECTURE & BLOCK DIAGRAM")

    # Embed Architecture Image
    arch_img_path = "project_submission/architecture_block_diagram.png"
    if os.path.exists(arch_img_path):
        slide7.shapes.add_picture(arch_img_path, Inches(0.8), Inches(1.7), width=Inches(8.2))

    # Architecture Breakdown Card on the right
    card_arch = add_card(slide7, Inches(9.2), Inches(1.7), Inches(3.333), Inches(5.2), 
                         title="Architecture Flow", subtitle="Client-Side Orchestration", border_color=ACCENT_BLUE)
    tb = slide7.shapes.add_textbox(Inches(9.35), Inches(2.4), Inches(3.0), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "1. Presentation Layer:\n"
        "React 19 SPA with Vite, rendering views and 3D avatar (Three.js/R3F).\n\n"
        "2. Multimodal Hardware Tier:\n"
        "Web Speech API (STT & TTS), MediaDevices video/mic streams, Canvas attention estimator.\n\n"
        "3. Controller & Prompt Layer:\n"
        "geminiService.ts coordinates REST calls, promptArchitecture.ts injects personas, questionValidationEngine.ts enforces anti-memorization.\n\n"
        "4. External AI & Fallback:\n"
        "Google Gemini Cloud LLM paired with offline curated question database.\n\n"
        "5. Persistence Layer:\n"
        "interviewStorage.ts saves records to HTML5 LocalStorage."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(8.8)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide7, 
        "On Slide 7, we present the System Architecture and Block Diagram of our platform. "
        "As visible in the diagram, the system is structured into cohesive layers: "
        "At the top is the User Terminal running in Google Chrome or Microsoft Edge. "
        "The Presentation Tier is powered by React 19 and Three.js, rendering interactive interfaces and a dynamic 3D interviewer avatar. "
        "The Multimodal Sensory Tier utilizes native browser APIs: the Web Speech API converts spoken audio into text in real time, "
        "while text-to-speech synthesizes the interviewer's voice. Canvas heuristics monitor face presence and gaze composure. "
        "The Controller layer orchestrates requests to the Google Gemini cloud API using structured prompt templates. "
        "If internet connectivity fails or API rate limits occur, the system automatically falls back to our curated offline question database. "
        "Finally, all transcripts and radar metrics are persisted cleanly inside browser LocalStorage."
    )

    # =========================================================================
    # SLIDE 8: TECHNOLOGIES USED
    # =========================================================================
    slide8 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide8)
    add_header(slide8, "7. TECHNOLOGIES USED")

    tech_cards = [
        ("Frontend & Framework", "React 19 (19.2.7) + TypeScript", 
         "• Component-driven Single Page Application (SPA).\n• Strict type safety with TypeScript 6.0.\n• Dynamic view transitions via React Suspense & lazy loading.\n• Modern React Hooks for sensory state synchronization.",
         ACCENT_BLUE),
        ("3D Graphics & Animations", "Three.js + React Three Fiber", 
         "• Procedural 3D AI avatar rendering with WebGL.\n• Synchronized avatar speech mouth-movements & eye tracking.\n• Framer Motion (12.43.0) for fluid screen transitions.\n• GSAP (3.15.0) and Canvas Confetti for milestone celebrations.",
         ACCENT_PURPLE),
        ("Generative AI Service", "Google Gemini 2.5 REST API", 
         "• Gemini 2.5 Pro & Flash multimodal models.\n• Multi-turn adaptive prompt architecture.\n• Automatic exponential backoff, retry & response caching.\n• Strict JSON schema validation for structured analysis.",
         ACCENT_GREEN),
        ("Browser Web APIs", "Speech, MediaDevices, Canvas", 
         "• Web Speech API (SpeechRecognition for voice input).\n• SpeechSynthesis API for real-time speech output.\n• MediaDevices API for camera & microphone streaming.\n• Web Audio API (AudioContext) for mic volume VU metering.",
         ACCENT_AMBER),
        ("Storage & Persistence", "HTML5 LocalStorage API", 
         "• Client-side JSON serialization via interviewStorage.ts.\n• Persists full session history, transcripts, and scores.\n• Checklist progress tracker for remedial roadmaps.\n• Zero external cloud database overhead.",
         ACCENT_BLUE),
        ("Development & Build Tool", "Vite 8 + VS Code", 
         "• Lightning-fast HMR dev server powered by Vite 8.\n• ESBuild bundler for optimized production chunks.\n• Lucide React (1.29.0) for modern iconography.\n• Git version control for collaborative development.",
         ACCENT_PURPLE)
    ]

    for idx, (cat, tech, details, border_c) in enumerate(tech_cards):
        x = Inches(0.8 + (idx % 3) * 3.95)
        y = Inches(1.7 + (idx // 3) * 2.65)
        card = add_card(slide8, x, y, Inches(3.75), Inches(2.45), title=cat, subtitle=tech, border_color=border_c)
        tb = slide8.shapes.add_textbox(x + Inches(0.2), y + Inches(0.72), Inches(3.35), Inches(1.6))
        tf = tb.text_frame
        tf.word_wrap = True
        p = tf.paragraphs[0]
        r = p.add_run()
        r.text = details
        r.font.name = "Arial"
        r.font.size = Pt(8.8)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide8, 
        "Slide 8 displays the exact technologies implemented in our codebase. "
        "For the frontend, we use React 19, TypeScript, and Vite 8, ensuring blazing fast hot-reloading and modular component architecture. "
        "For 3D graphics, we utilize Three.js and React Three Fiber to render our 3D avatar head directly within the browser canvas. "
        "For the artificial intelligence layer, we integrate the Google Gemini 2.5 REST API, supporting both Pro and Flash models with prompt engineering. "
        "For multimodal inputs, we leverage native browser APIs: the Web Speech API for voice transcription and voice synthesis, "
        "the MediaDevices API for camera and mic access, and the Web Audio API for microphone volume checks. "
        "All data persistence is handled locally via the HTML5 LocalStorage API, avoiding the need for an external database server."
    )

    # =========================================================================
    # SLIDE 9: IMPLEMENTED FEATURES (WORKING VS INCOMPLETE)
    # =========================================================================
    slide9 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide9)
    add_header(slide9, "8. IMPLEMENTED FEATURES VS. FUTURE SCOPE")

    # Left: Fully Implemented & Verified
    card_work = add_card(slide9, Inches(0.8), Inches(1.7), Inches(5.75), Inches(5.2), 
                         title="Fully Implemented & Working Features", subtitle="Verified in Actual Source Code", border_color=ACCENT_GREEN)
    tb_w = slide9.shapes.add_textbox(Inches(1.0), Inches(2.4), Inches(5.35), Inches(4.3))
    tf_w = tb_w.text_frame
    tf_w.word_wrap = True
    pw = tf_w.paragraphs[0]
    pw.add_run().text = (
        "✔ Interactive 3D AI Interviewer: Procedural avatar reacting to speaking, listening, and thinking states (Three.js/WebGL).\n\n"
        "✔ Real-Time Speech Recognition & TTS: Hands-free verbal interaction via browser Web Speech API with typewriter visual sync.\n\n"
        "✔ Dynamic Gemini Adaptive Turns: Technical accuracy scoring, concept detection, follow-up formulation, and 8 difficulty levels.\n\n"
        "✔ Multimodal Speech Coach HUD: Live Words Per Minute (WPM) meter, vocal filler counter ('um', 'uh'), and canvas gaze tracking.\n\n"
        "✔ In-Browser Coding Sandbox: Multi-language code editor (JS, Python, Java, C++, C) with AI Big-O complexity analysis.\n\n"
        "✔ Question Bank & Offline Fallback: 11 categorized domains with model answers and zero-network fallback database.\n\n"
        "✔ Multidimensional Radar Dashboard: Weighted scoring across 4 domains, transcript review, and LocalStorage persistence."
    )
    for r in pw.runs:
        r.font.name = "Arial"
        r.font.size = Pt(8.8)
        r.font.color.rgb = TEXT_WHITE

    # Right: Identified Incomplete / Future Scope
    card_fut = add_card(slide9, Inches(6.8), Inches(1.7), Inches(5.733), Inches(5.2), 
                        title="Identified Incomplete & Future Scope", subtitle="Current Architectural Delimitations", border_color=ACCENT_AMBER)
    tb_f = slide9.shapes.add_textbox(Inches(7.0), Inches(2.4), Inches(5.3), Inches(4.3))
    tf_f = tb_f.text_frame
    tf_f.word_wrap = True
    pf = tf_f.paragraphs[0]
    pf.add_run().text = (
        "⚠ Centralized Cloud Backend Server:\n"
        "Currently runs as a client-side SPA. A future Node.js/Express or FastAPI server is planned for institutional management.\n\n"
        "⚠ Multi-User Authentication & Accounts:\n"
        "Currently, practice data is stored in browser LocalStorage. Multi-user accounts with secure JWT/OAuth are designated for Phase 2.\n\n"
        "⚠ Remote Containerized Code Execution:\n"
        "Currently, in-browser code runs simulated cases client-side and relies on AI complexity reviews. A remote Docker sandbox (Judge0) is planned for compilation.\n\n"
        "⚠ Advanced Facial Emotion Modeling:\n"
        "Current gaze tracking uses canvas heuristic pixel estimation. Future upgrades will integrate MediaPipe WebAssembly face mesh models."
    )
    for r in pf.runs:
        r.font.name = "Arial"
        r.font.size = Pt(8.8)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide9, 
        "Slide 9 is a vital slide demonstrating our technical honesty and academic rigor. "
        "We have explicitly separated our fully working features from incomplete aspects and future enhancements. "
        "On the left, all working features are verified in code: the 3D avatar, speech-to-text, text-to-speech, "
        "Gemini adaptive questioning, the speech coach HUD with WPM and filler word metrics, the coding sandbox, and the radar dashboard. "
        "On the right, we honestly identify what is not yet implemented: "
        "Our system currently operates as a client-side single page application with LocalStorage persistence; "
        "it does not yet have a centralized backend cloud database, multi-user login, or a remote Docker sandbox for compiling C++ binaries. "
        "We have documented these as prioritized items in our future development roadmap."
    )

    # =========================================================================
    # SLIDE 10: WEBSITE DEMONSTRATION
    # =========================================================================
    slide10 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide10)
    add_header(slide10, "9. WEBSITE DEMONSTRATION & CORE INTERFACES")

    # Embed UI Walkthrough Graphic
    ui_img_path = "project_submission/website_ui_walkthrough.png"
    if os.path.exists(ui_img_path):
        slide10.shapes.add_picture(ui_img_path, Inches(0.8), Inches(1.65), width=Inches(11.733))

    add_speaker_notes(slide10, 
        "Slide 10 provides a visual demonstration and architectural walkthrough of our four key user interfaces. "
        "Screen 1 is the Landing Page, featuring a 3D interactive particle sphere, live practice counters, and 3D parallax feature cards. "
        "Screen 2 is the Setup and Calibration page, where candidates configure their target role, company style, interviewer persona, "
        "difficulty level, and test their microphone and camera hardware before beginning. "
        "Screen 3 is the live Interview Room: here, the candidate interacts with the 3D AI avatar, hears spoken questions, "
        "and observes real-time speech coaching metrics like Words Per Minute, filler words, and gaze indicators. "
        "Finally, Screen 4 is the Feedback Dashboard, displaying a multidimensional radar chart across Technical Accuracy, "
        "Communication, Problem Solving, and Confidence, alongside timestamped transcript reviews and targeted remedial study guides."
    )

    # =========================================================================
    # SLIDE 11: ADVANTAGES, LIMITATIONS & FUTURE SCOPE
    # =========================================================================
    slide11 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide11)
    add_header(slide11, "10. ADVANTAGES, LIMITATIONS & FUTURE SCOPE")

    # 3 Column Cards
    c_adv = add_card(slide11, Inches(0.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                     title="Key Advantages", subtitle="Empirical Benefits for Students", border_color=ACCENT_GREEN)
    tb = slide11.shapes.add_textbox(Inches(1.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• 24/7 Availability: Practice interviews anytime from anywhere with zero scheduling overhead.\n\n"
        "• Zero Financial Barrier: Completely eliminates the Rs. 1,500-5,000/hr expense of commercial mock coaches.\n\n"
        "• Multidimensional Feedback: Replaces vague impressions with objective radar scores and speech pacing data.\n\n"
        "• Anti-Memorization Variety: Ensures dynamic, non-repetitive interview scenarios each round."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE

    c_lim = add_card(slide11, Inches(4.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                     title="Current Limitations", subtitle="Realistic Technical Constraints", border_color=ACCENT_AMBER)
    tb = slide11.shapes.add_textbox(Inches(5.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• Browser Dependency: Speech recognition quality depends on Chromium's Web Speech API implementation.\n\n"
        "• Internet Connectivity: Live AI adaptive question turns require active HTTPS access to Google Gemini cloud.\n\n"
        "• Client-Side Isolation: Records are isolated to the user's local browser storage.\n\n"
        "• Simulated Code Testing: Algorithmic sandbox does not compile low-level C++ binaries in remote Docker containers."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE

    c_fut = add_card(slide11, Inches(8.8), Inches(1.7), Inches(3.7), Inches(5.2), 
                     title="Future Roadmap", subtitle="Upcoming Engineering Milestones", border_color=ACCENT_PURPLE)
    tb = slide11.shapes.add_textbox(Inches(9.0), Inches(2.4), Inches(3.3), Inches(4.3))
    tf = tb.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.add_run().text = (
        "• Centralized Cloud Portal: Node.js/PostgreSQL backend with VTU student login and faculty progress tracking.\n\n"
        "• Remote Code Execution Sandbox: Integration with Judge0 containerized execution for 20+ programming languages.\n\n"
        "• Deep Learning Vision: Upgrading canvas attention to MediaPipe WebAssembly face mesh for emotion tracking.\n\n"
        "• WebRTC Peer Mocks: Facilitating peer-to-peer student mock interviews supervised by an automated AI co-pilot."
    )
    for r in p.runs:
        r.font.name = "Arial"
        r.font.size = Pt(9.5)
        r.font.color.rgb = TEXT_WHITE

    add_speaker_notes(slide11, 
        "On Slide 11, we summarize our project's Advantages, Limitations, and Future Scope. "
        "The advantages are substantial: anytime practice, zero financial burden, objective radar diagnostics, and varied adaptive questioning. "
        "Our limitations are straightforward: dependence on browser Web Speech APIs, internet requirements for the Gemini API, and local storage data isolation. "
        "In our future roadmap, we plan to engineer a centralized institutional backend with PostgreSQL, integrate Judge0 containerized code execution, "
        "and introduce WebRTC peer-to-peer mock interviews."
    )

    # =========================================================================
    # SLIDE 12: CONCLUSION AND THANK YOU
    # =========================================================================
    slide12 = prs.slides.add_slide(blank_layout)
    set_slide_background(slide12)

    card_c = add_card(slide12, Inches(0.8), Inches(0.7), Inches(11.733), Inches(6.1), border_color=ACCENT_BLUE)

    tb_ct = slide12.shapes.add_textbox(Inches(1.2), Inches(1.0), Inches(10.9), Inches(0.6))
    pct = tb_ct.text_frame.paragraphs[0]
    pct.alignment = PP_ALIGN.CENTER
    rct = pct.add_run()
    rct.text = "11. CONCLUSION & SUMMARY"
    rct.font.name = "Arial"
    rct.font.size = Pt(20)
    rct.font.bold = True
    rct.font.color.rgb = ACCENT_BLUE

    # Summary box
    card_sum = add_card(slide12, Inches(1.5), Inches(1.75), Inches(10.333), Inches(2.2), 
                        title="Key Project Takeaways", border_color=CARD_BORDER)
    tb_s = slide12.shapes.add_textbox(Inches(1.7), Inches(2.25), Inches(9.9), Inches(1.5))
    tf_s = tb_s.text_frame
    tf_s.word_wrap = True
    ps = tf_s.paragraphs[0]
    ps.add_run().text = (
        "• Innovative Placement Preparation: Successfully bridges the 'execution gap' between academic theory and verbal interview performance.\n\n"
        "• Multimodal Synergy: Combines React 19, Three.js 3D avatars, Web Speech API, and Google Gemini into an accessible, responsive web application.\n\n"
        "• Objective Pedagogical Tool: Provides continuous speech coaching (WPM, fillers), dynamic follow-up probing, and diagnostic radar metrics."
    )
    for r in ps.runs:
        r.font.name = "Arial"
        r.font.size = Pt(10)
        r.font.color.rgb = TEXT_WHITE

    # Big Thank You Banner
    tb_ty = slide12.shapes.add_textbox(Inches(1.2), Inches(4.2), Inches(10.9), Inches(1.0))
    pty = tb_ty.text_frame.paragraphs[0]
    pty.alignment = PP_ALIGN.CENTER
    rty = pty.add_run()
    rty.text = "Thank You!"
    rty.font.name = "Arial"
    rty.font.size = Pt(36)
    rty.font.bold = True
    rty.font.color.rgb = TEXT_WHITE

    tb_qa = slide12.shapes.add_textbox(Inches(1.2), Inches(5.1), Inches(10.9), Inches(0.5))
    pqa = tb_qa.text_frame.paragraphs[0]
    pqa.alignment = PP_ALIGN.CENTER
    rqa = pqa.add_run()
    rqa.text = "Questions & Answers"
    rqa.font.name = "Arial"
    rqa.font.size = Pt(18)
    rqa.font.bold = True
    rqa.font.color.rgb = ACCENT_AMBER

    tb_foot = slide12.shapes.add_textbox(Inches(1.2), Inches(5.8), Inches(10.9), Inches(0.4))
    pf = tb_foot.text_frame.paragraphs[0]
    pf.alignment = PP_ALIGN.CENTER
    rf = pf.add_run()
    rf.text = "Department of Computer Science and Engineering | KVG College of Engineering, Sullia"
    rf.font.name = "Arial"
    rf.font.size = Pt(10)
    rf.font.color.rgb = TEXT_MUTED

    add_speaker_notes(slide12, 
        "In conclusion, our AI-Powered Interview Mock Test and Preparation Platform offers a modern, accessible, and pedagogically sound solution "
        "to one of the greatest hurdles faced by engineering students—transitioning theoretical knowledge into articulate, confident interview communication. "
        "By fusing React 19, Three.js 3D rendering, the Web Speech API, and Google Gemini 2.5 generative intelligence, "
        "we have created an impactful tool that empowers students to prepare effectively for competitive career drives. "
        "We express our sincere gratitude to our project guide, mini-project coordinators, and the Department of Computer Science and Engineering at KVG College of Engineering for their encouragement and guidance. "
        "We are now open to your valuable feedback and questions. Thank you very much."
    )

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    prs.save(output_path)
    print(f"Presentation PPTX created successfully at {output_path}")

if __name__ == "__main__":
    build_presentation()
