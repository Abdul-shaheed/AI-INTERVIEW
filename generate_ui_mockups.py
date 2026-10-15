import os
import matplotlib.pyplot as plt
import matplotlib.patches as patches

def generate_ui_walkthrough(output_path="project_submission/website_ui_walkthrough.png"):
    fig, ax = plt.subplots(figsize=(13.333, 7.5), dpi=180)
    fig.patch.set_facecolor('#0B1120') # Deep Slate
    ax.set_facecolor('#0B1120')
    ax.set_xlim(0, 13.333)
    ax.set_ylim(0, 7.5)
    ax.axis('off')

    ax.text(6.666, 7.0, "WEBSITE DEMONSTRATION & CORE USER INTERFACES", 
            fontsize=17, fontweight='bold', ha='center', color='#FFFFFF', fontfamily='sans-serif')
    ax.text(6.666, 6.65, "Walkthrough of Key Functional Pages (Screenshots & Component Architecture)", 
            fontsize=10.5, style='italic', ha='center', color='#94A3B8', fontfamily='sans-serif')

    screens = [
        {
            "num": "01",
            "title": "LANDING PAGE",
            "sub": "LandingPage.tsx",
            "x": 0.5, "y": 3.4, "w": 5.8, "h": 2.9,
            "badge": "Entry & Discovery",
            "badge_bg": "#3B82F6",
            "elements": [
                "Hero Section: 3D interactive particle sphere (HeroScene.tsx / Three.js)",
                "Live Metric Counters: Practice count, AI accuracy, readiness boost",
                "Feature Tilt Cards: 3D parallax hover cards highlighting capabilities",
                "Direct Navigation: Quick launch button to Dashboard & Question Bank"
            ],
            "capture_note": ">> Recommended Capture: Landing hero view with 3D canvas and feature cards"
        },
        {
            "num": "02",
            "title": "SETUP & CALIBRATION",
            "sub": "InterviewSetup.tsx & JobDescriptionAnalyzer.tsx",
            "x": 6.8, "y": 3.4, "w": 5.8, "h": 2.9,
            "badge": "Pre-Flight & Config",
            "badge_bg": "#8B5CF6",
            "elements": [
                "Role & Track Selection: 24+ Engineering roles, Technical / Coding / HR tracks",
                "Company Simulation & Persona: Google, Amazon, Startup; Strict / Friendly AI",
                "Difficulty Calibration: 8-Level granular difficulty scale (Beginner to Expert)",
                "Hardware Verification: Live mic volume VU meter & webcam preview stream"
            ],
            "capture_note": ">> Recommended Capture: Setup view showing role selection & mic volume test"
        },
        {
            "num": "03",
            "title": "LIVE INTERVIEW ROOM",
            "sub": "InterviewRoom.tsx & CodingSandbox.tsx",
            "x": 0.5, "y": 0.35, "w": 5.8, "h": 2.9,
            "badge": "Interactive Simulation",
            "badge_bg": "#10B981",
            "elements": [
                "3D AI Avatar: Procedural avatar reacting to speaking/listening states",
                "Speech Coach HUD: Real-time Words Per Minute (WPM) & Vocal Filler Counter",
                "Vision Proctoring: Canvas-based attention tracking & eye-contact estimator",
                "Coding Sandbox: In-browser code editor (JS, Python, Java, C++, C) + AI review"
            ],
            "capture_note": ">> Recommended Capture: Active interview room with 3D avatar & speech HUD"
        },
        {
            "num": "04",
            "title": "FEEDBACK & RADAR DASHBOARD",
            "sub": "FeedbackDashboard.tsx & ProgressComparison.tsx",
            "x": 6.8, "y": 0.35, "w": 5.8, "h": 2.9,
            "badge": "Diagnostics & Growth",
            "badge_bg": "#F59E0B",
            "elements": [
                "Multidimensional Radar: Accuracy, Communication, Problem Solving, Confidence",
                "Transcript Audit: Timestamped candidate answers paired with AI model answers",
                "Remedial Study Guides: Dynamic concept cards with syntax-highlighted code",
                "Longitudinal Growth Tracker: Score progression across historical mock attempts"
            ],
            "capture_note": ">> Recommended Capture: Radar chart view with question-by-question breakdown"
        }
    ]

    for s in screens:
        rect = patches.FancyBboxPatch((s["x"], s["y"]), s["w"], s["h"], boxstyle="round,pad=0.08,rounding_size=0.18",
                                     linewidth=1.4, edgecolor="#334155", facecolor="#1E293B")
        ax.add_patch(rect)

        badge_rect = patches.FancyBboxPatch((s["x"] + s["w"] - 1.9, s["y"] + s["h"] - 0.42), 1.7, 0.32,
                                           boxstyle="round,pad=0.04,rounding_size=0.08",
                                           linewidth=0, facecolor=s["badge_bg"])
        ax.add_patch(badge_rect)
        ax.text(s["x"] + s["w"] - 1.05, s["y"] + s["h"] - 0.26, s["badge"],
                fontsize=7.5, fontweight='bold', ha='center', va='center', color='#FFFFFF')

        ax.text(s["x"] + 0.25, s["y"] + s["h"] - 0.3, f"[{s['num']}]",
                fontsize=11, fontweight='bold', color=s["badge_bg"])
        ax.text(s["x"] + 0.75, s["y"] + s["h"] - 0.3, s["title"],
                fontsize=11, fontweight='bold', color='#FFFFFF')
        ax.text(s["x"] + 0.25, s["y"] + s["h"] - 0.55, f"Component: {s['sub']}",
                fontsize=7.8, style='italic', color='#94A3B8')

        ax.plot([s["x"] + 0.25, s["x"] + s["w"] - 0.25], [s["y"] + s["h"] - 0.68, s["y"] + s["h"] - 0.68],
                color='#334155', lw=1.0)

        for idx, el in enumerate(s["elements"]):
            ey = s["y"] + s["h"] - 0.95 - (idx * 0.36)
            ax.text(s["x"] + 0.3, ey, "[x]", fontsize=8.0, color=s["badge_bg"], fontweight='bold')
            ax.text(s["x"] + 0.6, ey, el, fontsize=8.0, color='#E2E8F0', va='center')

        cn_rect = patches.FancyBboxPatch((s["x"] + 0.2, s["y"] + 0.15), s["w"] - 0.4, 0.4,
                                        boxstyle="round,pad=0.04,rounding_size=0.08",
                                        linewidth=0.8, edgecolor='#475569', facecolor='#0F172A')
        ax.add_patch(cn_rect)
        ax.text(s["x"] + s["w"]/2, s["y"] + 0.35, s["capture_note"],
                fontsize=7.5, fontweight='bold', color='#38BDF8', ha='center', va='center')

    os.makedirs(os.path.dirname(output_path), exist_ok=True)
    plt.savefig(output_path, dpi=180)
    plt.close()
    print(f"UI Walkthrough diagram created successfully at {output_path}")

if __name__ == "__main__":
    generate_ui_walkthrough()
