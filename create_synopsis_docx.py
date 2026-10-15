import os
import sys
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT, WD_ALIGN_VERTICAL
from docx.oxml import OxmlElement, parse_xml
from docx.oxml.ns import nsdecls, qn

def set_cell_background(cell, hex_color):
    """Sets background color of a table cell."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=100, bottom=100, left=140, right=140):
    """Sets internal padding for a table cell (in dxa: 20 dxa = 1 pt)."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
    """Sets custom borders for a table cell."""
    tcPr = cell._tc.get_or_add_tcPr()
    tcBorders = parse_xml(f'<w:tcBorders {nsdecls("w")}/>')
    
    borders = {'top': top, 'bottom': bottom, 'left': left, 'right': right}
    for border_name, border_style in borders.items():
        if border_style:
            val = border_style.get('val', 'single')
            sz = border_style.get('sz', '4')
            color = border_style.get('color', 'CCCCCC')
            b_xml = parse_xml(f'<w:{border_name} {nsdecls("w")} w:val="{val}" w:sz="{sz}" w:space="0" w:color="{color}"/>')
            tcBorders.append(b_xml)
        else:
            b_xml = parse_xml(f'<w:{border_name} {nsdecls("w")} w:val="none"/>')
            tcBorders.append(b_xml)
    tcPr.append(tcBorders)

def add_heading_styled(doc, text, level=1):
    """Adds a professionally styled heading with exact color and spacing."""
    p = doc.add_paragraph()
    p.paragraph_format.keep_with_next = True
    
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.bold = True
    
    if level == 1:
        p.paragraph_format.space_before = Pt(14)
        p.paragraph_format.space_after = Pt(4)
        run.font.size = Pt(12)
        run.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D) # Navy
    elif level == 2:
        p.paragraph_format.space_before = Pt(10)
        p.paragraph_format.space_after = Pt(3)
        run.font.size = Pt(11)
        run.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0) # Slate Blue
    elif level == 3:
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(2)
        run.font.size = Pt(10.5)
        run.font.color.rgb = RGBColor(0x2D, 0x37, 0x48) # Charcoal
    return p

def add_paragraph_styled(doc, text, bold_prefix=None, italic=False, space_after=5):
    """Adds a standard justified paragraph in Times New Roman 11pt."""
    p = doc.add_paragraph()
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.font.name = "Times New Roman"
        r_pre.font.size = Pt(10.5)
        r_pre.font.bold = True
        r_pre.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
        
    r = p.add_run(text)
    r.font.name = "Times New Roman"
    r.font.size = Pt(10.5)
    r.font.italic = italic
    r.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
    return p

def add_bullet_point(doc, bold_title, description):
    """Adds a clean bullet point."""
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(3)
    p.paragraph_format.line_spacing = 1.15
    
    r_title = p.add_run(bold_title + ": ")
    r_title.font.name = "Times New Roman"
    r_title.font.size = Pt(10.5)
    r_title.font.bold = True
    r_title.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    r_desc = p.add_run(description)
    r_desc.font.name = "Times New Roman"
    r_desc.font.size = Pt(10.5)
    r_desc.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
    return p

