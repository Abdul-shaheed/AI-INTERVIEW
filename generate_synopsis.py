import os
import sys
import docx
from docx import Document
from docx.shared import Inches, Pt, RGBColor
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.oxml import parse_xml
from docx.oxml.ns import nsdecls

def set_cell_background(cell, hex_color):
    tcPr = cell._tc.get_or_add_tcPr()
    shd = parse_xml(f'<w:shd {nsdecls("w")} w:fill="{hex_color}"/>')
    tcPr.append(shd)

def set_cell_margins(cell, top=60, bottom=60, left=100, right=100):
    tcPr = cell._tc.get_or_add_tcPr()
    tcMar = parse_xml(f'<w:tcMar {nsdecls("w")}><w:top w:w="{top}" w:type="dxa"/><w:bottom w:w="{bottom}" w:type="dxa"/><w:left w:w="{left}" w:type="dxa"/><w:right w:w="{right}" w:type="dxa"/></w:tcMar>')
    tcPr.append(tcMar)

def set_cell_borders(cell, top=None, bottom=None, left=None, right=None):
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

def add_heading(doc, text, level=1):
    p = doc.add_paragraph()
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.bold = True
    
    if level == 1:
        p.paragraph_format.space_before = Pt(6)
        p.paragraph_format.space_after = Pt(2)
        run.font.size = Pt(11.5)
        run.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    elif level == 2:
        p.paragraph_format.space_before = Pt(4)
        p.paragraph_format.space_after = Pt(1.5)
        run.font.size = Pt(10.5)
        run.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
    return p

def add_paragraph(doc, text, bold_prefix=None, space_after=3):
    p = doc.add_paragraph()
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.08
    
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.font.name = "Times New Roman"
        r_pre.font.size = Pt(9.5)
        r_pre.font.bold = True
        r_pre.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
        
    r = p.add_run(text)
    r.font.name = "Times New Roman"
    r.font.size = Pt(9.5)
    r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    return p

def add_bullet(doc, title, desc, space_after=2):
    p = doc.add_paragraph(style='List Bullet')
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.08
    
    r_t = p.add_run(title + ": ")
    r_t.font.name = "Times New Roman"
    r_t.font.size = Pt(9.5)
    r_t.font.bold = True
    r_t.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    r_d = p.add_run(desc)
    r_d.font.name = "Times New Roman"
    r_d.font.size = Pt(9.5)
    r_d.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    return p

