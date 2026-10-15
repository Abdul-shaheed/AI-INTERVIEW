import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

def create_architecture_diagram(output_path="project_submission/architecture_block_diagram.png"):
    fig, ax = plt.subplots(figsize=(12, 7.5), dpi=180)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 7.5)
    ax.axis('off')

    # Title
    ax.text(6.0, 7.15, "SYSTEM ARCHITECTURE & COMPONENT INTERACTION", 
            fontsize=15, fontweight='bold', ha='center', color='#1A365D', fontfamily='sans-serif')
    ax.text(6.0, 6.85, "AI-Powered Interview Mock Test and Preparation Platform", 
            fontsize=10, style='italic', ha='center', color='#4A5568', fontfamily='sans-serif')

    def draw_box(x, y, w, h, title, subtitle, items, bg_color, border_color, title_color='#1A365D'):
        rect = patches.FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.08,rounding_size=0.15",
                                     linewidth=1.5, edgecolor=border_color, facecolor=bg_color)
        ax.add_patch(rect)
        ax.text(x + w/2, y + h - 0.28, title, fontsize=10.5, fontweight='bold', ha='center', va='center', color=title_color)
        if subtitle:
            ax.text(x + w/2, y + h - 0.52, subtitle, fontsize=8, style='italic', ha='center', va='center', color='#4A5568')
            start_y = y + h - 0.78
        else:
            start_y = y + h - 0.58
        
        for i, item in enumerate(items):
            ax.text(x + 0.15, start_y - (i * 0.26), f"• {item}", fontsize=8, ha='left', va='center', color='#2D3748')

    def draw_arrow(x1, y1, x2, y2, label=""):
        ax.annotate('', xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.6, shrinkA=3, shrinkB=3))
        if label:
            mx, my = (x1 + x2)/2, (y1 + y2)/2
            ax.text(mx, my + 0.08, label, fontsize=7.5, ha='center', va='bottom', color='#2B6CB0', fontweight='bold')

    # Tier 1: User / Browser
    draw_box(0.5, 4.9, 3.2, 1.5, "USER / CLIENT TERMINAL", "Candidate Terminal (Chrome / Edge)", 
             ["Webcam & Audio Input", "Browser Display & Controls", "Audio Output (Speaker/Headphone)"], 
             "#EBF8FF", "#3182CE")

    # Tier 2: Presentation Tier
    draw_box(4.4, 4.3, 4.0, 2.1, "PRESENTATION TIER", "React 19 + TypeScript + Vite SPA", 
             ["Landing, Setup & Calibration Views", "InterviewRoom HUD & Question Timer", 
              "3D Interactive Avatar (Three.js / R3F)", "CodingSandbox (Syntax / Test Cases)", 
              "FeedbackDashboard & Radar Analytics"], 
             "#F7FAFC", "#4A5568")

    # Tier 3: Multimodal & Sensory Processing
    draw_box(0.5, 2.4, 3.2, 2.1, "MULTIMODAL SENSORY TIER", "Client-side Hardware API Processing", 
             ["Web Speech API (Speech-to-Text)", "SpeechSynthesis API (Text-to-Speech)", 
              "MediaDevices API (Video/Mic Streams)", "Canvas Attention & Gaze Estimator", 
              "Speech Coach (WPM & Filler Metrics)"], 
             "#FEFCBF", "#D69E2E", title_color="#744210")

    # Tier 4: Intelligence & Controller Layer
    draw_box(4.4, 1.8, 4.0, 2.1, "CONTROLLER & PROMPT ENGINE", "Core Interview Logic & Quality Control", 
             ["geminiService.ts (API Gateway & Retry)", "promptArchitecture.ts (Adaptive Turns)", 
              "questionValidationEngine.ts", "Anti-Memorization (Jaccard Similarity)", 
              "STAR Method Behavioral Evaluator"], 
             "#EDF2F7", "#2B6CB0")

    # Tier 5: External AI Service
    draw_box(9.0, 3.7, 2.5, 1.8, "EXTERNAL AI SERVICE", "Google Gemini Cloud REST API", 
             ["Gemini 2.5 Flash / Pro LLMs", "Dynamic Adaptive Turns", "Technical Accuracy Scoring", "Targeted Follow-up Formulation"], 
             "#FAF5FF", "#805AD5", title_color="#44337A")

    # Tier 6: Curated Fallback Question Bank
    draw_box(9.0, 1.6, 2.5, 1.8, "OFFLINE REPOSITORY", "Local Question Bank (Zero-Network)", 
             ["questionDatabase.ts", "11 Categories (DSA, SQL, OS...)", "Model Solutions & Key Concepts", "Graceful Degradation Fallback"], 
             "#EDFDFD", "#319795", title_color="#234E52")

    # Tier 7: Persistence Layer
    draw_box(4.4, 0.2, 4.0, 1.3, "DATA PERSISTENCE LAYER", "Client-Side Browser Storage", 
             ["HTML5 LocalStorage (ai_interview_history_v2)", "Session Records, Transcripts & Scores", "Learning Roadmap Checklist State"], 
             "#F0FFF4", "#38A169", title_color="#22543D")

    # Arrows between blocks
    draw_arrow(2.1, 4.9, 2.1, 4.5, "A/V Streams")
    draw_arrow(3.7, 5.65, 4.4, 5.65, "User Actions")
    draw_arrow(3.7, 3.45, 4.4, 3.45, "STT Text & Vision")
    draw_arrow(4.4, 2.8, 3.7, 2.8, "TTS Question")
    draw_arrow(6.4, 4.3, 6.4, 3.9, "Session Config")
    draw_arrow(8.4, 2.85, 9.0, 4.3, "JSON REST Calls")
    draw_arrow(9.0, 4.1, 8.4, 2.6, "LLM Response")
    draw_arrow(8.4, 2.3, 9.0, 2.3, "Offline Fallback")
    draw_arrow(6.4, 1.8, 6.4, 1.5, "Save Sessions")

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    plt.savefig(output_path, dpi=180)
    plt.close()
    print(f"Architecture diagram created successfully at {output_path}")

