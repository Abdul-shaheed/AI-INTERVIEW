import os
import sys
from reportlab.lib.pagesizes import letter, A4
from reportlab.lib import colors
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.platypus import (
    SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable, KeepTogether, PageBreak
)
from reportlab.pdfgen import canvas

class NumberedCanvas(canvas.Canvas):
    def __init__(self, *args, **kwargs):
        super(NumberedCanvas, self).__init__(*args, **kwargs)
        self._saved_page_states = []

    def showPage(self):
        self._saved_page_states.append(dict(self.__dict__))
        self._startPage()

    def save(self):
        num_pages = len(self._saved_page_states)
        for state in self._saved_page_states:
            self.__dict__.update(state)
            self.draw_page_number(num_pages)
            canvas.Canvas.showPage(self)
        canvas.Canvas.save(self)

    def draw_page_number(self, page_count):
        self.saveState()
        self.setFont("Helvetica", 8)
        self.setFillColor(colors.HexColor("#4A5568"))
        
        # Footer text
        footer_text = f"KVG College of Engineering, Sullia | Department of CS&E | Page {self._pageNumber} of {page_count}"
        self.drawCentredString(A4[0] / 2.0, 30, footer_text)
        
        # Draw top thin rule on pages after page 1 if needed
        self.restoreState()

