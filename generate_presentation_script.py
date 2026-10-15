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

def add_heading_styled(doc, text, level=1):
    p = doc.add_paragraph()
    p.paragraph_format.keep_with_next = True
    run = p.add_run(text)
    run.font.name = "Times New Roman"
    run.bold = True
    
    if level == 1:
        p.paragraph_format.space_before = Pt(12)
        p.paragraph_format.space_after = Pt(3)
        run.font.size = Pt(13)
        run.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    elif level == 2:
        p.paragraph_format.space_before = Pt(8)
        p.paragraph_format.space_after = Pt(2)
        run.font.size = Pt(11)
        run.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
    elif level == 3:
        p.paragraph_format.space_before = Pt(5)
        p.paragraph_format.space_after = Pt(1)
        run.font.size = Pt(10)
        run.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    return p

def add_paragraph_styled(doc, text, bold_prefix=None, space_after=4):
    p = doc.add_paragraph()
    p.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(space_after)
    p.paragraph_format.line_spacing = 1.15
    
    if bold_prefix:
        r_pre = p.add_run(bold_prefix)
        r_pre.font.name = "Times New Roman"
        r_pre.font.size = Pt(10)
        r_pre.font.bold = True
        r_pre.font.color.rgb = RGBColor(0x1A, 0x20, 0x2C)
        
    r = p.add_run(text)
    r.font.name = "Times New Roman"
    r.font.size = Pt(10)
    r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)
    return p

def add_box(doc, title, text, bg="F7FAFC", border="2B6CB0", space_after=4):
    tbl = doc.add_table(rows=1, cols=1)
    tbl.alignment = WD_TABLE_ALIGNMENT.CENTER
    tbl.autofit = False
    
    cell = tbl.cell(0, 0)
    cell.width = Inches(6.8)
    set_cell_background(cell, bg)
    set_cell_margins(cell, top=70, bottom=70, left=120, right=120)
    set_cell_borders(cell, 
                     left={'val': 'single', 'sz': '20', 'color': border},
                     top={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                     right={'val': 'single', 'sz': '4', 'color': 'CBD5E0'},
                     bottom={'val': 'single', 'sz': '4', 'color': 'CBD5E0'})
    
    p = cell.paragraphs[0]
    p.paragraph_format.space_before = Pt(0)
    p.paragraph_format.space_after = Pt(2)
    run_t = p.add_run(title)
    run_t.font.name = "Times New Roman"
    run_t.font.size = Pt(10)
    run_t.font.bold = True
    run_t.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)
    
    p2 = cell.add_paragraph()
    p2.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.JUSTIFY
    p2.paragraph_format.space_before = Pt(0)
    p2.paragraph_format.space_after = Pt(0)
    p2.paragraph_format.line_spacing = 1.15
    run_b = p2.add_run(text)
    run_b.font.name = "Times New Roman"
    run_b.font.size = Pt(9.5)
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
                    p.paragraph_format.space_before = Pt(2)
                    p.paragraph_format.space_after = Pt(2)
                    for r in p.runs:
                        r.font.name = "Times New Roman"
                        r.font.size = Pt(9)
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
                    p.paragraph_format.space_before = Pt(1.5)
                    p.paragraph_format.space_after = Pt(1.5)
                    p.paragraph_format.line_spacing = 1.1
                    for r in p.runs:
                        r.font.name = "Times New Roman"
                        r.font.size = Pt(9)
                        r.font.color.rgb = RGBColor(0x2D, 0x37, 0x48)