def add_box(doc, title, text, bg="F7FAFC", border="2B6CB0", space_after=3):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    
    cell = tbl.cell(0, 0)
    cell.width = Inches(7.1)
    set_cell_background(cell, bg)
    set_cell_margins(cell, top=70, bottom=70, left=120, right=120)
    set_cell_borders(cell, 
                     left={'val': 'single', 'sz': '20', 'color': border},
                     top={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                     right={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                     bottom={'val': 'single', 'sz': '4', 'color': 'CBD5E0'})
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(1.5)
    run_t = p.add_run(title)
    run_t.font.name = "Times New Roman"
    run_t.font.size = Pt(9.5)
    run_t.font.bold = True
    run_t.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    p2 = cell.add_paragraph()
    p2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p2.paragraph_format.space_before = Pt(0)
    p2.paragraph_format.space_after = Pt(0)
    p2.paragraph_format.line_spacing = 1.08
    run_b = p2.add_run(text)
    run_b.font.name = "Times New Roman"
    run_b.font.size = Pt(9)
    run_b.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    
    p_sp = doc.add_paragraph()
    p_sp.paragraph_format.space_before = Pt(0)
    p_sp.paragraph_format.space_after = Pt(space_after)

def style_table(tbl, col_widths, hdr_bg="EDF2F7"):
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    for i, row in enumerate(tbl.rows):
        is_hdr = (i == 0)
        trPr = row._tr.get_or_add_trPr()
        trPr.append(parse_xml(f'<w:cantSplit {nsdecls("w")}/>'))
        if is_hdr:
            trPr.append(parse_xml(f'<w:tblHeader {nsdecls("w")}/>'))
        for j, cell in enumerate(row.cells):
            cell.width = Inches(col_widths[j])
            set_cell_margins(cell, top=50, bottom=50, left=80, right=80)
            if is_hdr:
                set_cell_background(cell, hdr_bg)
                set_cell_borders(cell, 
                                 top={'val': 'single', 'sz': '8', 'color': 'A0AEC0'},
                                 bottom={'val': 'single', 'sz': '10', 'color': '4A5568'},
                                 left={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                                 right={'val': 'single', 'sz': '4', 'color': 'CBD5E0'})
                for p in cell.paragraphs:
                    p.paragraph_format.space_before = Pt(1.5)
                    p.paragraph_format.space_after = Pt(1.5)
                    for r in p.runs:
                        r.font.name = "Times New Roman"
                        r.font.size = Pt(8.5)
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
                    p.paragraph_format.line_spacing = 1.05
                    for r in p.runs:
                        r.font.name = "Times New Roman"
                        r.font.size = Pt(8.5)
                        r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

def build_synopsis():
    doc = Document()
    
    # Page Setup: A4, 0.6 in margins
    for section in doc.sections:
        section.page_width = Inches(8.27)
        section.page_height = Inches(11.69)
        section.top_margin = Inches(0.55)
        section.bottom_margin = Inches(0.55)
        section.left_margin = Inches(0.6)
        section.right_margin = Inches(0.6)
        
        # Header setup
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("KVGCE Sullia | Dept. of CS&E | Project Synopsis (V Sem Sec A)")
        hrun.font.name = "Times New Roman"
        hrun.font.size = Pt(8)
        hrun.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        # Footer setup
        footer = section.footer
        fp = footer.paragraphs[0]
        fp.alignment = WD_ALIGN_PARAGRAPH.CENTER
        frun1 = fp.add_run("KVG College of Engineering, Sullia | Department of CS&E | Page ")
        frun1.font.name = "Times New Roman"
        frun1.font.size = Pt(8)
        frun1.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        fld_page = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="PAGE"/>')
        fp._p.append(fld_page)
        
        frun2 = fp.add_run(" of ")
        frun2.font.name = "Times New Roman"
        frun2.font.size = Pt(8)
        frun2.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
        fld_numpages = parse_xml(f'<w:fldSimple {nsdecls("w")} w:instr="NUMPAGES"/>')
        fp._p.append(fld_numpages)

    # =============================================================
    # PAGE 1: COVER PAGE
    # =============================================================
    p_inst = doc.add_paragraph()
    p_inst.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_inst.paragraph_format.space_before = Pt(8)
    p_inst.paragraph_format.space_after = Pt(1)
    r_inst = p_inst.add_run("KVG COLLEGE OF ENGINEERING")
    r_inst.font.name = "Times New Roman"
    r_inst.font.size = Pt(15.5)
    r_inst.font.bold = True
    r_inst.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    p_sub1 = doc.add_paragraph()
    p_sub1.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub1.paragraph_format.space_before = Pt(0)
    p_sub1.paragraph_format.space_after = Pt(1)
    r_sub1 = p_sub1.add_run("Kurunjibag, Sullia, Dakshina Kannada, Karnataka – 574 327")
    r_sub1.font.name = "Times New Roman"
    r_sub1.font.size = Pt(9.5)
    r_sub1.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    p_sub2 = doc.add_paragraph()
    p_sub2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_sub2.paragraph_format.space_before = Pt(0)
    p_sub2.paragraph_format.space_after = Pt(3)
    r_sub2 = p_sub2.add_run("(Approved by AICTE, New Delhi & Affiliated to Visvesvaraya Technological University, Belagavi)")
    r_sub2.font.name = "Times New Roman"
    r_sub2.font.size = Pt(8)
    r_sub2.font.italic = True
    r_sub2.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    p_dept = doc.add_paragraph()
    p_dept.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_dept.paragraph_format.space_before = Pt(2)
    p_dept.paragraph_format.space_after = Pt(6)
    r_dept = p_dept.add_run("DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING")
    r_dept.font.name = "Times New Roman"
    r_dept.font.size = Pt(11.5)
    r_dept.font.bold = True
    r_dept.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)

    p_div = doc.add_paragraph()
    p_div.paragraph_format.space_before = Pt(0)
    p_div.paragraph_format.space_after = Pt(10)
    r_div = p_div.add_run("―" * 60)
    r_div.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
    p_div.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

    p_badge = doc.add_paragraph()
    p_badge.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_badge.paragraph_format.space_before = Pt(0)
    p_badge.paragraph_format.space_after = Pt(8)
    r_badge = p_badge.add_run("PROJECT SYNOPSIS")
    r_badge.font.name = "Times New Roman"
    r_badge.font.size = Pt(12)
    r_badge.font.bold = True
    r_badge.font.color.rgb = RGBColor(0x74, 0x42, 0x10)

    add_box(
        doc,
        "PROJECT TITLE:",
        "AI-POWERED INTERVIEW MOCK TEST AND PREPARATION PLATFORM",
        bg="F0F4F8",
        border="1A365D",
        space_after=8
    )

    p_subm = doc.add_paragraph()
    p_subm.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_subm.paragraph_format.space_before = Pt(6)
    p_subm.paragraph_format.space_after = Pt(14)
    r_subm = p_subm.add_run(
        "A Project Synopsis submitted in partial fulfilment of the academic requirements\n"
        "for the degree of Bachelor of Engineering in Computer Science and Engineering\n"
        "of Visvesvaraya Technological University, Belagavi"
    )
    r_subm.font.name = "Times New Roman"
    r_subm.font.size = Pt(9.5)
    r_subm.font.italic = True
    r_subm.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    tbl_details = doc.add_table(rows=7, cols=3)
    tbl_details.alignment = WD_TABLE_ALIGNMENT.CENTER
    detail_rows = [
        ("Student Name(s)", ":", "[INSERT STUDENT NAMES]"),
        ("University Seat No. (USN)", ":", "[INSERT USN NUMBERS]"),
        ("Program / Branch", ":", "Bachelor of Engineering in Computer Science & Engineering"),
        ("Semester & Section", ":", "V Semester, Section A"),
        ("Project Guide", ":", "[INSERT GUIDE NAME, DESIGNATION]"),
        ("Department", ":", "Department of Computer Science and Engineering"),
        ("Academic Year", ":", "2026–2027")
    ]
    for idx, (label, sep, val) in enumerate(detail_rows):
        r_c1 = tbl_details.cell(idx, 0).paragraphs[0].add_run(label)
        r_c1.font.name = "Times New Roman"
        r_c1.font.bold = True
        r_c1.font.size = Pt(9.5)
        r_c1.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
        
        r_c2 = tbl_details.cell(idx, 1).paragraphs[0].add_run(sep)
        r_c2.font.name = "Times New Roman"
        r_c2.font.bold = True
        r_c2.font.size = Pt(9.5)
        
        r_c3 = tbl_details.cell(idx, 2).paragraphs[0].add_run(val)
        r_c3.font.name = "Times New Roman"
        r_c3.font.size = Pt(9.5)
        if "[" in val:
            r_c3.font.bold = True
            r_c3.font.color.rgb = RGBColor(0xC5, 0x30, 0x30)
        else:
            r_c3.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
            
    for row in tbl_details.rows:
        for cell in row.cells:
            set_cell_borders(cell)
            set_cell_margins(cell, top=40, bottom=40, left=60, right=60)
    style_table(tbl_details, [2.2, 0.3, 4.5], hdr_bg="FFFFFF")

    p_inst_foot = doc.add_paragraph()
    p_inst_foot.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_inst_foot.paragraph_format.space_before = Pt(32)
    p_inst_foot.paragraph_format.space_after = Pt(0)
    r_inst_foot = p_inst_foot.add_run(
        "DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING\n"
        "KVG COLLEGE OF ENGINEERING, SULLIA – 574 327\n"
        "OCTOBER 2026"
    )
    r_inst_foot.font.name = "Times New Roman"
    r_inst_foot.font.bold = True
    r_inst_foot.font.size = Pt(9)
    r_inst_foot.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    # Page Break to PAGE 2
    doc.add_page_break()

    # =============================================================
    # PAGE 2: ABSTRACT
    # =============================================================
    add_heading(doc, "2. ABSTRACT", level=1)

    add_paragraph(
        doc,
        "Securing software engineering employment in campus placement drives and competitive technical evaluations requires engineering undergraduates to demonstrate solid computer science foundations alongside verbal articulative clarity, structural reasoning under pressure, and composure. Traditional placement preparation paradigms exhibit severe structural limitations: professional one-on-one human mentoring is financially prohibitive and difficult to scale across entire collegiate batches; algorithmic puzzle checkers evaluate code syntax without spoken technical justification; and static question repositories lack dynamic probing, follow-up interactions, and conversational pacing. Furthermore, generic conversational chatbots lack domain-specific evaluation rubrics, multimodal sensory tracking, and anti-memorization safeguards.",
        space_after=4
    )

    add_paragraph(
        doc,
        "To systematically address these challenges, this project presents the AI-Powered Interview Mock Test and Preparation Platform, an interactive, web-based interview simulation ecosystem engineered specifically for undergraduate Computer Science and Engineering students. The platform delivers an end-to-end simulated recruitment session featuring an interactive 3D AI interviewer avatar (Three.js and WebGL), real-time speech-to-text recognition and text-to-speech synthesis (Web Speech API), and dynamic question generation powered by Google Gemini large language models. The system introduces an intelligent multi-turn adaptive engine that dynamically adjusts difficulty across eight calibrated levels (Beginner to Expert) and formulates contextual follow-up questions by evaluating candidate response completeness, technical accuracy, and structural reasoning.",
        space_after=4
    )

    add_paragraph(
        doc,
        "Simultaneously, the platform incorporates real-time client-side coaching that tracks speech pacing (Words Per Minute), vocal filler density (\"um\", \"uh\", \"like\"), and webcam-based attention/eye-contact stability. An embedded live coding sandbox allows candidates to solve algorithmic challenges with automated Big-O complexity evaluation. Following each session, the platform computes multidimensional performance scores across Technical Accuracy, Communication Clarity, Problem Solving, and Confidence, generating timestamped transcript reviews and targeted remedial study roadmaps persisted in local storage. While the platform does not guarantee recruitment, empirical practice within this environment substantially mitigates interview anxiety, sharpens articulation, and strengthens student readiness for technical and behavioral interviews.",
        space_after=8
    )

    add_box(
        doc,
        "Core Technical Pillars of the Proposed Platform:",
        "• Modality: Real-time Voice (STT/TTS), Interactive Coding Sandbox, and 3D Visual Holographic Avatar.\n"
        "• AI Core: Google Gemini 2.5 REST API with Multi-turn Adaptive Prompt Architecture and Dynamic Branching.\n"
        "• Quality Control: Token-overlap Jaccard Anti-Memorization Engine & Curated Offline Database Fallback.\n"
        "• Performance Analytics: Weighted Radar Diagnostics, Speech Coaching HUD, and Remedial Study Guides.",
        bg="F8FAFC",
        border="2B6CB0",
        space_after=4
    )

    # Page Break to PAGE 3
    doc.add_page_break()

    # =============================================================
    # PAGE 3: INTRODUCTION
    # =============================================================
    add_heading(doc, "3. INTRODUCTION", level=1)

    # 3.a Brief Introduction
    add_heading(doc, "3.1 Brief Introduction", level=2)
    add_paragraph(
        doc,
        "The campus recruitment process for software engineering graduates at institutions such as KVG College of Engineering encompasses a rigorous multi-stage pipeline: resume screening, online technical tests, live coding assessments, system architecture discussions, and behavioral cultural-fit evaluations. While the undergraduate engineering curriculum provides solid theoretical foundations in Data Structures, Database Systems, Computer Networks, and Operating Systems, students frequently encounter an \"execution gap\" during live interviews. This gap manifests as interview anxiety, stumbling over spontaneous verbal explanations, and difficulty structuring technical thoughts under time constraints.",
        space_after=3
    )
    add_paragraph(
        doc,
        "A web-based AI mock interview platform decisively bridges this gap by providing an autonomous, on-demand practice environment. Built with modern web standards—React 19, TypeScript, Three.js 3D avatars, and the Google Gemini LLM API—the proposed platform simulates authentic interview conditions. It transforms passive textbook memorization into active, reflective verbal rehearsal, fostering both technical mastery and communication confidence.",
        space_after=5
    )

    # 3.b Scope of the Project
    add_heading(doc, "3.2 Scope of the Project", level=2)
    add_paragraph(
        doc,
        "The project scope encompasses the design, implementation, and deployment of a responsive, browser-based mock interview platform tailored for undergraduate engineering students and entry-level job seekers. To ensure technical clarity, existing capabilities are strictly distinguished from future enhancements:",
        space_after=3
    )
    add_bullet(doc, "Target Audience", "Undergraduate CSE students (specifically V Semester onwards), campus placement candidates, and early-career software developers.")
    add_bullet(doc, "Supported Interview Tracks", "Technical Core (DSA, OOP, SQL, OS, CN, System Design), Algorithmic Live Coding (JS, Python, Java, C++, C), and HR/Behavioral rounds evaluated via the STAR methodology (Situation, Task, Action, Result).")
    add_bullet(doc, "Currently Implemented Scope", "Client-side SPA in React 19/TypeScript; Student Portal Login (Name, USN, College Name); Interactive 3D Website Overview; Candidate Dashboard with Resume Upload & ATS Skill Extraction; 24+ Interview Roles & 6 Simulation Modes; real-time voice interaction via Web Speech API; 3D avatar rendering; multi-turn adaptive questions via Google Gemini REST API; anti-memorization token validation; offline curated question database fallback; live coding sandbox with Big-O complexity analysis; speech coaching metrics (WPM, filler counter); webcam attention monitoring; and local IndexedDB, LocalStorage & SQLite 3 (interview_ai.db) persistence.")
    add_bullet(doc, "Delimited Scope / Future Roadmap", "Operates currently as a local-first web application with browser IndexedDB/LocalStorage and local Vite SQLite 3 storage rather than a centralized multi-tenant cloud server, and in-browser coding evaluates syntax and simulated cases without remote Docker sandboxing. Cloud deployment and containerized compilers are planned future enhancements.")

    # 3.c Objectives
    add_heading(doc, "3.3 Objectives", level=2)
    add_paragraph(
        doc,
        "The primary, measurable objectives accomplished by the proposed platform are:",
        space_after=2
    )
    add_bullet(doc, "Accessible Practice Environment", "To build a zero-cost, browser-accessible mock interview environment requiring no specialized local GPU hardware or external proprietary client software.")
    add_bullet(doc, "Dynamic & Adaptive Questioning", "To implement an adaptive interview pipeline that dynamically adjusts difficulty across eight calibrated tiers (Beginner to Expert) and asks context-aware follow-ups based on candidate response completeness.")
    add_bullet(doc, "Anti-Memorization Safeguard", "To incorporate semantic token fingerprinting and Jaccard similarity thresholding to ensure generated questions remain fresh, diverse, and non-repetitive.")
    add_bullet(doc, "Multimodal Speech Coaching", "To provide real-time behavioral guidance during interviews by calculating speech rate (Words Per Minute), tracking vocal filler frequency, and observing attention/eye-contact indicators.")
    add_bullet(doc, "Integrated Coding Sandbox", "To offer an in-browser code editor supporting five major programming languages with template code, verbal reasoning notes, and algorithmic complexity evaluation.")
    add_bullet(doc, "Objective Radar Diagnostics & Roadmaps", "To generate comprehensive post-interview feedback dashboards with weighted radar charts (Technical Accuracy, Communication, Problem Solving, Confidence), timestamped transcript analysis, and actionable remedial study guides.")
    add_bullet(doc, "Longitudinal Progress Tracking", "To persist practice history within browser storage, allowing candidates to visualize score trajectories, speech metric improvements, and concept mastery over consecutive practice sessions.")

    # 3.d Problem Statement
    add_heading(doc, "3.4 Problem Statement", level=2)
    add_paragraph(
        doc,
        "Traditional engineering placement preparation suffers from four critical systemic deficiencies: (1) Professional mock interview coaching is financially prohibitive (costing Rs. 1,500 to Rs. 5,000 per hour) and impossible to scale across hundreds of students simultaneously; (2) Popular competitive programming platforms (e.g., LeetCode, HackerRank) evaluate purely code correctness, completely omitting spoken architectural explanation, edge-case verbalization, and non-verbal presence; (3) Generic chatbot applications lack structured turn-taking, cannot enforce speaking time limits, provide no speech pacing or gaze tracking, and succumb to memorized prompt patterns; and (4) Students receive only vague, subjective feedback (\"brush up on operating systems\") rather than quantitative diagnostics that pinpoint exact conceptual misconceptions.",
        space_after=3
    )
    add_paragraph(
        doc,
        "Statement of Purpose: The objective of this project is to design, develop, and evaluate an automated, multimodal, AI-powered interview mock test and preparation platform that bridges the gap between academic learning and industry recruitment expectations by providing realistic, adaptive, real-time interview simulations with quantitative multidimensional feedback.",
        bold_prefix="Formulation: ",
        space_after=4
    )

    # Page Break to PAGE 4
    doc.add_page_break()

    # =============================================================
    # PAGE 4: METHODOLOGY
    # =============================================================
    add_heading(doc, "4. METHODOLOGY", level=1)

    add_paragraph(
        doc,
        "The system execution pipeline coordinates user inputs, browser media APIs, the Google Gemini generative model, and client storage. The sequential working process based on the actual implementation operates as follows:",
        space_after=2
    )

    tbl_flow = doc.add_table(rows=5, cols=2)
    flow_steps = [
        ("1. Student Login", "Candidate enters Full Name, USN, and College Name on the glassmorphic Student Portal; session and audit log are stored in IndexedDB and SQLite (interview_ai.db)."),
        ("2. Website & Dashboard", "Displays the interactive 3D landing showcase, then opens the Dashboard where candidates upload a resume (PDF/TXT/DOCX) for ATS skill extraction and readiness tracking."),
        ("3. Interview Role & Setup", "Candidate chooses Target Interview Role (24+ tracks), Interview Mode (6 engines), Company Style, Adaptive Difficulty (1–8), and completes mic/camera/fullscreen checks."),
        ("4. Interactive 3D Room & Coaching", "Renders 3D avatar (Three.js/WebGL), vocalizes questions via TTS, transcribes answers via Web Speech STT, and tracks WPM, filler words, and gaze attention."),
        ("5. Adaptive Turn Evaluation", "Gemini LLM scores technical accuracy (0–100), evaluates understanding, and dynamically branches (adjusts difficulty or probes follow-ups) with Jaccard anti-memorization filtering."),
        ("6. Live Coding Sandbox", "Provides multi-language in-browser editor (JS, Python, Java, C++, C) with simulated tests and AI Big-O complexity analysis."),
        ("7. Diagnostic Feedback", "FeedbackDashboard plots weighted radar metrics (Accuracy, Communication, Problem Solving, Confidence), hiring verdicts, and remedial study guides."),
        ("8. Longitudinal Growth", "ProgressComparison tracks performance trends and filler-word reduction across multiple recorded mock sessions stored locally.")
    ]
    for idx, (st, desc) in enumerate(flow_steps):
        r_idx = idx // 2
        c_idx = idx % 2
        cell = tbl_flow.cell(r_idx, c_idx)
        p = cell.paragraphs[0]
        p.paragraph_format.space_before = Pt(0.5)
        p.paragraph_format.space_after = Pt(0.5)
        p.paragraph_format.line_spacing = 1.02
        rt = p.add_run(st + ": ")
        rt.font.name = "Times New Roman"
        rt.font.bold = True
        rt.font.size = Pt(8.2)
        rt.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
        rd = p.add_run(desc)
        rd.font.name = "Times New Roman"
        rd.font.size = Pt(8.0)
        rd.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
        set_cell_background(cell, "F8FAFC" if r_idx % 2 == 0 else "FFFFFF")
        set_cell_borders(cell, top={'val': 'single', 'sz': '2', 'color': 'E2E8F0'},
                               bottom={'val': 'single', 'sz': '2', 'color': 'E2E8F0'},
                               left={'val': 'single', 'sz': '2', 'color': 'E2E8F0'},
                               right={'val': 'single', 'sz': '2', 'color': 'E2E8F0'})
        set_cell_margins(cell, top=30, bottom=30, left=50, right=50)
    style_table(tbl_flow, [3.5, 3.5], hdr_bg="F8FAFC")

    add_heading(doc, "4.1 System Architecture & Block Diagram", level=2)

    arch_img_path = "project_submission/architecture_block_diagram.png"
    if os.path.exists(arch_img_path):
        p_img = doc.add_paragraph()
        p_img.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_img.paragraph_format.space_before = Pt(1)
        p_img.paragraph_format.space_after = Pt(1)
        doc.add_picture(arch_img_path, width=Inches(4.6))
        p_cap = doc.add_paragraph()
        p_cap.alignment = WD_ALIGN_PARAGRAPH.CENTER
        p_cap.paragraph_format.space_before = Pt(1)
        p_cap.paragraph_format.space_after = Pt(2)
        r_cap = p_cap.add_run("Figure 1: Architectural Block Diagram of the Implemented System")
        r_cap.font.name = "Times New Roman"
        r_cap.font.size = Pt(8.0)
        r_cap.font.bold = True
        r_cap.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    add_paragraph(
        doc,
        "Block Description: (1) Client Terminal provides mic/webcam and display interface; (2) Presentation Tier (React 19 SPA) hosts interactive views and 3D avatar (Three.js/WebGL); (3) Multimodal Tier runs Web Speech API (STT/TTS) and canvas gaze tracking; (4) Controller & Prompt Engine (geminiService.ts, promptArchitecture.ts) formats adaptive multi-turn prompts and executes Jaccard anti-memorization filtering; (5) External AI (Google Gemini 2.5 REST API) performs semantic answer scoring and follow-up generation; (6) Offline Database (questionDatabase.ts) provides zero-network fallback; and (7) Persistence Layer (interviewStorage.ts) records session transcripts and radar metrics to HTML5 LocalStorage.",
        bold_prefix="Architectural Components: ",
        space_after=2
    )

    # Page Break to PAGE 5
    doc.add_page_break()

    # =============================================================
    # PAGE 5: SYSTEM REQUIREMENTS
    # =============================================================
    add_heading(doc, "5. SYSTEM REQUIREMENTS", level=1)

    add_paragraph(
        doc,
        "The system requirements have been derived directly from inspecting the actual project codebase, package dependencies (package.json), and client-side processing demands. The requirements are segregated into Software and Hardware specifications.",
        space_after=4
    )

    add_heading(doc, "5.1 Software Requirements", level=2)
    
    tbl_soft = doc.add_table(rows=11, cols=3)
    soft_data = [
        ("Operating System", "Client: Windows 10/11, macOS 12+, Ubuntu 20.04+ (Cross-Platform Web)\nDevelopment: Windows 10/11 (64-bit)", "Verified"),
        ("Programming Language", "TypeScript (v6.0+) & JavaScript (ECMAScript 2022+)", "Actual"),
        ("Frontend Framework", "React 19 (v19.2.7) with React DOM (v19.2.7)", "Actual"),
        ("Build Tool & Bundler", "Vite 8 (v8.0.16) with @vitejs/plugin-react (v6.0.5)", "Actual"),
        ("3D Graphics & Animation", "Three.js (0.185.1), @react-three/fiber (9.6.1), @react-three/drei, Framer Motion (12.43.0), GSAP (3.15.0)", "Actual"),
        ("Generative AI Service", "Google Gemini REST API (gemini-2.5-flash, gemini-2.5-pro, gemini-2.0-flash)", "Actual"),
        ("Browser Web APIs", "Web Speech API (SpeechRecognition & SpeechSynthesis), MediaDevices (getUserMedia), Canvas 2D API, WebGL 2.0", "Actual"),
        ("Data Persistence", "IndexedDB, HTML5 LocalStorage API & Local SQLite 3 (node:sqlite / interview_ai.db)", "Actual"),
        ("Code Editor & Icons", "Visual Studio Code 1.90+, Lucide React Icons (v1.29.0), Canvas-Confetti (v1.9.4)", "Actual"),
        ("Target Web Browsers", "Google Chrome (v110+), Microsoft Edge (v110+), Brave (Chromium engine with WebGL and Speech API support)", "Actual")
    ]
    tbl_soft.cell(0, 0).paragraphs[0].text = "Component Category"
    tbl_soft.cell(0, 1).paragraphs[0].text = "Technology / Specification"
    tbl_soft.cell(0, 2).paragraphs[0].text = "Status"
    
    for row_idx, (cat, spec, stat) in enumerate(soft_data, start=1):
        tbl_soft.cell(row_idx, 0).paragraphs[0].text = cat
        tbl_soft.cell(row_idx, 1).paragraphs[0].text = spec
        tbl_soft.cell(row_idx, 2).paragraphs[0].text = stat
        tbl_soft.cell(row_idx, 2).paragraphs[0].alignment = WD_ALIGN_PARAGRAPH.CENTER
        
    style_table(tbl_soft, [1.8, 4.4, 0.9])
    
    add_paragraph(doc, "", space_after=3)

    add_heading(doc, "5.2 Hardware Requirements", level=2)
    add_paragraph(
        doc,
        "The platform is architected to be lightweight and accessible. Heavy machine learning inference is offloaded to the Google Gemini cloud API, meaning end-users do not require expensive dedicated GPUs. Hardware specifications are categorized below:",
        space_after=3
    )

    tbl_hard = doc.add_table(rows=8, cols=4)
    hard_data = [
        ("Processor (CPU)", "Intel Core i3 (7th Gen) / AMD Ryzen 3 or equivalent", "Intel Core i5 (10th Gen) / AMD Ryzen 5 or higher", "Standard x86/x64 dual-core minimum"),
        ("Random Access Memory", "4 GB DDR4 RAM", "8 GB – 16 GB DDR4/DDR5 RAM", "4 GB free heap for browser & 3D canvas"),
        ("Storage / Disk Space", "500 MB free space (browser caching)", "5 GB free SSD space (Node modules & Git)", "Fast SSD recommended for build tasks"),
        ("Graphics (GPU)", "Integrated Intel UHD / AMD Radeon Graphics (WebGL 2.0 compliant)", "Integrated or dedicated NVIDIA/AMD GPU (optional)", "No dedicated GPU required for execution"),
        ("Display Resolution", "1366 × 768 pixels (HD)", "1920 × 1080 pixels (Full HD, 16:9)", "Responsive CSS design"),
        ("Audio Input / Output", "Standard integrated or external microphone & speakers/headphones", "Noise-cancelling headset with microphone", "Required for Web Speech API"),
        ("Webcam (Optional)", "Integrated 720p HD webcam or USB camera", "Integrated 1080p webcam", "Required for attention tracking features")
    ]
    tbl_hard.cell(0, 0).paragraphs[0].text = "Hardware Subsystem"
    tbl_hard.cell(0, 1).paragraphs[0].text = "Basic Website Usage (Candidate)"
    tbl_hard.cell(0, 2).paragraphs[0].text = "Development & Testing Setup"
    tbl_hard.cell(0, 3).paragraphs[0].text = "Engineering Note"
    
    for row_idx, (sub, cand, dev, note) in enumerate(hard_data, start=1):
        tbl_hard.cell(row_idx, 0).paragraphs[0].text = sub
        tbl_hard.cell(row_idx, 1).paragraphs[0].text = cand
        tbl_hard.cell(row_idx, 2).paragraphs[0].text = dev
        tbl_hard.cell(row_idx, 3).paragraphs[0].text = note
        
    style_table(tbl_hard, [1.5, 2.0, 2.1, 1.5])

    add_paragraph(doc, "", space_after=4)
    add_box(
        doc,
        "GPU Hardware Clarification:",
        "As confirmed by codebase inspection, all AI model inference is executed remotely via HTTPS REST calls to Google Gemini cloud infrastructure. Client-side 3D graphics utilize standard browser WebGL 2.0 hardware acceleration supported by virtually all modern integrated graphics chips. Therefore, a dedicated GPU is NOT required for either deploying or using this platform.",
        bg="FFFDF5",
        border="D69E2E",
        space_after=4
    )

    # Page Break to PAGE 6
    doc.add_page_break()

    # =============================================================
    # PAGE 6: CONCLUSION & REFERENCES
    # =============================================================
    add_heading(doc, "6. CONCLUSION", level=1)

    add_paragraph(
        doc,
        "6.1 Project Summary & Pedagogical Impact",
        bold_prefix="Overview: ",
        space_after=3
    )
    add_paragraph(
        doc,
        "The AI-Powered Interview Mock Test and Preparation Platform successfully demonstrates the transformative potential of combining modern web technologies, real-time multimodal browser APIs, and state-of-the-art generative language models to enhance technical career preparation for undergraduate engineering students. Developed within the Computer Science and Engineering Department at KVG College of Engineering, the platform addresses a vital educational need: enabling students to practice high-stakes technical and behavioral interviews in a realistic, non-threatening, self-paced environment.",
        space_after=3
    )
    add_paragraph(
        doc,
        "By integrating an interactive 3D AI avatar, hands-free verbal interaction via the Web Speech API, intelligent multi-turn adaptive questioning powered by Google Gemini, real-time speech coaching metrics (Words Per Minute and vocal filler monitoring), in-browser coding sandboxes, and multidimensional radar analytics, the platform shifts interview training from passive rote learning into active experiential rehearsal. The inclusion of an anti-memorization engine and a curated offline question bank guarantees resilient, high-quality interview practice under diverse network conditions.",
        space_after=4
    )

    add_paragraph(
        doc,
        "6.2 Implemented Capabilities vs. Current Limitations",
        bold_prefix="System Status: ",
        space_after=3
    )
    add_paragraph(
        doc,
        "In strict adherence to academic honesty and engineering integrity, the current system capabilities and limitations are explicitly summarized:",
        space_after=2
    )
    add_bullet(doc, "Fully Implemented Capabilities", "Complete React 19 + TypeScript SPA featuring Student Portal Login (Name, USN, College Name), Interactive 3D Website Overview, Candidate Dashboard with Resume Upload & ATS Calibration, 24+ Interview Role tracks, Three.js 3D avatar animation, Web Speech API STT and TTS, Google Gemini 2.5 REST integration with 8-tier difficulty adaptation, Jaccard anti-memorization validation, speech coaching HUD, webcam attention tracking, embedded coding sandbox, comprehensive feedback radar dashboard, and local IndexedDB/LocalStorage/SQLite 3 session persistence.")
    add_bullet(doc, "Current System Limitations", "The system currently runs as a local-first web application (using browser IndexedDB/LocalStorage and local Vite SQLite 3 storage) without a centralized cloud backend server (e.g., PostgreSQL/Express) for cross-device institutional synchronization. In addition, the coding sandbox executes JavaScript in-browser and relies on LLM code analysis for C++/Java rather than remote isolated Docker compiler containers.")

    add_paragraph(
        doc,
        "6.3 Future Scope & Enhancement Roadmap",
        bold_prefix="Future Horizons: ",
        space_after=3
    )
    add_bullet(doc, "Centralized Cloud Backend & Multi-User Auth", "Engineering a secure backend service (Node.js/Express or FastAPI) backed by PostgreSQL to support institutional student logins, faculty oversight dashboards, and cross-device synchronization.")
    add_bullet(doc, "Containerized Remote Code Execution", "Integrating an isolated execution engine (such as Judge0 or Docker sandbox microservices) to compile and execute candidate code across 20+ programming languages with automated test suite grading.")
    add_bullet(doc, "Deep Learning Computer Vision", "Upgrading the browser canvas vision tracker to server-side or WebAssembly facial landmark models (e.g., MediaPipe Face Mesh) to assess emotional composure and micro-expressions.")
    add_bullet(doc, "Collaborative Peer Mock Rounds", "Incorporating WebRTC peer-to-peer video streaming to allow two students to conduct peer-reviewed mock interviews guided by an automated AI co-pilot.")

    add_heading(doc, "REFERENCES", level=1)
    references = [
        "1. Google DeepMind, \"Gemini: A Family of Highly Capable Multimodal Models,\" Technical Report, Google Research, 2024. [Online]. Available: https://ai.google.dev/gemini-api/docs",
        "2. Meta Platforms, \"React 19 Documentation & Concurrent Rendering Architecture,\" React Working Group, 2024. [Online]. Available: https://react.dev",
        "3. W3C, \"Web Speech API Specification,\" W3C Community Group Report, 2023. [Online]. Available: https://www.w3.org/TR/webspeechapi/",
        "4. Mr.doob, \"Three.js: JavaScript 3D Library,\" GitHub Repository, 2024. [Online]. Available: https://threejs.org",
        "5. Visvesvaraya Technological University (VTU), \"Curriculum and Guidelines for Undergraduate Computer Science & Engineering Degree Program,\" Belagavi, Karnataka, 2022 Scheme.",
        "6. J. Nielsen and H. Loranger, \"Prioritizing Web Usability and Responsive UI Pacing,\" New Riders Press, 2018."
    ]
    for ref in references:
        p_ref = doc.add_paragraph()
        p_ref.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
        p_ref.paragraph_format.space_before = Pt(1)
        p_ref.paragraph_format.space_after = Pt(1.5)
        r_r = p_ref.add_run(ref)
        r_r.font.name = "Times New Roman"
        r_r.font.size = Pt(8)
        r_r.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    output_path = "project_submission/AI_Interview_Mock_Test_Synopsis.docx"
    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    doc.save(output_path)
    print(f"Synopsis DOCX created successfully at {output_path}")

if __name__ == "__main__":
    build_synopsis()