def build_synopsis_pdf(filename="AI_Interview_Mini_Project_Synopsis.pdf"):
    doc = SimpleDocTemplate(
        filename,
        pagesize=A4,
        leftMargin=40,
        rightMargin=40,
        topMargin=36,
        bottomMargin=45
    )

    styles = getSampleStyleSheet()
    
    # Custom Palette
    NAVY = colors.HexColor("#1A365D")
    BLUE = colors.HexColor("#2B6CB0")
    DARK = colors.HexColor("#2D3748")
    LIGHT_BG = colors.HexColor("#F7FAFC")
    BORDER_COLOR = colors.HexColor("#CBD5E0")
    
    # Custom Styles
    style_college = ParagraphStyle(
        'CollegeName',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=15,
        leading=18,
        alignment=1, # Center
        textColor=NAVY
    )
    
    style_subtitle = ParagraphStyle(
        'CollegeSub',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=9,
        leading=12,
        alignment=1,
        textColor=DARK
    )

    style_dept = ParagraphStyle(
        'DeptName',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        alignment=1,
        textColor=BLUE
    )

    style_doc_title = ParagraphStyle(
        'DocTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=12,
        leading=16,
        alignment=1,
        textColor=NAVY,
        spaceAfter=10
    )

    style_proj_title = ParagraphStyle(
        'ProjTitle',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=11,
        leading=15,
        textColor=NAVY
    )

    style_sec_head = ParagraphStyle(
        'SecHead',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=10.5,
        leading=14,
        textColor=NAVY,
        spaceBefore=8,
        spaceAfter=4
    )

    style_body = ParagraphStyle(
        'BodyTextCustom',
        parent=styles['Normal'],
        fontName='Times-Roman',
        fontSize=10,
        leading=14,
        textColor=colors.HexColor("#111111"),
        alignment=4, # Justified
        spaceAfter=6
    )

    style_bullet = ParagraphStyle(
        'BulletCustom',
        parent=styles['Normal'],
        fontName='Times-Roman',
        fontSize=9.5,
        leading=13.5,
        textColor=colors.HexColor("#111111"),
        alignment=4,
        leftIndent=15,
        spaceAfter=4
    )

    style_table_header = ParagraphStyle(
        'TableHeader',
        parent=styles['Normal'],
        fontName='Helvetica-Bold',
        fontSize=9,
        leading=11,
        textColor=NAVY
    )

    style_table_cell = ParagraphStyle(
        'TableCell',
        parent=styles['Normal'],
        fontName='Helvetica',
        fontSize=8.5,
        leading=11,
        textColor=DARK
    )

    story = []

    # 1. College Header Block
    story.append(Paragraph("KVG COLLEGE OF ENGINEERING", style_college))
    story.append(Spacer(1, 2))
    story.append(Paragraph("Kurunjibag, Sullia, Dakshina Kannada, Karnataka - 574 327", style_subtitle))
    story.append(Paragraph("(Approved by AICTE New Delhi, Affiliated to VTU Belagavi)", style_subtitle))
    story.append(Spacer(1, 4))
    story.append(Paragraph("DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING", style_dept))
    story.append(Spacer(1, 6))
    story.append(HRFlowable(width="100%", thickness=1.5, color=NAVY, spaceAfter=8, spaceBefore=0))

    # 2. Document Title
    story.append(Paragraph("<u>MINI PROJECT SYNOPSIS (V SEMESTER CS&amp;E)</u>", style_doc_title))

    # 3. Project Title Banner Box
    title_p = Paragraph("<b>PROJECT TITLE:</b> AI-Powered Smart Interview Simulator and Real-Time Assessment Platform", style_proj_title)
    title_table = Table([[title_p]], colWidths=[515])
    title_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,-1), LIGHT_BG),
        ('BOX', (0,0), (-1,-1), 1, BORDER_COLOR),
        ('LINELEFT', (0,0), (0,0), 4, BLUE),
        ('TOPPADDING', (0,0), (-1,-1), 6),
        ('BOTTOMPADDING', (0,0), (-1,-1), 6),
        ('LEFTPADDING', (0,0), (-1,-1), 10),
        ('RIGHTPADDING', (0,0), (-1,-1), 10),
    ]))
    story.append(title_table)
    story.append(Spacer(1, 10))

    # 4. Batch & Student Details
    story.append(Paragraph("1. BATCH &amp; STUDENT DETAILS", style_sec_head))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=6, spaceBefore=0))

    batch_data = [
        [Paragraph("<b>Sl. No.</b>", style_table_header), 
         Paragraph("<b>USN</b>", style_table_header), 
         Paragraph("<b>Student Name</b>", style_table_header), 
         Paragraph("<b>Section</b>", style_table_header), 
         Paragraph("<b>Signature</b>", style_table_header)],
        [Paragraph("1", style_table_cell), Paragraph("4KV24CS___", style_table_cell), Paragraph("[Student Name 1]", style_table_cell), Paragraph("V CS", style_table_cell), Paragraph("", style_table_cell)],
        [Paragraph("2", style_table_cell), Paragraph("4KV24CS___", style_table_cell), Paragraph("[Student Name 2]", style_table_cell), Paragraph("V CS", style_table_cell), Paragraph("", style_table_cell)],
        [Paragraph("3", style_table_cell), Paragraph("4KV24CS___", style_table_cell), Paragraph("[Student Name 3]", style_table_cell), Paragraph("V CS", style_table_cell), Paragraph("", style_table_cell)],
        [Paragraph("4", style_table_cell), Paragraph("4KV24CS___", style_table_cell), Paragraph("[Student Name 4]", style_table_cell), Paragraph("V CS", style_table_cell), Paragraph("", style_table_cell)],
    ]
    batch_table = Table(batch_data, colWidths=[45, 110, 180, 70, 110])
    batch_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#EDF2F7")),
        ('BOX', (0,0), (-1,-1), 0.8, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0,0), (-1,-1), 5),
        ('BOTTOMPADDING', (0,0), (-1,-1), 5),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(batch_table)
    story.append(Spacer(1, 8))

    # 5. Abstract / Introduction
    story.append(Paragraph("2. PROJECT ABSTRACT", style_sec_head))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=6, spaceBefore=0))
    abstract_text = (
        "In today's competitive technology job market, engineering candidates often face significant anxiety and "
        "technical challenges during job placement interviews due to a lack of realistic practice and objective performance feedback. "
        "Traditional human-led mock interviews are expensive, non-scalable, and lack automated multi-dimensional evaluation metrics. "
        "The proposed <b>AI-Powered Smart Interview Simulator</b> is an interactive, multimodal web platform designed to deliver "
        "adaptive, real-time technical and behavioral interview practice. Built using <b>React 19, TypeScript, Three.js, and Google Gemini API</b>, "
        "the system dynamically formulates questions tailored to specific job roles, difficulty tiers (Easy to Expert), and target companies. "
        "It integrates real-time speech-to-text recognition, speech synthesis, 3D holographic avatar rendering, gaze and attention analytics, "
        "an embedded live coding sandbox, and an automated post-interview analytics engine that delivers radar metrics, candidate transcript analysis, "
        "and domain-specific remediation study materials."
    )
    story.append(Paragraph(abstract_text, style_body))

    # 6. Objectives
    story.append(Paragraph("3. OBJECTIVES OF THE PROJECT", style_sec_head))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=6, spaceBefore=0))
    
    objectives = [
        "<b>Adaptive AI Question Generation:</b> To engineer a dynamic prompt architecture leveraging Google Gemini API (<code>gemini-2.5-pro</code> / <code>gemini-2.5-flash</code>) to synthesize non-repetitive, anti-memorization questions across technical and behavioral domains.",
        "<b>Multimodal Candidate Analytics:</b> To track candidate non-verbal speech and visual metrics in real time, including Speech Pacing (Words Per Minute), Filler Word Counts, Eye Contact Consistency, and Attention Focus.",
        "<b>Interactive Technical Coding Sandbox:</b> To implement an in-browser code evaluation environment allowing candidate solution submission, syntax validation, and algorithmic breakdown for software roles.",
        "<b>Recruiter & Candidate Dual Execution Modes:</b> To provide both a candidate self-paced practice mode and a recruiter mode for evaluating applicants against custom job descriptions and candidate resumes.",
        "<b>Automated Multi-Dimensional Feedback & Remediation:</b> To compute objective weighted performance scores and generate a detailed post-interview dashboard complete with radar charts and domain study guides."
    ]
    for obj in objectives:
        story.append(Paragraph(f"• {obj}", style_bullet))

    story.append(Spacer(1, 4))

    # 7. Methodology
    story.append(Paragraph("4. METHODOLOGY & SYSTEM ARCHITECTURE", style_sec_head))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=6, spaceBefore=0))
    
    meth_intro = (
        "The project follows a modular, client-side dynamic architecture integrated with cloud AI APIs. "
        "The overall workflow consists of five key phases:"
    )
    story.append(Paragraph(meth_intro, style_body))

    methodology_steps = [
        "<b>Phase 1: Interview Setup & Role Customization:</b> The user configures domain role parameters (e.g., Software Engineer, Backend Architect, Frontend Developer), difficulty level (Easy, Medium, Hard, Expert), interviewer persona (Empathetic, Strict, Technical), and mode (Voice or Coding Sandbox). Custom job descriptions or candidate resumes are parsed to contextualize questions.",
        "<b>Phase 2: 3D Holographic AI Interview Room:</b> The user enters an interactive room featuring a 3D AI Avatar built with Three.js and GSAP. The avatar speaks questions using HTML5 Web Speech Synthesis API with animated lip-sync visualization while receiving candidate audio and video streams.",
        "<b>Phase 3: Gemini LLM Engine & Dynamic Probing:</b> Prompts are constructed dynamically based on ongoing dialogue history. An anti-memorization validation engine evaluates answer completeness and dynamically formulates adaptive follow-up probing questions to test candidate depth of knowledge.",
        "<b>Phase 4: Real-time Audio & Visual Analytics:</b> Speech Recognition transcribes candidate answers live while audio signal analyzers calculate Words Per Minute (WPM) and track filler words ('um', 'uh', 'like'). HTML5 Canvas vision tracking evaluates eye contact and head posture stability.",
        "<b>Phase 5: Automated Scoring & Study Guide Generation:</b> At interview completion, weighted evaluation algorithms generate radar chart analytics, candidate transcript scoring, strengths/weaknesses breakdown, and curated study modules for continuous learning."
    ]
    for step in methodology_steps:
        story.append(Paragraph(step, style_bullet))

    story.append(Spacer(1, 4))

    # 8. Technical Stack Table
    story.append(Paragraph("5. HARDWARE & SOFTWARE REQUIREMENTS", style_sec_head))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=6, spaceBefore=0))

    tech_data = [
        [Paragraph("<b>Category</b>", style_table_header), Paragraph("<b>Tools / Specification</b>", style_table_header)],
        [Paragraph("<b>Frontend Framework</b>", style_table_cell), Paragraph("React 19, TypeScript, Vite, Tailwind CSS, Framer Motion", style_table_cell)],
        [Paragraph("<b>3D Graphics & Avatar</b>", style_table_cell), Paragraph("Three.js, @react-three/fiber, @react-three/drei, GSAP", style_table_cell)],
        [Paragraph("<b>AI Model & LLM API</b>", style_table_cell), Paragraph("Google Gemini API (gemini-2.5-pro / gemini-2.5-flash)", style_table_cell)],
        [Paragraph("<b>Speech & Vision APIs</b>", style_table_cell), Paragraph("Web Speech API (SpeechRecognition & SpeechSynthesis), HTML5 MediaStream API", style_table_cell)],
        [Paragraph("<b>Hardware Requirements</b>", style_table_cell), Paragraph("Modern Computer / Laptop (Min 4GB RAM), Webcam, Microphone, Internet Connection", style_table_cell)],
    ]
    tech_table = Table(tech_data, colWidths=[150, 365])
    tech_table.setStyle(TableStyle([
        ('BACKGROUND', (0,0), (-1,0), colors.HexColor("#EBF8FF")),
        ('BOX', (0,0), (-1,-1), 0.8, BORDER_COLOR),
        ('INNERGRID', (0,0), (-1,-1), 0.5, BORDER_COLOR),
        ('TOPPADDING', (0,0), (-1,-1), 4),
        ('BOTTOMPADDING', (0,0), (-1,-1), 4),
        ('VALIGN', (0,0), (-1,-1), 'MIDDLE'),
    ]))
    story.append(tech_table)
    story.append(Spacer(1, 6))

    # 9. Expected Outcomes
    story.append(Paragraph("6. EXPECTED OUTCOMES", style_sec_head))
    story.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=6, spaceBefore=0))

    outcomes = [
        "<b>Interactive Web Application:</b> A fully deployed, responsive web platform allowing candidates to practice realistic technical and behavioral interviews on-demand.",
        "<b>Multi-Dimensional Automated Report:</b> Immediate generation of detailed candidate evaluation reports containing speech pacing metrics, filler word counts, gaze stability score, and technical accuracy ratings.",
        "<b>Targeted Technical Remediation:</b> Automatic synthesis of domain study guides (e.g., React Fiber, Caching, System Design) based on specific candidate answer gaps.",
        "<b>Scalable Placement Tool:</b> An end-to-end tool ready for placement cell training and recruiter screening at KVG College of Engineering."
    ]
    for outcome in outcomes:
        story.append(Paragraph(f"• {outcome}", style_bullet))

    story.append(Spacer(1, 14))

    # 10. Approval & Signatures Block
    sig_block = []
    sig_block.append(Paragraph("7. APPROVAL &amp; SIGNATURES", style_sec_head))
    sig_block.append(HRFlowable(width="100%", thickness=0.8, color=BORDER_COLOR, spaceAfter=15, spaceBefore=0))

    sig_data = [
        [
            Paragraph("--------------------------------------------------<br/><b>Prof. Kishor Kumar K</b><br/>Mini Project Co-ordinator<br/>Dept. of CS&amp;E, KVGCE", style_table_cell),
            Paragraph("--------------------------------------------------<br/><b>Dr. Balapradeep K N</b><br/>HOD, Department of CS&amp;E<br/>KVG College of Engineering", style_table_cell)
        ]
    ]
    sig_table = Table(sig_data, colWidths=[250, 265])
    sig_table.setStyle(TableStyle([
        ('VALIGN', (0,0), (-1,-1), 'TOP'),
        ('ALIGN', (0,0), (0,0), 'LEFT'),
        ('ALIGN', (1,0), (1,0), 'RIGHT'),
        ('LEFTPADDING', (0,0), (-1,-1), 0),
        ('RIGHTPADDING', (0,0), (-1,-1), 0),
    ]))
    sig_block.append(sig_table)

    story.append(KeepTogether(sig_block))

    # Build Document
    doc.build(story, canvasmaker=NumberedCanvas)
    print(f"Successfully generated {filename}")

if __name__ == "__main__":
    out_pdf = "AI_Interview_Mini_Project_Synopsis.pdf"
    if len(sys.argv) > 1:
        out_pdf = sys.argv[1]
    build_synopsis_pdf(out_pdf)