def build_presentation_script(output_path="project_submission/AI_Interview_Mock_Test_Presentation_Script.docx"):
    doc = Document()
    
    for section in doc.sections:
        section.page_width = Inches(8.27)
        section.page_height = Inches(11.69)
        section.top_margin = Inches(0.7)
        section.bottom_margin = Inches(0.7)
        section.left_margin = Inches(0.75)
        section.right_margin = Inches(0.75)
        
        header = section.header
        hp = header.paragraphs[0]
        hp.alignment = WD_ALIGN_PARAGRAPH.RIGHT
        hrun = hp.add_run("KVGCE Sullia | Dept. of CS&E | Presentation Script & Defense Guide")
        hrun.font.name = "Times New Roman"
        hrun.font.size = Pt(8)
        hrun.font.color.rgb = RGBColor(0x71, 0x80, 0x96)
        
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

    # Document Header
    p_inst = doc.add_paragraph()
    p_inst.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_inst.paragraph_format.space_before = Pt(0)
    p_inst.paragraph_format.space_after = Pt(1)
    r_inst = p_inst.add_run("KVG COLLEGE OF ENGINEERING, SULLIA")
    r_inst.font.name = "Times New Roman"
    r_inst.font.size = Pt(15)
    r_inst.font.bold = True
    r_inst.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    p_dept = doc.add_paragraph()
    p_dept.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_dept.paragraph_format.space_before = Pt(0)
    p_dept.paragraph_format.space_after = Pt(4)
    r_dept = p_dept.add_run("DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING")
    r_dept.font.name = "Times New Roman"
    r_dept.font.size = Pt(11)
    r_dept.font.bold = True
    r_dept.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)

    p_div = doc.add_paragraph()
    p_div.paragraph_format.space_before = Pt(0)
    p_div.paragraph_format.space_after = Pt(8)
    r_div = p_div.add_run("―" * 58)
    r_div.font.color.rgb = RGBColor(0x2B, 0x6C, 0xB0)
    p_div.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER

    p_doc_title = doc.add_paragraph()
    p_doc_title.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_doc_title.paragraph_format.space_before = Pt(0)
    p_doc_title.paragraph_format.space_after = Pt(4)
    r_t = p_doc_title.add_run("PROJECT PRESENTATION SCRIPT & DEFENSE GUIDE")
    r_t.font.name = "Times New Roman"
    r_t.font.size = Pt(13)
    r_t.font.bold = True
    r_t.font.color.rgb = RGBColor(0x1A, 0x36, 0x5D)

    p_subt = doc.add_paragraph()
    p_subt.paragraph_format.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p_subt.paragraph_format.space_before = Pt(0)
    p_subt.paragraph_format.space_after = Pt(12)
    r_st = p_subt.add_run("Slide-by-Slide Spoken Script, Presentation Cues, and Faculty Defense Q&A\n"
                          "V Semester B.E. (Section A) | Academic Year 2026–2027")
    r_st.font.name = "Times New Roman"
    r_st.font.size = Pt(9.5)
    r_st.font.italic = True
    r_st.font.color.rgb = RGBColor(0x4A, 0x55, 0x68)

    add_box(
        doc,
        "HOW TO USE THIS SCRIPT DURING YOUR COLLEGE EVALUATION:",
        "1. Timing: Total presentation is calibrated for 10–12 minutes (~1 minute per slide).\n"
        "2. Confidence & Pacing: Speak at a measured tempo (120–135 words per minute), avoiding rush.\n"
        "3. Transition Statements: Use the provided transition phrases between slides for smooth flow.\n"
        "4. Academic Honesty: Clearly distinguish implemented features from future scope as outlined in Slide 9.\n"
        "5. Viva Section: Study the 8 Anticipated Faculty Questions at the end of this guide before your defense.",
        bg="F0F4F8",
        border="1A365D",
        space_after=8
    )

    slides_script = [
        {
            "num": 1,
            "title": "Title Slide",
            "time": "0:00 – 1:00 (1 min)",
            "visuals": "College header, project title, student & guide details, V Sem Sec A, Academic Year 2026–2027.",
            "spoken": (
                "Good morning respected evaluators, project coordinators, and faculty members. "
                "Welcome to our V Semester Computer Science and Engineering mini-project presentation. "
                "Our project is titled 'AI-Powered Interview Mock Test and Preparation Platform'. "
                "I am presenting this project on behalf of our team under the guidance of [INSERT GUIDE NAME, DESIGNATION], "
                "Department of Computer Science and Engineering at KVG College of Engineering, Sullia. "
                "This project was undertaken to solve a critical challenge that almost every engineering student faces: "
                "the gap between classroom theoretical learning and the high-pressure verbal communication required in campus recruitment drives."
            ),
            "transition": "Let us begin by understanding the motivation and background behind this endeavor in Slide 2."
        },
        {
            "num": 2,
            "title": "Introduction & Background",
            "time": "1:00 – 2:00 (1 min)",
            "visuals": "Three cards: What is the Platform?, Why is it Crucial?, Who Will Benefit?",
            "spoken": (
                "Moving to Slide 2: What is the platform, and why is it needed? "
                "Our platform is an autonomous, in-browser mock interview simulator. "
                "In a typical software recruitment drive, students must pass through technical rounds, algorithmic live coding, "
                "and behavioral interviews. While our engineering coursework provides strong fundamentals in Data Structures, "
                "Databases, Operating Systems, and Networks, students often stumble due to what we identify as the 'Execution Gap'. "
                "During a live interview, you cannot merely think silently—you must verbally articulate your algorithmic logic, "
                "justify time and space complexities, and maintain conversational composure under pressure. "
                "Our platform bridges this gap by providing an interactive 3D AI interviewer avatar, hands-free speech recognition, "
                "and dynamic question generation powered by Google Gemini large language models, accessible completely free inside standard browsers."
            ),
            "transition": "To understand why existing solutions are insufficient, let us look at the Problem Statement in Slide 3."
        },
        {
            "num": 3,
            "title": "Problem Statement",
            "time": "2:00 – 3:00 (1 min)",
            "visuals": "4-problem grid: Mentorship Cost, Coding Isolation, Chatbot Limitations, and Vague Feedback.",
            "spoken": (
                "On Slide 3, we formulate the Problem Statement. Traditional preparation suffers from four critical systemic deficiencies: "
                "First, commercial human mentoring costs between 1,500 and 5,000 rupees per single hour session, making repeated practice economically unfeasible for most students. "
                "Second, platforms like LeetCode and HackerRank focus strictly on silent code execution against test cases, ignoring verbal technical articulation and trade-off justification. "
                "Third, asking generic ChatGPT for interview questions lacks structured turn-taking, cannot enforce time limits, and provides no speech pacing or gaze tracking. "
                "Finally, feedback from mock interviews is typically subjective—telling students to 'be more confident' rather than pinpointing technical gaps with diagnostic metrics."
            ),
            "transition": "Let us contrast this directly with the Existing System in Slide 4."
        },
        {
            "num": 4,
            "title": "Existing System vs. Limitations",
            "time": "3:00 – 4:00 (1 min)",
            "visuals": "3-column comparative analysis: Manual Mocks, Coding Judges, and Generic AI Chatbots.",
            "spoken": (
                "Slide 4 presents a rigorous analysis of existing preparation options. "
                "Manual mock interviews conducted by alumni or senior faculty are high quality but face scheduling bottlenecks and cannot scale across entire collegiate batches. "
                "Competitive coding platforms evaluate syntax and correctness, but never evaluate how a candidate communicates edge cases or architectural design. "
                "Generic chatbots are text-centric, lack anti-memorization safeguards, and frequently recycle predictable questions without multimodal tracking. "
                "Therefore, an integrated, multimodal platform is an imperative academic and industrial need."
            ),
            "transition": "Now, let us examine how our Proposed System solves these bottlenecks in Slide 5."
        },
        {
            "num": 5,
            "title": "Proposed System Overview",
            "time": "4:00 – 5:00 (1 min)",
            "visuals": "Core Philosophy card + 4 Capability cards (Multimodal, Adaptive Prompt, Speech Coach, Coding/Radar).",
            "spoken": (
                "On Slide 5, we present the Proposed System. "
                "Our platform is built upon four integrated technical pillars: "
                "First, a Multimodal Interaction Tier featuring an interactive 3D AI avatar built with Three.js, paired with Web Speech API for real-time speech recognition and text-to-speech voice synthesis. "
                "Second, an Adaptive Prompt Engine powered by Google Gemini 2.5 REST APIs that evaluates candidate answers across technical accuracy, concept detection, and dynamic difficulty adjustment across 8 levels. "
                "Third, a real-time speech coaching HUD that calculates Words Per Minute, counts filler words, and estimates gaze attention. "
                "And fourth, an in-browser coding sandbox with AI Big-O complexity analysis and comprehensive post-interview radar diagnostics."
            ),
            "transition": "This brings us to the formal Project Objectives on Slide 6."
        },
        {
            "num": 6,
            "title": "Project Objectives",
            "time": "5:00 – 6:00 (1 min)",
            "visuals": "6 clear, numbered objectives matching actual codebase implementation.",
            "spoken": (
                "Slide 6 outlines our six concrete project objectives. Every objective listed here directly matches features verified in our source code: "
                "1. Deliver an accessible, zero-cost, in-browser mock interview environment requiring no specialized hardware or GPU. "
                "2. Implement dynamic, multi-turn adaptive questioning across eight calibrated difficulty tiers using Google Gemini. "
                "3. Incorporate semantic token fingerprinting and Jaccard similarity thresholding to ensure generated questions are non-repetitive. "
                "4. Provide continuous multimodal speech coaching by monitoring speech pacing (WPM), vocal fillers, and gaze stability. "
                "5. Offer an embedded multi-language code editor supporting algorithmic problem solving and AI complexity review. "
                "6. Compute objective weighted radar metrics (Accuracy, Communication, Problem Solving, Confidence) with remedial study guides."
            ),
            "transition": "Let us now inspect the underlying System Architecture in Slide 7."
        },
        {
            "num": 7,
            "title": "System Architecture & Block Diagram",
            "time": "6:00 – 7:00 (1 min)",
            "visuals": "High-resolution Architecture Block Diagram (Figure 1) + 5 Layer Summary.",
            "spoken": (
                "On Slide 7, we present the architectural block diagram of our platform. "
                "The system is organized into a clean client-side layered architecture: "
                "The User Terminal interacts via Google Chrome or Microsoft Edge. "
                "The Presentation Tier is built with React 19 and Three.js, rendering modular views and our procedural 3D avatar head. "
                "The Multimodal Hardware Tier connects to native browser APIs: the Web Speech API handles Speech-to-Text and Text-to-Speech, "
                "while MediaDevices captures video and mic streams, feeding an HTML5 Canvas gaze and attention estimator. "
                "The Controller and Prompt Engine—centered in geminiService.ts and promptArchitecture.ts—coordinates JSON REST requests to Google Gemini cloud models. "
                "To ensure resilience, if the network drops or API limits occur, the controller falls back seamlessly to our offline questionDatabase.ts. "
                "Finally, all transcripts and radar metrics are serialized to browser LocalStorage."
            ),
            "transition": "Let us review the technical stack that powers these modules on Slide 8."
        },
        {
            "num": 8,
            "title": "Technologies Used",
            "time": "7:00 – 8:00 (1 min)",
            "visuals": "6 Technology cards: React 19/TS, Three.js, Gemini API, Browser Web APIs, LocalStorage, Vite 8.",
            "spoken": (
                "Slide 8 highlights the exact software technologies utilized in our implementation. "
                "For the frontend, we utilize React 19 with TypeScript 6.0 and Vite 8, achieving strict type safety and sub-second hot-module reloading. "
                "For 3D graphics, Three.js and React Three Fiber render our interactive avatar mesh using WebGL hardware acceleration. "
                "For artificial intelligence, we integrate Google Gemini 2.5 Pro and Flash via secure HTTPS REST endpoints with exponential backoff retry. "
                "For multimodal capabilities, we rely on standard browser APIs: the Web Speech API, MediaDevices, and the Web Audio API for mic volume VU metering. "
                "Data persistence is managed locally via HTML5 LocalStorage, eliminating external database server dependencies."
            ),
            "transition": "To maintain engineering honesty, Slide 9 explicitly contrasts working features with future scope."
        },
        {
            "num": 9,
            "title": "Implemented Features vs. Future Scope",
            "time": "8:00 – 9:00 (1 min)",
            "visuals": "Split view: Fully Implemented & Working Features (Left) vs. Identified Future Scope (Right).",
            "spoken": (
                "Slide 9 is an essential slide demonstrating academic integrity and factual reporting. "
                "On the left, we list the fully working and verified capabilities: the 3D avatar, speech-to-text, voice synthesis, "
                "Gemini multi-turn adaptive evaluation, the live speech coach HUD with WPM and filler counters, the in-browser coding sandbox, "
                "and the feedback radar dashboard. "
                "On the right, we transparently identify what is not yet implemented: "
                "Our platform currently functions as a client-side web application without a centralized cloud server or multi-user login; "
                "all records reside in local storage. In addition, our code sandbox executes in-browser without remote Docker compilation containers. "
                "These have been formally documented as prioritized milestones in our future roadmap."
            ),
            "transition": "Let us take a visual tour of the primary screens in Slide 10."
        },
        {
            "num": 10,
            "title": "Website Demonstration & Core Interfaces",
            "time": "9:00 – 10:00 (1 min)",
            "visuals": "4-panel UI Walkthrough Graphic: Landing Page, Setup, Live Room, and Feedback Dashboard.",
            "spoken": (
                "Slide 10 illustrates the user workflow across our four primary interfaces: "
                "Screen 1 is the Landing Page, featuring a 3D interactive particle sphere, live practice counters, and 3D parallax feature cards. "
                "Screen 2 is the Setup and Calibration view, where candidates choose their target role, company style, interviewer persona, "
                "and calibrate microphone volume and camera permissions before entering. "
                "Screen 3 is the live Interview Room: here, the candidate interacts directly with the 3D AI avatar, hears spoken questions, "
                "and monitors their real-time speech coaching metrics like Words Per Minute and vocal fillers. "
                "Screen 4 is the Feedback Dashboard, displaying weighted radar scores across Technical Accuracy, Communication, Problem Solving, "
                "and Confidence, alongside timestamped transcript reviews and targeted remedial study guides."
            ),
            "transition": "Let us summarize the Advantages, Limitations, and Future Scope in Slide 11."
        },
        {
            "num": 11,
            "title": "Advantages, Limitations & Future Scope",
            "time": "10:00 – 11:00 (1 min)",
            "visuals": "3-card breakdown: Advantages, Realistic Limitations, and Future Engineering Milestones.",
            "spoken": (
                "Slide 11 summarizes our platform's strengths, constraints, and upcoming developments. "
                "The advantages are substantial: anytime practice, zero financial barrier, objective radar diagnostics, and anti-memorization safeguards. "
                "Our limitations are realistic: reliance on browser Web Speech API support, internet connectivity for Gemini cloud calls, and local storage isolation. "
                "In our future roadmap, we plan to engineer a centralized institutional backend with PostgreSQL, integrate Judge0 containerized code execution, "
                "and implement WebRTC peer-to-peer student mock interviews supervised by an automated AI co-pilot."
            ),
            "transition": "Finally, let us conclude our presentation in Slide 12."
        },
        {
            "num": 12,
            "title": "Conclusion & Q&A",
            "time": "11:00 – 12:00 (1 min)",
            "visuals": "Key Takeaways card, Big 'Thank You!', 'Questions & Answers', and Departmental Footer.",
            "spoken": (
                "In conclusion, our AI-Powered Interview Mock Test and Preparation Platform offers an accessible, interactive, "
                "and pedagogically sound solution to one of the greatest hurdles faced by engineering students—transitioning theoretical knowledge "
                "into articulate, confident interview communication. "
                "By uniting React 19, Three.js 3D rendering, browser multimodal APIs, and Google Gemini 2.5 intelligence, "
                "we have created an impactful tool that empowers students to prepare effectively for competitive recruitment drives. "
                "We express our sincere gratitude to our project guide, mini-project coordinators, and the Department of Computer Science and Engineering "
                "at KVG College of Engineering for their encouragement and guidance. "
                "We are now open to your valuable questions and suggestions. Thank you very much."
            ),
            "transition": "Conclude presentation and transition gracefully to Faculty Q&A."
        }
    ]

    add_heading_styled(doc, "SLIDE-BY-SLIDE SPOKEN SCRIPT", level=1)

    for s in slides_script:
        add_heading_styled(doc, f"Slide {s['num']}: {s['title']}", level=2)
        
        tbl_info = doc.add_table(rows=2, cols=2)
        tbl_info.cell(0, 0).paragraphs[0].text = "Allocated Timing:"
        tbl_info.cell(0, 1).paragraphs[0].text = s["time"]
        tbl_info.cell(1, 0).paragraphs[0].text = "Key Visuals on Slide:"
        tbl_info.cell(1, 1).paragraphs[0].text = s["visuals"]
        style_table(tbl_info, [1.6, 5.2], hdr_bg="F0F4F8")
        
        add_paragraph_styled(doc, s["spoken"], bold_prefix="Spoken Script: ", space_after=3)
        add_paragraph_styled(doc, s["transition"], bold_prefix="Transition Cue: ", space_after=6)

    # =========================================================================
    # ANTICIPATED FACULTY DEFENSE Q&A SECTION
    # =========================================================================
    doc.add_page_break()
    add_heading_styled(doc, "ANTICIPATED FACULTY DEFENSE QUESTIONS & MODEL ANSWERS", level=1)
    add_paragraph_styled(
        doc,
        "During your mini-project evaluation, the CSE faculty panel will ask probing technical questions regarding your design choices, architecture, and implementation details. Below are the 8 most probable questions along with rigorous model answers grounded in your codebase:",
        space_after=6
    )

    qa_list = [
        ("Q1: Why did you choose Google Gemini over OpenAI GPT-4 or local open-source LLMs like Llama 3?",
         "Answer: We selected Google Gemini (specifically gemini-2.5-flash and gemini-2.5-pro) for three decisive engineering reasons: (1) Latency: Gemini 2.5 Flash exhibits sub-800ms response times, which is essential for real-time conversational turn-taking; (2) Cost and Accessibility: Google AI Studio provides generous free-tier API quotas suitable for academic project development without credit card billing barriers; and (3) Hardware Accessibility: Running local models like Llama 3 would demand 16GB+ VRAM on dedicated GPUs, which contradicts our core objective of providing a zero-cost platform accessible on standard student laptops."),

        ("Q2: How does your system prevent the AI from repeating the same questions across multiple mock sessions?",
         "Answer: We engineered a dedicated Question Validation and Anti-Memorization Engine in questionValidationEngine.ts. Whenever a question is generated, the engine extracts significant semantic tokens (stripping common stopwords like 'what', 'explain', 'design') and constructs a canonical fingerprint. It computes token-overlap Jaccard similarity between the candidate question and all previously asked questions. If the similarity exceeds a strict threshold of 0.55, the candidate question is rejected and regenerated, guaranteeing varied question scenarios."),

        ("Q3: What happens if the student's internet drops or the Gemini API hits a rate limit (HTTP 429)?",
         "Answer: The platform incorporates graceful degradation and offline resilience. In geminiService.ts, failed API calls undergo exponential backoff retries. If the network is unavailable or rate limits persist, the system automatically falls back to our curated offline repository in questionDatabase.ts. This local database contains hundreds of pre-validated technical questions, model answers, and expected key concepts across 11 computer science subjects, allowing the candidate to continue practicing without interruption."),

        ("Q4: How does the real-time Speech Coach calculate Words Per Minute (WPM) and track filler words?",
         "Answer: In InterviewRoom.tsx, as the candidate speaks, the browser's Web Speech API fires continuous 'result' events. We capture the accumulating transcript string and calculate running elapsed time. WPM is computed as: (total words transcribed / elapsed seconds) * 60. Simultaneously, a regular expression scanner checks the transcript against common vocal crutch patterns: 'um', 'uh', 'basically', 'actually', 'you know', 'like'. When detected, the filler counter increments and is displayed on the live HUD to alert the candidate."),

        ("Q5: How does the live coding sandbox evaluate candidate solutions?",
         "Answer: The CodingSandbox.tsx component provides an in-browser code editor supporting JavaScript, Python, Java, C++, and C with pre-loaded algorithm templates. For JavaScript, code is evaluated against simulated test cases within a client-side try-catch sandbox. For compiled languages (Java, C++), the candidate's code is transmitted to the Gemini API with a specialized prompt that reviews algorithmic correctness, edge-case coverage, and returns formal Big-O time and space complexity analyses."),

        ("Q6: Why is there no backend server or centralized database in the current version?",
         "Answer: We intentionally architected Phase 1 as a lightweight, client-side Single Page Application (SPA). This design choice eliminates server hosting costs, prevents database maintenance overhead, and ensures complete student privacy, as practice transcripts remain stored strictly in the candidate's local browser storage (HTML5 LocalStorage). As explicitly documented on Slide 9, adding a centralized Node.js/PostgreSQL cloud server for multi-user authentication is our primary Phase 2 milestone."),

        ("Q7: How is the composite score calculated on the Feedback Dashboard?",
         "Answer: Scoring is computed deterministically in app.tsx and interviewStorage.ts based on verifiable answer performance. The system analyzes each question turn: blank answers, phrases like 'I don't know', or explicitly failed attempts receive 0 marks. Successful responses receive points proportional to the LLM's technical accuracy rating (acc >= 70% earns full marks; 40-70% earns partial marks; < 40% earns 0). The final score is normalized to a 100% scale and mapped across four distinct radar axes: Technical Accuracy, Communication Clarity, Problem Solving, and Confidence."),

        ("Q8: Does the platform require a dedicated GPU to run?",
         "Answer: No. As confirmed by our codebase, all heavy machine learning inference is offloaded remotely via HTTPS REST calls to Google Gemini cloud infrastructure. Client-side 3D rendering (Three.js avatar and particle scenes) utilizes standard browser WebGL 2.0 acceleration, which is supported by integrated graphics on virtually all modern Intel and AMD processors. A dedicated GPU is completely unnecessary for deploying or using the platform.")
    ]

    for q, a in qa_list:
        add_heading_styled(doc, q, level=2)
        add_paragraph_styled(doc, a, space_after=4)

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    doc.save(output_path)
    print(f"Presentation script DOCX created successfully at {output_path}")

if __name__ == "__main__":
    build_presentation_script()