def create_workflow_diagram(output_path="project_submission/workflow_methodology_diagram.png"):
    fig, ax = plt.subplots(figsize=(12, 5.8), dpi=180)
    fig.patch.set_facecolor('#FFFFFF')
    ax.set_facecolor('#FFFFFF')
    ax.set_xlim(0, 12)
    ax.set_ylim(0, 5.8)
    ax.axis('off')

    ax.text(6.0, 5.4, "METHODOLOGY & RUNTIME WORKFLOW PIPELINE", 
            fontsize=14, fontweight='bold', ha='center', color='#1A365D', fontfamily='sans-serif')

    steps = [
        ("Step 1: Setup & Role Config", "Select Role, Company Style,\nInterviewer & Difficulty (1-8)", "#EBF8FF", "#3182CE"),
        ("Step 2: Hardware Readiness", "Mic volume level verification\n& WebCam stream check", "#FEFCBF", "#D69E2E"),
        ("Step 3: Question Generation", "Gemini 2.5 API with\nAnti-Memorization Check", "#FAF5FF", "#805AD5"),
        ("Step 4: Interactive Simulation", "3D Avatar + TTS Question +\nWeb Speech API STT Capture", "#EDFDFD", "#319795"),
        ("Step 5: Multimodal Coaching", "Live WPM, Filler Word Count\n& Canvas Attention Tracking", "#FFF5F5", "#E53E3E"),
        ("Step 6: Adaptive Evaluation", "Technical accuracy scoring,\nFollow-up or Difficulty tuning", "#EDF2F7", "#2B6CB0"),
        ("Step 7: Coding Sandbox", "Algorithmic code editor &\nAI Complexity Review", "#F0FFF4", "#38A169"),
        ("Step 8: Feedback Dashboard", "Multidimensional Radar,\nTranscript Audit & Roadmaps", "#EBF8FF", "#3182CE")
    ]

    y1 = 3.3
    w, h = 2.4, 1.3
    xs1 = [0.4, 3.3, 6.2, 9.1]

    for i in range(4):
        title, desc, bg, border = steps[i]
        rect = patches.FancyBboxPatch((xs1[i], y1), w, h, boxstyle="round,pad=0.06,rounding_size=0.1",
                                     linewidth=1.4, edgecolor=border, facecolor=bg)
        ax.add_patch(rect)
        ax.text(xs1[i] + w/2, y1 + h - 0.25, title, fontsize=8.5, fontweight='bold', ha='center', color='#1A365D')
        ax.text(xs1[i] + w/2, y1 + h/2 - 0.15, desc, fontsize=7.2, ha='center', va='center', color='#2D3748')
        if i < 3:
            ax.annotate('', xy=(xs1[i+1], y1 + h/2), xytext=(xs1[i] + w, y1 + h/2),
                        arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.5))

    ax.annotate('', xy=(xs1[3] + w/2, 2.3), xytext=(xs1[3] + w/2, y1),
                arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.5))

    y2 = 1.0
    row2_indices = [4, 5, 6, 7]
    xs2 = [9.1, 6.2, 3.3, 0.4]

    for j, idx in enumerate(row2_indices):
        title, desc, bg, border = steps[idx]
        rect = patches.FancyBboxPatch((xs2[j], y2), w, h, boxstyle="round,pad=0.06,rounding_size=0.1",
                                     linewidth=1.4, edgecolor=border, facecolor=bg)
        ax.add_patch(rect)
        ax.text(xs2[j] + w/2, y2 + h - 0.25, title, fontsize=8.5, fontweight='bold', ha='center', color='#1A365D')
        ax.text(xs2[j] + w/2, y2 + h/2 - 0.15, desc, fontsize=7.2, ha='center', va='center', color='#2D3748')
        if j < 3:
            ax.annotate('', xy=(xs2[j+1] + w, y2 + h/2), xytext=(xs2[j], y2 + h/2),
                        arrowprops=dict(arrowstyle="->", color="#2B6CB0", lw=1.5))

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    plt.savefig(output_path, dpi=180)
    plt.close()
    print(f"Workflow diagram created successfully at {output_path}")

if __name__ == "__main__":
    create_architecture_diagram()
    create_workflow_diagram()