def add_callout_box(doc, title, text, bg_hex="F7FAFC", border_hex="2B6CB0"):
    """Creates a distinct styled callout box with a colored left border."""
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    
    cell = tbl.cell(0, 0)
    cell.width = Inches(6.77)
    set_cell_background(cell, bg_hex)
    set_cell_margins(cell, top=140, bottom=140, left=200, right=180)
    set_cell_borders(cell, 
                     left={'val': 'single', 'sz': '28', 'color': border_hex},
                     top={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                     right={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                     bottom={'val': 'single', 'sz': '4', 'color': 'CBD5E0'})
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(3)
    run_t = p.add_run(title)
    run_t.font.name = "Times New Roman"
    run_t.font.size = Pt(10.5)
    run_t.font.bold = True
    run_t.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    p2 = cell.add_paragraph()
    p2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p2.paragraph_format.space_before = Pt(0)
    p2.paragraph_format.space_after = Pt(0)
    p2.paragraph_format.line_spacing = 1.15
    run_b = p2.add_run(text)
    run_b.font.name = "Times New Roman"
    run_b.font.size = Pt(10)
    run_b.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    
    sp = doc.add_paragraph()
    sp.paragraph_format.space_before = Pt(0)
    sp.paragraph_format.space_after = Pt(4)

def set_table_styling(tbl, col_widths, hdr_bg="EDF2F7"):
    """Applies clean borders, column widths, and header styles to a table."""
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(tbl.rows):
        is_header = (i == 0)
        trPr = row._tr.get_or_add_trPr()
        trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        
        if is_header:
            trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
            
        for j, cell in enumerate(row.cells):
            cell.width = Inches(col_widths[j])
            set_cell_margins(cell, top=100, bottom=100, left=130, right=130)
            
            if is_header:
                set_cell_background(cell, hdr_bg)
                set_cell_borders(cell, 
                                 top={'val': 'single', 'sz': '8', 'color': 'A0AEC0'},
                                 bottom={'val': 'single', 'sz': '12', 'color': '4A5568'},
                                 left={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                                 right={'val': 'single', 'sz': '4', 'color': 'CBD5E0'})
                for p in cell.paragraphs:
                    p.paragraph_format.space_before = Pt(2)
                    p.paragraph_format.space_after = Pt(2)
                    for r in p.runs:
                        r.font.name = "Times New Roman"
                        r.font.size = Pt(9.5)
                        r.font.bold = True
                        r.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
            else:
                row_bg = "FFFFFF" if i % 2 != 0 else "F8FAFC"
                set_cell_background(cell, row_bg)
                set_cell_borders(cell, 
                                 top={'val': 'single', 'sz': '4', 'color': 'E2E8F0'},
                                 bottom={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                                 left={'val': 'single', 'sz': '4', 'color': 'E2E8F0'},
                                 right={'val': 'single', 'sz': '4', 'color': 'E2E8F0'})
                for p in cell.paragraphs:
                    p.paragraph_format.space_before = Pt(1)
                    p.paragraph_format.space_after = Pt(1)
                    p.paragraph_format.line_spacing = 1.1
                    for r in p.runs:
                        r.font.name = "Times New Roman"
                        r.font.size = Pt(9)
                        r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

def generate_synopsis_docx():
    doc = Document()
    
    # -------------------------------------------------------------
    # Page Setup: A4, 0.75 in margins
    # -------------------------------------------------------------
    for section in doc.sections:
        section.page_width = Inches(8.27)
        section.page_height = Inches(11.69)
        section.top_margin = Inches(0.7)
        section.bottom_margin = Inches(0.7)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
        
        # Header setup
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("KVGCE Sullia | Dept. of CS&E | Mini Project Synopsis (V Sem Sec B)")
        hrun.font.name = "Times New Roman"
        hrun.font.size = Pt(8)
        hrun.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        # Footer setup with dynamic Word page numbers
        footer = section.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        frun1 = fp.add_run("KVG College of Engineering, Sullia | Department of CS&E | Page ")
        frun1.font.name = "Times New Roman"
        frun1.font.size = Pt(8.5)
        frun1.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        fld_page = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="PAGE"/>')
        fp._p.append(fld_page)
        
        frun2 = fp.add_run(" of ")
        frun2.font.name = "Times New Roman"
        frun2.font.size = Pt(8.5)
        frun2.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        fld_numpages = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="NUMPAGES"/>')
        fp._p.append(fld_numpages)

    # -------------------------------------------------------------
    # INSTITUTION HEADER
    # -------------------------------------------------------------
    p_inst = doc.add_paragraph()
    p_inst.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_inst.paragraph_format.space_before = Pt(0)
    p_inst.paragraph_format.space_after = Pt(2)
    r_inst = p_inst.add_run("KVG COLLEGE OF ENGINEERING")
    r_inst.font.name = "Times New Roman"
    r_inst.font.size = Pt(15)
    r_inst.font.bold = True
    r_inst.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    p_sub1 = doc.add_paragraph()
    p_sub1.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub1.paragraph_format.space_before = Pt(0)
    p_sub1.paragraph_format.space_after = Pt(2)
    r_sub1 = p_sub1.add_run("Kurunjibag, Sullia, Dakshina Kannada, Karnataka - 574 327")
    r_sub1.font.name = "Times New Roman"
    r_sub1.font.size = Pt(9.5)
    r_sub1.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    p_sub2 = doc.add_paragraph()
    p_sub2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub2.paragraph_format.space_before = Pt(0)
    p_sub2.paragraph_format.space_after = Pt(2)
    r_sub2 = p_sub2.add_run("(Approved by AICTE New Delhi, Affiliated to Visvesvaraya Technological University, Belagavi)")
    r_sub2.font.name = "Times New Roman"
    r_sub2.font.size = Pt(8.5)
    r_sub2.font.italic = True
    r_sub2.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    p_dept = doc.add_paragraph()
    p_dept.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_dept.paragraph_format.space_before = Pt(3)
    p_dept.paragraph_format.space_after = Pt(6)
    r_dept = p_dept.add_run("DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING")
    r_dept.font.name = "Times New Roman"
    r_dept.font.size = Pt(12)
    r_dept.font.bold = True
    r_dept.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)

    # Clean divider line
    p_div = doc.add_paragraph()
    p_div.paragraph_format.space_before = Pt(0)
    p_div.paragraph_format.space_after = Pt(6)
    r_div = p_div.add_run("―" * 58)
    r_div.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
    p_div.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

    # Document Title Badge
    p_badge = doc.add_paragraph()
    p_badge.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_badge.paragraph_format.space_before = Pt(0)
    p_badge.paragraph_format.space_after = Pt(8)
    r_badge = p_badge.add_run("MINI PROJECT SYNOPSIS (V SEMESTER CS&E - SECTION B)")
    r_badge.font.name = "Times New Roman"
    r_badge.font.size = Pt(12)
    r_badge.font.bold = True
    r_badge.font.underline = True
    r_badge.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    # -------------------------------------------------------------
    # PROJECT TITLE BOX
    # -------------------------------------------------------------
    add_callout_box(
        doc,
        "PROPOSED PROJECT TITLE:",
        "interviewAI: AI-Powered Smart Interview Helper & Real-Time Mock Interviewer Platform\n"
        "(An Adaptive Multimodal Career Assessment & Preparation Ecosystem Integrated with ResumeX — resumex.spherehive.in)",
        bg_hex="F0F4F8",
        border_hex="1A365D"
    )

    # -------------------------------------------------------------
    # 1. BATCH & STUDENT DETAILS TABLE
    # -------------------------------------------------------------
    add_heading_styled(doc, "1. Batch & Student Details", level=1)
    
    tbl_batch = doc.add_table(rows=5, cols=5)
    headers = ["Sl. No.", "USN", "Student Name", "Semester & Section", "Signature"]
    for col_idx, h in enumerate(headers):
        tbl_batch.cell(0, col_idx).paragraphs[0].text = h
    
    students_data = [
        ("1", "4KV24CS003", "Abdul Shaheed PM", "5th Sem CS&E - Sec B", ""),
        ("2", "4KV24CS002", "Abdul Ravoof R A", "5th Sem CS&E - Sec B", ""),
        ("3", "4KV24CS016", "Fathimath Saharida", "5th Sem CS&E - Sec B", ""),
        ("4", "4KV24CS040", "Ayesha Ashmin MM", "5th Sem CS&E - Sec B", "")
    ]
    
    for row_idx, row_data in enumerate(students_data, start=1):
        for col_idx, val in enumerate(row_data):
            cell = tbl_batch.cell(row_idx, col_idx)
            cell.paragraphs[0].text = val
            if col_idx in (0, 1, 3):
                cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
    
    set_table_styling(tbl_batch, [0.7, 1.4, 2.2, 1.5, 0.97])

    # Coordinators & Submission note table
    tbl_coord = doc.add_table(rows=1, cols=2)
    cell_c1 = tbl_coord.cell(0, 0)
    cell_c2 = tbl_coord.cell(0, 1)
    
    p_c1 = cell_c1.paragraphs[0]
    p_c1.paragraph_format.space_before = Pt(6)
    p_c1.paragraph_format.space_after = Pt(2)
    p_c1.paragraph_format.line_spacing = 1.15
    r = p_c1.add_run("Submitted To (Mini Project Coordinators):\n")
    r.font.name = "Times New Roman"
    r.font.bold = True
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    r = p_c1.add_run("1. Prof. Venkatesh, Assistant Professor, Dept. of CS&E\n"
                    "2. Prof. Prithvi P C, Assistant Professor, Dept. of CS&E")
    r.font.name = "Times New Roman"
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

    p_c2 = cell_c2.paragraphs[0]
    p_c2.paragraph_format.space_before = Pt(6)
    p_c2.paragraph_format.space_after = Pt(2)
    p_c2.paragraph_format.line_spacing = 1.15
    p_c2.alignment = WD_ALIGN_PARAGRAPH.RIGHT
    r = p_c2.add_run("Forwarded Through (Head of Department):\n")
    r.font.name = "Times New Roman"
    r.font.bold = True
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    r = p_c2.add_run("Dr. Balapradeep K N\n"
                    "Professor & Head of Department, Dept. of CS&E")
    r.font.name = "Times New Roman"
    r.font.size = Pt(9)
    r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    
    set_table_styling(tbl_coord, [3.8, 2.97], hdr_bg="FFFFFF")
    for row in tbl_coord.rows:
        for cell in row.cells:
            set_cell_borders(cell)

    # -------------------------------------------------------------
    # 2. ABSTRACT
    # -------------------------------------------------------------
    add_heading_styled(doc, "2. Abstract", level=1)
    add_paragraph_styled(
        doc,
        "In the contemporary software engineering recruitment landscape, graduating engineering students and early-career software developers face immense hurdles in transitioning from academic curriculum to technical and behavioral interviews. Despite having adequate theoretical foundations, candidates frequently stumble during recruitment drives due to interview anxiety, lack of realistic verbal practice, cognitive overload under pressure, and absence of actionable, multidimensional feedback. Existing mock interview solutions are either prohibitively expensive human coaching services, disjointed algorithmic puzzle checkers, or static prompt wrappers around generic chatbots that lack conversational pacing, domain depth, and non-verbal behavioral tracking.",
        space_after=4
    )
    add_paragraph_styled(
        doc,
        "To decisively solve this challenge, this project proposes interviewAI, an intelligent, multimodal, AI-powered interview helper and mock interviewer platform deeply integrated with the ResumeX career ecosystem (resumex.spherehive.in, developed under the Sphere Hive student innovation community at K.V.G. College of Engineering). interviewAI provides a high-fidelity, end-to-end interview simulation featuring an interactive 3D Holographic AI Interviewer (Three.js and WebGL), real-time speech recognition and synthesis (Web Speech API), dynamic adaptive questioning powered by Google Gemini 2.5 LLMs, and real-time multimodal coaching that monitors speech pacing (Words Per Minute), vocal filler density (\"um\", \"uh\", \"like\"), and webcam-based gaze/focus tracking. Furthermore, the platform incorporates an embedded live coding sandbox and a post-interview analytics engine delivering weighted radar metrics across Technical Accuracy, Communication Clarity, Problem Solving, and Confidence, complemented by timestamped transcript reviews and personalized learning roadmaps. The system caters to dual stakeholder modes: Candidate Self-Improvement Mode and Recruiter Screening Mode, establishing a scalable, standardized paradigm for campus placement training and automated hiring assessments.",
        space_after=8
    )

    # -------------------------------------------------------------
    # 3. INTRODUCTION & BACKGROUND
    # -------------------------------------------------------------
    add_heading_styled(doc, "3. Introduction & Background", level=1)
    add_paragraph_styled(
        doc,
        "The recruitment workflow in tier-1 product companies and multinational technology enterprises has evolved into a rigorous multi-stage pipeline encompassing ATS (Applicant Tracking System) resume filtering, online technical assessments, live coding algorithmic interviews, system architecture rounds, and behavioral cultural-fit examinations. For undergraduate engineering students, navigating these stages requires a cohesive preparation strategy that harmonizes resume representation with real-time oral and coding communication.",
        space_after=4
    )
    add_paragraph_styled(
        doc,
        "Sphere Hive (spherehive.in), the flagship student technology and innovation community at KVG College of Engineering, spearheaded the development of ResumeX (resumex.spherehive.in)—an ATS-optimized resume builder and career acceleration portal that enables candidates to craft structured, machine-parsable professional resumes and identify technical competency gaps. However, while ResumeX successfully addresses the document-screening phase, candidates still encounter a severe \"execution gap\" when facing technical interview panels. They require an intelligent simulator that ingests their validated ResumeX profile and simulates an authentic corporate interview.",
        space_after=4
    )
    add_paragraph_styled(
        doc,
        "interviewAI bridges this critical gap. By establishing an automated bridge with ResumeX, interviewAI ingests candidate skills, projects, and domain proficiencies, configuring an adaptive AI interviewer that tailors questions directly to the candidate's authentic resume data while maintaining anti-memorization safeguards. Built using a modern technical stack comprising React 19, TypeScript, Vite, Three.js, and Google Gemini API, interviewAI transforms passive interview preparation into an immersive, real-time interactive rehearsal.",
        space_after=8
    )

    # -------------------------------------------------------------
    # 4. PROBLEM STATEMENT & MOTIVATION
    # -------------------------------------------------------------
    add_heading_styled(doc, "4. Problem Statement & Motivation", level=1)
    add_paragraph_styled(
        doc,
        "Traditional placement preparation paradigms in engineering colleges suffer from significant structural bottlenecks:",
        space_after=4
    )
    add_bullet_point(doc, "Prohibitive Cost and Scalability Constraints", "One-on-one mock interviews conducted by industry professionals cost between Rs. 1,500 to Rs. 5,000 per hour, rendering regular practice financially unfeasible for most undergraduate engineering students.")
    add_bullet_point(doc, "Static and Disconnected Practice Tools", "Existing platforms like LeetCode and HackerRank focus strictly on competitive coding puzzles in isolation, failing to evaluate oral technical communication, verbal architectural explanations, or behavioral composure.")
    add_bullet_point(doc, "Superficial Generic Chatbot Wrappers", "Standard conversational LLMs (e.g., vanilla ChatGPT prompts) lack structured turn-taking, cannot evaluate speech delivery metrics (WPM, filler words, eye contact), and frequently succumb to predictable memorized interview question banks.")
    add_bullet_point(doc, "Absence of Objective Multi-Dimensional Analytics", "Candidates currently receive subjective, qualitative remarks (e.g., \"practice more\") rather than granular, quantitative radar analytics and targeted remediation roadmaps.")
    
    add_paragraph_styled(
        doc,
        "Therefore, there is an imperative academic and industrial need for an integrated, multimodal, accessible, and automated platform that provides realistic, low-latency, resume-tailored interview simulations with rigorous behavioral and technical assessment.",
        bold_prefix="Problem Definition: ",
        space_after=8
    )

    # -------------------------------------------------------------
    # 5. OBJECTIVES OF THE PROPOSED PROJECT
    # -------------------------------------------------------------
    add_heading_styled(doc, "5. Objectives of the Proposed Project", level=1)
    add_paragraph_styled(doc, "The key objectives of interviewAI are defined as follows:", space_after=4)
    
    add_bullet_point(doc, "1. Automated Resume Ingestion & Profile Parsing", "To integrate seamlessly with ResumeX (resumex.spherehive.in) to extract applicant technical stacks, project architectures, and experience parameters for hyper-personalized interview configuration.")
    add_bullet_point(doc, "2. Adaptive Dynamic Questioning & Anti-Memorization", "To design an intelligent prompt orchestration pipeline leveraging Google Gemini 2.5 LLMs that generates non-repetitive, dynamically branching questions across four difficulty tiers (Easy, Medium, Hard, Expert) based on candidate response completeness.")
    add_bullet_point(doc, "3. Real-Time Multimodal Behavioral Coaching", "To engineer continuous client-side speech and vision processing pipelines using the Web Speech API and MediaStream vision tracking to monitor Words Per Minute (WPM), speech filler word density (\"um\", \"uh\", \"like\"), and eye-contact stability.")
    add_bullet_point(doc, "4. 3D Holographic AI Interviewer Interface", "To render a responsive 3D interactive avatar using Three.js, React Three Fiber, and WebGL with synchronized speech synthesis (Text-to-Speech) and visual presence to simulate an authentic panel environment.")
    add_bullet_point(doc, "5. Integrated Live Coding Sandbox", "To provide an embedded in-browser code editor supporting syntax analysis, live execution, and algorithmic complexity evaluation for software engineering roles.")
    add_bullet_point(doc, "6. Comprehensive Post-Interview Radar Assessment & Study Guide", "To compute weighted objective scores across Technical Accuracy, Communication Clarity, Problem Solving, and Confidence, generating a full diagnostic dashboard with timestamped transcript replays and personalized remedial study guides.")

    # -------------------------------------------------------------
    # 6. EXISTING SYSTEM VS. PROPOSED SYSTEM
    # -------------------------------------------------------------
    add_heading_styled(doc, "6. Existing System vs. Proposed System", level=1)
    add_paragraph_styled(
        doc,
        "To highlight the technical innovation and superiority of interviewAI, a comparative matrix benchmarked against existing industry solutions is presented below:",
        space_after=6
    )

    tbl_comp = doc.add_table(rows=7, cols=5)
    comp_headers = ["Evaluation Metric", "Human Mock Panels", "Coding Judges (LeetCode)", "Generic LLM Prompts", "interviewAI (Proposed)"]
    for idx, h in enumerate(comp_headers):
        tbl_comp.cell(0, idx).paragraphs[0].text = h
        
    comp_data = [
        ("Resume Alignment", "Variable / Manual", "None (Static Puzzles)", "Manual Copy-Paste", "Direct ResumeX Ingestion"),
        ("Multimodal Audio/Video", "Subjective Observation", "None", "None (Text Only)", "Automated WPM, Fillers, Gaze"),
        ("Live 3D Presence", "Video Call (High Bandwidth)", "None", "None (Text Chat)", "Interactive 3D Three.js Avatar"),
        ("Anti-Memorization", "Dependent on Interviewer", "Fixed Questions", "Predictable Patterns", "Dynamic Gemini Validation Engine"),
        ("Interactive Code Sandbox", "Third-party screen share", "Static Test Cases", "No Execution", "Embedded Live Code Sandbox"),
        ("Scalability & Cost", "Low / High Cost", "High / Freemium", "Moderate / Token Costs", "High Scalability / Accessible")
    ]
    for r_idx, r_data in enumerate(comp_data, start=1):
        for c_idx, val in enumerate(r_data):
            cell = tbl_comp.cell(r_idx, c_idx)
            cell.paragraphs[0].text = val
            if c_idx in (1, 2, 3, 4):
                cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    set_table_styling(tbl_comp, [1.4, 1.3, 1.35, 1.35, 1.37])

    # -------------------------------------------------------------
    # 7. SYSTEM ARCHITECTURE & METHODOLOGY
    # -------------------------------------------------------------
    add_heading_styled(doc, "7. System Architecture & Methodology", level=1)
    add_paragraph_styled(
        doc,
        "The architecture of interviewAI is built around a decoupled, modular, reactive paradigm designed to ensure client-side security, minimal API latency, and realistic user experience. The operational data flow unfolds through six cohesive stages:",
        space_after=4
    )

    add_bullet_point(doc, "A. Ingestion & Profile Parsing Layer", "Ingests candidate profiles, parsed resumes, and job descriptions exported from ResumeX. Extracts key entities including programming languages, frameworks, architectural patterns, and project deliverables into a structured JSON configuration.")
    add_bullet_point(doc, "B. Dynamic AI Orchestration & Anti-Memorization Engine", "Orchestrates prompts to Google Gemini API (gemini-2.5-pro and gemini-2.5-flash). Employs specialized system prompt instructions for diverse interviewer personas (Strict, Friendly, Socratic, Behavioral). Evaluates incoming answers in real time and formulates adaptive probing follow-ups.")
    add_bullet_point(doc, "C. Multimodal Sensory & Coaching Pipeline", "Runs entirely on the client browser. Utilizes Web Speech API for real-time continuous Speech-to-Text (STT) and Speech Synthesis (TTS). An audio processor monitors syllable cadence to calculate Words Per Minute (WPM) and matches vocal filler tokens. The MediaStream video pipeline tracks facial gaze vector stability.")
    add_bullet_point(doc, "D. 3D Holographic Rendering Layer", "Built using Three.js and React Three Fiber. Renders an interactive 3D AI interviewer avatar with ambient lighting, procedural breathing animations, and audio-synchronized lip motion inside an immersive glassmorphism chamber.")
    add_bullet_point(doc, "E. Live Code Execution Sandbox", "Provides a browser-based Monaco/CodeMirror editor where software engineering candidates can write and execute algorithms in languages such as Python, JavaScript, and Java during technical coding rounds.")
    add_bullet_point(doc, "F. Assessment, Radar Analytics & Remediation Engine", "Aggregates turn-by-turn evaluation scores across four dimensions: Technical Accuracy, Communication Clarity, Problem Solving, and Behavioral Confidence. Generates an interactive post-interview dashboard featuring radar graphs, timestamped transcript reviews, and a targeted study curriculum.")

    # -------------------------------------------------------------
    # 8. MODULE-WISE FUNCTIONAL SPECIFICATIONS
    # -------------------------------------------------------------
    add_heading_styled(doc, "8. Module-Wise Functional Specifications", level=1)
    add_paragraph_styled(doc, "The platform is composed of seven decoupled, highly robust functional modules:", space_after=4)

    add_bullet_point(doc, "Module 1: ResumeX Profile & ATS Bridge", "Imports validated candidate profiles directly from ResumeX (resumex.spherehive.in). Parses extracted project stacks, university coursework, and claimed technical proficiencies into structured prompt constraints to prevent irrelevant questioning.")
    add_bullet_point(doc, "Module 2: Dynamic Question Generator & Anti-Memorization Engine", "Constructs prompt context with prior question histories, difficulty levels (1-5), and company interviewing rubrics (e.g., Google, Amazon, Startup style). Implements regex and semantic similarity filters to reject canned LeetCode/interview-guide memorized questions, forcing candidates to explain fundamental concepts.")
    add_bullet_point(doc, "Module 3: Real-Time Multimodal Behavioral Coach", "Tracks live speech pacing in Words Per Minute (optimal threshold: 120-150 WPM) and identifies linguistic filler words (\"um\", \"uh\", \"like\", \"you know\", \"basically\"). Uses MediaStream camera feeds to calculate attention continuity and gaze stability.")
    add_bullet_point(doc, "Module 4: 3D Conversational Interview Avatar", "Renders a Three.js WebGL holographic interviewer with interactive particle systems, reactive shader effects, and dynamic facial expressions reflecting interview tension or encouragement.")
    add_bullet_point(doc, "Module 5: Interactive Live Coding & Algorithmic Sandbox", "Equips technical interviews with an embedded code editor supporting syntax highlighting, error tracing, test execution, and Big-O runtime analysis.")
    add_bullet_point(doc, "Module 6: Dual Mode Architecture (Candidate vs. Recruiter)", "Provides a candidate self-improvement simulator with relaxed time constraints and live coaching nudges, as well as a recruiter screening mode with strict countdown timers and automated hire probability scoring.")
    add_bullet_point(doc, "Module 7: Multi-Dimensional Radar Analytics & Study Guide Engine", "Computes comprehensive radar chart metrics across 4 core competency vectors. Pinpoints exact timestamps where candidates exhibited technical hesitation or miscommunication, and synthesizes tailored study guides with recommended documentation and practice exercises.")

    # -------------------------------------------------------------
    # 9. HARDWARE & SOFTWARE REQUIREMENTS
    # -------------------------------------------------------------
    add_heading_styled(doc, "9. Hardware & Software Requirements", level=1)
    add_paragraph_styled(doc, "The technical prerequisites for development and deployment are tabulated below:", space_after=4)

    tbl_req = doc.add_table(rows=10, cols=3)
    req_headers = ["Category", "Subsystem / Layer", "Specification & Tools"]
    for idx, h in enumerate(req_headers):
        tbl_req.cell(0, idx).paragraphs[0].text = h

    req_data = [
        ("Frontend Framework", "User Interface & State", "React 19, TypeScript, Vite, Tailwind CSS, Framer Motion"),
        ("3D Graphics & Rendering", "Interactive Hologram", "Three.js, @react-three/fiber, @react-three/drei, GSAP"),
        ("Artificial Intelligence", "LLM Reasoning Engine", "Google Gemini 2.5 Pro & Flash via Google GenAI SDK"),
        ("Speech & Audio Processing", "STT & TTS Pipelines", "Web Speech API (SpeechRecognition, SpeechSynthesis), Web Audio API"),
        ("Vision Processing", "Gaze & Attention Tracking", "HTML5 MediaStream API, Canvas 2D Feature Tracker"),
        ("Resume Ingestion", "Career Platform Bridge", "ResumeX API Integration (resumex.spherehive.in JSON/PDF parser)"),
        ("Development Environment", "IDE & Runtime", "VS Code, Node.js v20+, npm/pnpm, Git Version Control"),
        ("Hardware (Development)", "Workstation Specs", "Intel Core i5 / AMD Ryzen 5, 8GB+ RAM, Integrated/Dedicated GPU"),
        ("Hardware (Client/User)", "Minimum Client Device", "Modern PC/Laptop with 4GB RAM, Webcam, Microphone, WebGL Browser")
    ]
    for r_idx, r_data in enumerate(req_data, start=1):
        for c_idx, val in enumerate(r_data):
            cell = tbl_req.cell(r_idx, c_idx)
            cell.paragraphs[0].text = val
            if c_idx == 0:
                cell.paragraphs[0].runs[0].font.bold = True

    set_table_styling(tbl_req, [1.8, 1.8, 3.17])

    # -------------------------------------------------------------
    # 10. PROJECT WORK BREAKDOWN & TIMELINE
    # -------------------------------------------------------------
    add_heading_styled(doc, "10. Project Work Breakdown & Timeline", level=1)
    add_paragraph_styled(doc, "The project is planned across the 5th semester mini project curriculum following agile milestones:", space_after=4)

    tbl_time = doc.add_table(rows=7, cols=4)
    time_headers = ["Phase", "Milestone / Activity", "Key Deliverables", "Target Timeline"]
    for idx, h in enumerate(time_headers):
        tbl_time.cell(0, idx).paragraphs[0].text = h

    time_data = [
        ("Phase I", "Literature Review & SRS", "System Requirements Specification & Architecture Design", "Weeks 1 - 2"),
        ("Phase II", "ResumeX Ingestion & Taxonomy", "Resume parser module & Interview taxonomy classification", "Weeks 3 - 4"),
        ("Phase III", "Gemini LLM Prompt Pipeline", "Anti-memorization engine & Dynamic turn generation", "Weeks 5 - 6"),
        ("Phase IV", "Multimodal Coach & 3D Avatar", "Web Speech STT/TTS, WPM/Filler tracker, Three.js avatar", "Weeks 7 - 8"),
        ("Phase V", "Live Coding & Dual Mode Setup", "In-browser sandbox, Recruiter vs. Candidate modes", "Weeks 9 - 10"),
        ("Phase VI", "Analytics Dashboard & Testing", "Radar metrics, Remedial study guide, Final Project Report", "Weeks 11 - 12")
    ]
    for r_idx, r_data in enumerate(time_data, start=1):
        for c_idx, val in enumerate(r_data):
            cell = tbl_time.cell(r_idx, c_idx)
            cell.paragraphs[0].text = val
            if c_idx in (0, 3):
                cell.paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    set_table_styling(tbl_time, [0.95, 2.3, 2.32, 1.2])

    # -------------------------------------------------------------
    # 11. TESTING & VALIDATION STRATEGY
    # -------------------------------------------------------------
    add_heading_styled(doc, "11. Testing & Validation Strategy", level=1)
    add_paragraph_styled(doc, "To ensure high technical reliability and assessment validity, the platform undergoes four testing regimes:", space_after=4)
    add_bullet_point(doc, "1. Anti-Memorization & Prompt Evaluation", "Benchmarking Gemini 2.5 responses against standard online interview question dumps to confirm that questions demand conceptual reasoning rather than memorized code regurgitation.")
    add_bullet_point(doc, "2. Speech & Audio Processing Latency", "Ensuring client-side Web Speech recognition and audio analysis execute with under 200 milliseconds of latency, preventing conversational disjoints.")
    add_bullet_point(doc, "3. Multimodal Tracking Precision", "Validating WPM calculations and filler word regex matching against manual audio transcripts across varied Indian English accents.")
    add_bullet_point(doc, "4. User Acceptance Testing (UAT)", "Conducting pilot interview sessions with pre-final year engineering students at KVGCE to assess usability, psychological realism, and feedback efficacy.")

    # -------------------------------------------------------------
    # 12. EXPECTED DELIVERABLES & OUTCOMES
    # -------------------------------------------------------------
    add_heading_styled(doc, "12. Expected Deliverables & Outcomes", level=1)
    add_bullet_point(doc, "1. Deployable Web Application", "A production-grade, highly responsive web application accessible to students and recruiters with zero software installation required.")
    add_bullet_point(doc, "2. Integrated ResumeX Career Suite", "Complete operational synergy with ResumeX (resumex.spherehive.in), establishing a seamless funnel from ATS resume creation to mock interview evaluation.")
    add_bullet_point(doc, "3. Multimodal Analytics Engine", "Automated real-time speech telemetry (WPM, filler frequency) and visual engagement metrics delivered without high-latency server roundtrips.")
    add_bullet_point(doc, "4. Objective Assessment Dashboard", "Interactive visual feedback with 4-pillar radar charts, granular timestamped transcript reviews, and curated study modules for targeted revision.")
    add_bullet_point(doc, "5. Standardized Mini Project Documentation", "Comprehensive project documentation adhering to VTU guidelines, including SRS, Design Document, Test Logs, and Final Project Report.")

    # -------------------------------------------------------------
    # 13. SOCIETAL & ACADEMIC RELEVANCE
    # -------------------------------------------------------------
    add_heading_styled(doc, "13. Societal & Academic Relevance", level=1)
    add_paragraph_styled(
        doc,
        "interviewAI directly addresses the employability crisis faced by rural and semi-urban engineering graduates. By providing equitable, free-of-cost, high-caliber interview practice, it democratizes placement training regardless of economic background. Within the academic framework of VTU, this mini project instills critical engineering competencies, including real-time multimodal API integration, modern single-page application (SPA) architecture, prompt engineering with cutting-edge LLMs, and UX design with 3D computer graphics.",
        space_after=8
    )

    # -------------------------------------------------------------
    # 14. REFERENCES
    # -------------------------------------------------------------
    add_heading_styled(doc, "14. References", level=1)
    refs = [
        "[1] Google DeepMind, \"Gemini 2.5 Technical Report: Advancing Multimodal Reasoning and Low-Latency Agentic Models,\" Tech. Rep., Google Research, 2025.",
        "[2] Sphere Hive Student Community, \"ResumeX: ATS-Compliant Resume Engineering and Skill Taxonomy Platform,\" KVGCE Innovation Hub, https://resumex.spherehive.in, 2024.",
        "[3] W3C Web Real-Time Communications Working Group, \"Web Speech API Specification,\" W3C Recommendation, 2023.",
        "[4] R. Cabello et al., \"Three.js: A JavaScript 3D Library for WebGL Rendering,\" https://threejs.org, 2024.",
        "[5] J. Smith and A. Sharma, \"Automated Assessment of Technical Interview Communication Using Multimodal Speech and Vision Cues,\" IEEE Transactions on Learning Technologies, vol. 16, no. 4, pp. 512–525, 2023.",
        "[6] Visvesvaraya Technological University (VTU), \"Guidelines for Mini Project Work for 5th Semester Computer Science and Engineering Curriculum,\" VTU Belagavi, 2024."
    ]
    for ref in refs:
        p_ref = doc.add_paragraph()
        p_ref.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p_ref.paragraph_format.space_before = Pt(0)
        p_ref.paragraph_format.space_after = Pt(2)
        p_ref.paragraph_format.line_spacing = 1.1
        r_ref = p_ref.add_run(ref)
        r_ref.font.name = "Times New Roman"
        r_ref.font.size = Pt(9)
        r_ref.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

    # -------------------------------------------------------------
    # 15. APPROVAL & SIGNATURE SHEET
    # -------------------------------------------------------------
    add_heading_styled(doc, "15. Faculty Approval & Verification Sheet", level=1)
    add_paragraph_styled(
        doc,
        "We hereby submit the mini project synopsis titled \"interviewAI: AI-Powered Smart Interview Helper & Real-Time Mock Interviewer Platform\" for formal review and approval by the Department Mini Project Evaluation Committee.",
        space_after=6
    )

    # Student Signature Table
    tbl_sig_students = doc.add_table(rows=5, cols=4)
    sig_stu_hdrs = ["USN", "Student Name", "Semester & Section", "Student Signature"]
    for idx, h in enumerate(sig_stu_hdrs):
        tbl_sig_students.cell(0, idx).paragraphs[0].text = h
    
    for r_idx, s in enumerate(students_data, start=1):
        tbl_sig_students.cell(r_idx, 0).paragraphs[0].text = s[1]
        tbl_sig_students.cell(r_idx, 1).paragraphs[0].text = s[2]
        tbl_sig_students.cell(r_idx, 2).paragraphs[0].text = s[3]
        tbl_sig_students.cell(r_idx, 3).paragraphs[0].text = ""
        tbl_sig_students.cell(r_idx, 0).paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        tbl_sig_students.cell(r_idx, 2).paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER

    set_table_styling(tbl_sig_students, [1.5, 2.3, 1.8, 1.17])

    # Spacing for faculty signatures
    p_fac_sp = doc.add_paragraph()
    p_fac_sp.paragraph_format.space_before = Pt(14)
    p_fac_sp.paragraph_format.space_after = Pt(4)

    # Faculty Signature Table
    tbl_fac = doc.add_table(rows=2, cols=3)
    
    cell_c1 = tbl_fac.cell(0, 0)
    cell_c2 = tbl_fac.cell(0, 1)
    cell_c3 = tbl_fac.cell(0, 2)
    
    for c in (cell_c1, cell_c2, cell_c3):
        p = c.paragraphs[0]
        p.paragraph_format.space_before = Pt(30) # Room for signature
        p.paragraph_format.space_after = Pt(2)
        r = p.add_run("_____________________________")
        r.font.color.rgb = RGBColor(0xA0, 0xAE, 0xC0)
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
    def set_fac_title(cell, name, designation, dept):
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(2)
        p.paragraph_format.space_after = Pt(1)
        p.paragraph_format.line_spacing = 1.1
        p.alignment = WD_ALIGN_PARAGRAPH.CENTER
        
        r1 = p.add_run(name + "\n")
        r1.font.name = "Times New Roman"
        r1.font.size = Pt(9.5)
        r1.font.bold = True
        r1.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
        
        r2 = p.add_run(designation + "\n")
        r2.font.name = "Times New Roman"
        r2.font.size = Pt(8.5)
        r2.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)
        
        r3 = p.add_run(dept)
        r3.font.name = "Times New Roman"
        r3.font.size = Pt(8.5)
        r3.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    set_fac_title(tbl_fac.cell(1, 0), "Prof. Venkatesh", "Mini Project Coordinator", "Dept. of CS&E, KVGCE")
    set_fac_title(tbl_fac.cell(1, 1), "Prof. Prithvi P C", "Mini Project Coordinator", "Dept. of CS&E, KVGCE")
    set_fac_title(tbl_fac.cell(1, 2), "Dr. Balapradeep K N", "Professor & HOD", "Dept. of CS&E, KVGCE")

    for row in tbl_fac.rows:
        for cell in row.cells:
            set_cell_borders(cell)
            set_cell_margins(cell, top=60, bottom=60, left=60, right=60)
            
    tbl_fac.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(tbl_fac.rows):
        for j, cell in enumerate(row.cells):
            cell.width = Inches(2.25)

    # Output file
    output_filename = "interviewAI_Mini_Project_Synopsis_5thSem_SecB.docx"
    doc.save(output_filename)
    print(f"Synopsis successfully saved to: {output_filename}")

if __name__ == "__main__":
    generate_synopsis_docx()
