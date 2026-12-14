import React, { useState, useEffect, useRef } from 'react';
import { 
  ROLE_PROFILES, 
  COMPANY_STYLES, 
  INTERVIEWER_PERSONALITIES, 
  DIFFICULTY_SCALE,
  DifficultyLevelNumber,
  QUESTION_CATEGORIES,
  SESSION_MODES,
  InterviewTrackMode,
  INTERVIEW_TRACK_MODES
} from './interviewTaxonomy';
import InterviewModeSelector from './InterviewModeSelector';
import JobDescriptionAnalyzer from './JobDescriptionAnalyzer';
import { Briefcase, Sparkles, Check, FileText, GraduationCap, Building, User } from 'lucide-react';
import { useAuth } from './AuthContext';

interface InterviewSetupProps {
  onBack: () => void;
  onStartInterview: (config: {
    role: string;
    interviewer: string;
    isRecruiterMode: boolean;
    skills: string[];
    mode: 'VOICE' | 'CODING';
    trackMode: InterviewTrackMode;
    company: string;
    difficulty: 'Easy' | 'Medium' | 'Hard' | 'Expert';
    difficultyLevel?: number;
    sessionMode?: string;
    topic: string;
    round: string;
    interviewMode: string;
    jobDescription: string;
    cameraGranted?: boolean;
    matchedSkills?: string[];
    missingSkills?: string[];
  }) => void;
  calibratedSkills: string[];
  onPreFetchFirstQuestion?: (config: any) => void;
  resumeReport?: any;
}

export default function InterviewSetup({ onBack, onStartInterview, calibratedSkills, onPreFetchFirstQuestion, resumeReport }: InterviewSetupProps) {
  const { user } = useAuth();
  const [role, setRole] = useState(() =>
    user?.targetRole && ROLE_PROFILES[user.targetRole] ? user.targetRole : 'Software Engineer'
  );
  const [trackMode, setTrackMode] = useState<InterviewTrackMode>(resumeReport ? 'RESUME_BASED' : 'TECHNICAL');

  useEffect(() => {
    if (user?.targetRole && ROLE_PROFILES[user.targetRole]) {
      setRole(user.targetRole);
    }
  }, [user]);
  const [mode, setMode] = useState<'VOICE' | 'CODING'>('VOICE');
  const [selectedInterviewer, setSelectedInterviewer] = useState('Strict');
  const [isRecruiterMode, setIsRecruiterMode] = useState(false);
  
  // Custom calibration state variables
  const [company, setCompany] = useState('Google');
  const [difficultyLevel, setDifficultyLevel] = useState<DifficultyLevelNumber>(4);
  const [sessionMode, setSessionMode] = useState('FULL_INTERVIEW');
  const [topic, setTopic] = useState('All');
  const [round, setRound] = useState('All');

  // Dynamic Interview Engine states
  const [interviewMode, setInterviewMode] = useState(resumeReport ? 'Resume' : 'Google');
  const [jobDescription, setJobDescription] = useState('');
  const [customCompany, setCustomCompany] = useState('');

  // Phase 2 & 3 JD Analysis states
  const [showJdAnalyzer, setShowJdAnalyzer] = useState(false);
  const [jdAnalysis, setJdAnalysis] = useState<any>(null);
  const [resumeJdMatch, setResumeJdMatch] = useState<any>(null);
  const [activeSkills, setActiveSkills] = useState<string[]>(calibratedSkills);

  const [setupStep, setSetupStep] = useState<'SETTINGS' | 'PERMISSIONS'>('SETTINGS');

  const [hasCamera, setHasCamera] = useState(false);
  const [hasMic, setHasMic] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [micVolume, setMicVolume] = useState(0);

  const videoPreviewRef = useRef<HTMLVideoElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const interviewers = Object.values(INTERVIEWER_PERSONALITIES);

  useEffect(() => {
    const handleFSChange = () => setIsFullscreen(!!(document.fullscreenElement || (document as any).webkitFullscreenElement));
    const handleOnlineStatus = () => setIsOnline(navigator.onLine);

    document.addEventListener('fullscreenchange', handleFSChange);
    document.addEventListener('webkitfullscreenchange', handleFSChange);
    window.addEventListener('online', handleOnlineStatus);
    window.addEventListener('offline', handleOnlineStatus);

    return () => {
      document.removeEventListener('fullscreenchange', handleFSChange);
      document.removeEventListener('webkitfullscreenchange', handleFSChange);
      window.removeEventListener('online', handleOnlineStatus);
      window.removeEventListener('offline', handleOnlineStatus);
      cleanupDevices();
    };
  }, []);

  const cleanupDevices = () => {
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach(track => {
        try { track.stop(); } catch (e) {}
      });
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        if (audioCtxRef.current.state !== 'closed') {
          audioCtxRef.current.close().catch(() => {});
        }
      } catch (e) {}
      audioCtxRef.current = null;
    }
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
  };

  const getDifficultyString = (lvl: DifficultyLevelNumber): 'Easy' | 'Medium' | 'Hard' | 'Expert' => {
    if (lvl <= 2) return 'Easy';
    if (lvl <= 4) return 'Medium';
    if (lvl <= 6) return 'Hard';
    return 'Expert';
  };

  const handleLaunch = () => {
    setSetupStep('PERMISSIONS');
    if (onPreFetchFirstQuestion) {
      const selectedRoleProfile = ROLE_PROFILES[role];
      const skillsToUse = activeSkills.length > 0 ? activeSkills : (calibratedSkills.length > 0 ? calibratedSkills : (selectedRoleProfile?.primarySkills || ['Data Structures', 'System Design', 'Algorithms']));
      
      onPreFetchFirstQuestion({
        role,
        interviewer: selectedInterviewer,
        isRecruiterMode,
        skills: skillsToUse,
        mode,
        trackMode,
        company: company === 'Custom' ? (customCompany || 'Custom Company') : company,
        difficulty: getDifficultyString(difficultyLevel),
        difficultyLevel,
        sessionMode,
        topic,
        round,
        interviewMode,
        jobDescription,
        matchedSkills: resumeJdMatch?.matchedSkills || (jdAnalysis?.requiredSkills || []),
        missingSkills: resumeJdMatch?.missingSkills || [],
      });
    }
  };

  const handleGrantPermissions = async () => {
    cleanupDevices();
    let videoStream: MediaStream | null = null;
    let audioStream: MediaStream | null = null;

    // 1. Request Camera Access
    try {
      videoStream = await navigator.mediaDevices.getUserMedia({ video: true });
      setHasCamera(true);
    } catch (err) {
      console.warn("Camera request denied or unavailable:", err);
      setHasCamera(false);
    }

    // 2. Request Microphone Access
    try {
      audioStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setHasMic(true);
    } catch (err) {
      console.warn("Microphone request denied or unavailable:", err);
      setHasMic(false);
    }

    // 3. Bind Streams and visualizers if successful
    try {
      const tracks = [
        ...(videoStream ? videoStream.getVideoTracks() : []),
        ...(audioStream ? audioStream.getAudioTracks() : [])
      ];

      if (tracks.length > 0) {
        const stream = new MediaStream(tracks);
        micStreamRef.current = stream;

        // Render camera preview if camera granted
        if (videoStream) {
          setTimeout(() => {
            if (videoPreviewRef.current) {
              videoPreviewRef.current.srcObject = stream;
            }
          }, 100);
        }

        // Initialize mic level visualizer if mic granted
        if (audioStream) {
          const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
          if (AudioContextClass) {
            const audioCtx = new AudioContextClass();
            if (audioCtx.state === 'suspended') {
              audioCtx.resume().catch(() => {});
            }
            const source = audioCtx.createMediaStreamSource(audioStream);
            const analyser = audioCtx.createAnalyser();
            analyser.fftSize = 64;
            source.connect(analyser);

            const bufferLength = analyser.frequencyBinCount;
            const dataArray = new Uint8Array(bufferLength);

            const updateVolume = () => {
              if (!audioCtxRef.current || audioCtx.state === 'closed') return;
              analyser.getByteFrequencyData(dataArray);
              let sum = 0;
              for (let i = 0; i < bufferLength; i++) {
                sum += dataArray[i];
              }
              const avg = sum / bufferLength;
              setMicVolume(Math.min(100, Math.floor((avg / 128) * 100)));
              animFrameRef.current = requestAnimationFrame(updateVolume);
            };

            updateVolume();
            audioCtxRef.current = audioCtx;
          }
        }
      }

      if (!videoStream || !audioStream) {
        alert("Camera or Microphone permission was denied or device is busy. Please click the camera icon in your browser address bar to grant access.");
      }
    } catch (err) {
      console.warn("Stream binding failed:", err);
    }
  };

  const handleEnableFullscreen = () => {
    const el = document.documentElement;
    if (el.requestFullscreen) {
      el.requestFullscreen().catch(err => console.warn("Fullscreen request blocked:", err));
    } else if ((el as any).webkitRequestFullscreen) {
      (el as any).webkitRequestFullscreen();
    }
  };

  const handleStartChamber = () => {
    const isFS = !!(document.fullscreenElement || (document as any).webkitFullscreenElement);
    if (!isFS) {
      alert("Please enable Full Screen mode before starting the interview.");
      return;
    }

    cleanupDevices();
    const selectedRoleProfile = ROLE_PROFILES[role];
    const skillsToUse = activeSkills.length > 0 ? activeSkills : (calibratedSkills.length > 0 ? calibratedSkills : (selectedRoleProfile?.primarySkills || ['Data Structures', 'System Design', 'Algorithms']));

    onStartInterview({
      role,
      interviewer: selectedInterviewer,
      isRecruiterMode,
      skills: skillsToUse,
      mode,
      trackMode,
      company: company === 'Custom' ? (customCompany || 'Custom Company') : company,
      difficulty: getDifficultyString(difficultyLevel),
      difficultyLevel,
      sessionMode,
      topic,
      round,
      interviewMode,
      jobDescription,
      cameraGranted: hasCamera,
      matchedSkills: resumeJdMatch?.matchedSkills || (jdAnalysis?.requiredSkills || []),
      missingSkills: resumeJdMatch?.missingSkills || [],
    });
  };

  // Group roles by domain
  const rolesByDomain = Object.values(ROLE_PROFILES).reduce((acc, r) => {
    if (!acc[r.domain]) acc[r.domain] = [];
    acc[r.domain].push(r);
    return acc;
  }, {} as Record<string, typeof ROLE_PROFILES[keyof typeof ROLE_PROFILES][]>);

  return (
    <div style={styles.container}>
      <div className="gradient-blob" style={{ top: '10%', right: '5%', width: '500px', height: '500px' }} />
      
      {setupStep === 'SETTINGS' ? (
        <div style={styles.innerContainer} className="glass-panel">
          <div style={styles.header}>
            <button className="btn-premium btn-premium-secondary" onClick={onBack} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              ← Back
            </button>
            <div style={{ textAlign: 'center' }}>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Select Interview Role &amp; Calibrate</h2>
              {user && (
                <div style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', marginTop: '6px', padding: '4px 12px', borderRadius: '100px', backgroundColor: 'rgba(139, 92, 246, 0.12)', border: '1px solid rgba(139, 92, 246, 0.25)', fontSize: '0.78rem' }}>
                  <GraduationCap size={14} style={{ color: 'hsl(var(--accent-primary))' }} />
                  <span style={{ fontWeight: 600, color: 'hsl(var(--text-bright))' }}>{user.fullName}</span>
                  {user.studentId && <span style={{ color: 'hsl(var(--accent-secondary))' }}>({user.studentId})</span>}
                  {user.collegeName && <span style={{ color: 'hsl(var(--text-muted))' }}>• {user.collegeName}</span>}
                </div>
              )}
            </div>
            <div style={{ width: '70px' }} />
          </div>

          {/* Highlighted Interview Role Selection */}
          <div
            style={{
              marginBottom: '24px',
              padding: '18px 20px',
              borderRadius: '16px',
              background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.1) 0%, rgba(6, 182, 212, 0.06) 100%)',
              border: '1px solid rgba(139, 92, 246, 0.3)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'hsl(var(--text-bright))', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Briefcase size={17} style={{ color: 'hsl(var(--accent-primary))' }} />
                  Target Interview Role
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', marginTop: '2px' }}>
                  Choose the role you are interviewing for. Questions, rubric, and difficulty adapt to this track.
                </p>
              </div>
              <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'hsl(var(--accent-secondary))', padding: '4px 10px', borderRadius: '999px', background: 'rgba(6, 182, 212, 0.12)', border: '1px solid rgba(6, 182, 212, 0.25)' }}>
                {ROLE_PROFILES[role]?.name || role}
              </span>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '12px' }}>
              {['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer'].map((quickRole) => {
                if (!ROLE_PROFILES[quickRole]) return null;
                const active = role === quickRole;
                return (
                  <button
                    key={quickRole}
                    type="button"
                    onClick={() => setRole(quickRole)}
                    style={{
                      padding: '7px 14px',
                      borderRadius: '10px',
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      cursor: 'pointer',
                      border: active ? '1px solid hsl(var(--accent-primary))' : '1px solid rgba(255, 255, 255, 0.1)',
                      background: active ? 'rgba(139, 92, 246, 0.24)' : 'rgba(255, 255, 255, 0.03)',
                      color: active ? '#fff' : 'hsl(var(--text-main))',
                    }}
                  >
                    {quickRole}
                  </button>
                );
              })}
            </div>

            <select value={role} onChange={(e) => setRole(e.target.value)} style={styles.select}>
              {Object.entries(rolesByDomain).map(([domain, rolesList]) => (
                <optgroup key={domain} label={domain}>
                  {rolesList.map(r => (
                    <option key={r.id} value={r.id}>
                      {r.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </div>
          
          {/* Phase 1: Professional Interview Mode Selection System */}
          <div style={{ marginBottom: '24px' }}>
            <InterviewModeSelector
              selectedMode={trackMode}
              onSelectMode={(m) => {
                setTrackMode(m);
                if (m === 'CODING') {
                  setMode('CODING');
                } else if (m === 'RESUME_BASED') {
                  setInterviewMode('Resume');
                }
              }}
            />
          </div>

          {/* Phase 2 & 3: Job Description Analyzer & Resume Alignment */}
          <div style={{ marginBottom: '24px' }}>
            {showJdAnalyzer ? (
              <JobDescriptionAnalyzer
                initialJd={jobDescription}
                calibratedSkills={calibratedSkills}
                resumeReport={resumeReport}
                onApplyCalibration={(data) => {
                  setJobDescription(data.jobDescription);
                  setJdAnalysis(data.jdAnalysis);
                  setResumeJdMatch(data.resumeJdMatch);
                  setActiveSkills(data.recommendedSkills);
                  setInterviewMode('JD');
                  setShowJdAnalyzer(false);
                }}
                onClose={() => setShowJdAnalyzer(false)}
              />
            ) : (
              <div
                style={{
                  background: jdAnalysis
                    ? 'linear-gradient(135deg, rgba(16,185,129,0.08) 0%, rgba(139,92,246,0.06) 100%)'
                    : 'rgba(255,255,255,0.02)',
                  border: `1px solid ${jdAnalysis ? 'rgba(16,185,129,0.3)' : 'rgba(255,255,255,0.08)'}`,
                  borderRadius: '14px',
                  padding: '16px 20px',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: '16px',
                  flexWrap: 'wrap'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                  <div
                    style={{
                      width: '42px',
                      height: '42px',
                      borderRadius: '10px',
                      background: jdAnalysis ? 'rgba(16,185,129,0.15)' : 'rgba(139,92,246,0.12)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: jdAnalysis ? '#10b981' : '#a78bfa'
                    }}
                  >
                    <Briefcase size={22} />
                  </div>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span style={{ fontWeight: 700, fontSize: '0.95rem', color: '#fff' }}>
                        {jdAnalysis ? 'Job Description Calibrated' : 'Calibrate with Job Description (JD)'}
                      </span>
                      {jdAnalysis && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: 'rgba(16,185,129,0.2)',
                            color: '#10b981',
                            fontWeight: 700
                          }}
                        >
                          ✓ Profile Active
                        </span>
                      )}
                      {resumeJdMatch && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: 'rgba(139,92,246,0.2)',
                            color: '#c084fc',
                            fontWeight: 700
                          }}
                        >
                          {resumeJdMatch.matchScore}% Resume Match
                        </span>
                      )}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '3px 0 0 0' }}>
                      {jdAnalysis
                        ? `Required: ${jdAnalysis.requiredSkills?.slice(0, 5).join(', ')}${(jdAnalysis.requiredSkills?.length || 0) > 5 ? '...' : ''} • Missing: ${resumeJdMatch?.missingSkills?.slice(0, 3).join(', ') || 'None'}`
                        : 'Paste or upload a target job description to extract required skills, match with your resume, and calibrate questions.'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-premium btn-premium-secondary"
                  onClick={() => setShowJdAnalyzer(true)}
                  style={{ padding: '8px 16px', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  <Sparkles size={14} />
                  {jdAnalysis ? 'Edit / Re-analyze JD' : 'Analyze Job Description →'}
                </button>
              </div>
            )}
          </div>

          <div style={styles.settingsGrid}>
            {/* 1. Assessment Mode */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Assessment Mode</label>
              <select value={mode} onChange={(e) => setMode(e.target.value as 'VOICE' | 'CODING')} style={styles.select}>
                <option value="VOICE">Conversational Prep (Voice Prompts, Follow-ups & AI Speech Coach)</option>
                <option value="CODING">Data Structures & Coding Sandbox (Code Editor, Big-O Complexity & Tests)</option>
              </select>
            </div>

            {/* 3. Target Company */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Target Company</label>
              <select value={company} onChange={(e) => setCompany(e.target.value)} style={styles.select}>
                <optgroup label="Global Tech Giants">
                  <option value="Google">Google (Scale & Rigor)</option>
                  <option value="Microsoft">Microsoft (Quality & Testing)</option>
                  <option value="Amazon">Amazon (Leadership & Distributed Systems)</option>
                  <option value="Meta">Meta (Speed & Algorithms)</option>
                  <option value="Apple">Apple</option>
                  <option value="Netflix">Netflix</option>
                  <option value="Oracle">Oracle</option>
                  <option value="Adobe">Adobe</option>
                  <option value="Atlassian">Atlassian</option>
                  <option value="Uber">Uber</option>
                  <option value="Airbnb">Airbnb</option>
                  <option value="Salesforce">Salesforce</option>
                  <option value="Nvidia">Nvidia</option>
                  <option value="Tesla">Tesla</option>
                  <option value="Spotify">Spotify</option>
                </optgroup>
                <optgroup label="Bengaluru Tech Unicorns 🚀">
                  <option value="Flipkart">Flipkart (Bengaluru)</option>
                  <option value="Swiggy">Swiggy (Bengaluru)</option>
                  <option value="Zomato">Zomato (Bengaluru)</option>
                  <option value="Razorpay">Razorpay (Bengaluru)</option>
                  <option value="Zerodha">Zerodha (Bengaluru)</option>
                  <option value="PhonePe">PhonePe (Bengaluru)</option>
                  <option value="Ola">Ola (Bengaluru)</option>
                  <option value="Meesho">Meesho (Bengaluru)</option>
                  <option value="CRED">CRED (Bengaluru)</option>
                  <option value="Postman">Postman (Bengaluru)</option>
                  <option value="Freshworks">Freshworks (Bengaluru / Chennai)</option>
                  <option value="BrowserStack">BrowserStack (Bengaluru / Mumbai)</option>
                  <option value="InMobi">InMobi (Bengaluru)</option>
                  <option value="Groww">Groww (Bengaluru)</option>
                  <option value="Cure.fit">Cure.fit / Cult.fit (Bengaluru)</option>
                  <option value="Juspay">Juspay (Bengaluru)</option>
                  <option value="Dream11">Dream11 (Bengaluru / Mumbai)</option>
                  <option value="Infosys">Infosys (Bengaluru HQ)</option>
                  <option value="Wipro">Wipro (Bengaluru HQ)</option>
                  <option value="Tech Mahindra">Tech Mahindra (Bengaluru)</option>
                </optgroup>
                <option value="Custom">Custom Company Style</option>
              </select>
            </div>

            {company === 'Custom' && (
              <div style={styles.formGroup}>
                <label style={styles.label}>Custom Company Name</label>
                <input
                  type="text"
                  value={customCompany}
                  onChange={(e) => setCustomCompany(e.target.value)}
                  placeholder="Enter Target Company name..."
                  style={styles.input}
                />
              </div>
            )}

            {/* 4. Company Interview Style */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Company Simulation Strategy</label>
              <select value={interviewMode} onChange={(e) => setInterviewMode(e.target.value)} style={styles.select}>
                <option value="Google">Google-Style (Algorithmic Complexity, Scale & Ambiguity)</option>
                <option value="Microsoft">Microsoft-Style (Correctness, Agile Design & Testing)</option>
                <option value="Amazon">Amazon-Style (Leadership Principles & Distributed Systems)</option>
                <option value="Meta">Meta-Style (Rapid Problem Solving & Product Architecture)</option>
                <option value="Startup">High-Growth Startup (Practical Shipping, Debugging, APIs & DBs)</option>
                <option value="Bengaluru Startup">Bengaluru Tech Unicorn (Redis Locks, Kafka Queues, Microservices)</option>
                <option value="Resume">Resume-Based Deep Dive (Direct Verification of Candidate Projects)</option>
                <option value="JD">Job Description-Aligned Assessment</option>
                <option value="Custom">Custom Tailored Competency</option>
              </select>
            </div>

            {interviewMode === 'JD' && (
              <div style={styles.formGroup}>
                <label style={styles.label}>Paste Job Description</label>
                <textarea
                  value={jobDescription}
                  onChange={(e) => setJobDescription(e.target.value)}
                  placeholder="Paste the target job description requirements here..."
                  style={styles.textarea}
                />
              </div>
            )}

            {/* 5. 8-Level Adaptive Difficulty Scale */}
            <div style={styles.formGroup}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={styles.label}>
                  Adaptive Difficulty: Level {difficultyLevel} / 8 ({DIFFICULTY_SCALE[difficultyLevel].name})
                </label>
                <span style={{ fontSize: '0.75rem', color: 'hsl(var(--accent-secondary))' }}>
                  {DIFFICULTY_SCALE[difficultyLevel].name}
                </span>
              </div>
              <input
                type="range"
                min="1"
                max="8"
                step="1"
                value={difficultyLevel}
                onChange={(e) => setDifficultyLevel(Number(e.target.value) as DifficultyLevelNumber)}
                style={{ width: '100%', accentColor: 'hsl(var(--accent-primary))', cursor: 'pointer' }}
              />
              <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', margin: 0 }}>
                {DIFFICULTY_SCALE[difficultyLevel].description}
              </p>
            </div>

            {/* 6. Session Duration Mode */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Session Format</label>
              <select value={sessionMode} onChange={(e) => setSessionMode(e.target.value)} style={styles.select}>
                {Object.values(SESSION_MODES).map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.questionCount} Questions)
                  </option>
                ))}
              </select>
            </div>

            {/* 7. Focus Category */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Focus Category / Taxonomy</label>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} style={styles.select}>
                <option value="All">All Categories (Adaptive Distribution)</option>
                {Object.values(QUESTION_CATEGORIES).map(cat => (
                  <option key={cat.id} value={cat.name}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>

            {/* 8. Interview Round */}
            <div style={styles.formGroup}>
              <label style={styles.label}>Interview Round</label>
              <select value={round} onChange={(e) => setRound(e.target.value)} style={styles.select}>
                <option value="All">All Rounds</option>
                <option value="Phone Screening">Phone Screening</option>
                <option value="Technical Round 1">Technical Round 1 (Algorithms & Fundamentals)</option>
                <option value="Technical Round 2">Technical Round 2 (Deep Dive & Implementation)</option>
                <option value="System Design">System Design & Architecture</option>
                <option value="Hiring Manager">Hiring Manager (STAR Behavioral & Leadership)</option>
                <option value="HR Round">HR Round</option>
              </select>
            </div>

            {calibratedSkills.length > 0 ? (
              <div style={styles.resumeBadgeContainer}>
                <div style={styles.resumeBadge}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                  Resume Active: Questions Calibrated to {calibratedSkills.slice(0, 4).join(', ')}...
                </div>
              </div>
            ) : (
              <div style={styles.resumeBadgeContainer}>
                <div style={{ ...styles.resumeBadge, background: 'rgba(255,255,255,0.02)', borderColor: 'rgba(255,255,255,0.08)', color: 'hsl(var(--text-muted))' }}>
                  Standard Calibration (No Resume Uploaded)
                </div>
              </div>
            )}

            {/* 9. Interviewer Personality Selection */}
            <div style={{ gridColumn: '1 / -1', marginTop: '10px' }}>
              <label style={styles.label}>Select Interviewer Persona & Demeanor</label>
              <div style={styles.interviewerGrid}>
                {interviewers.map(p => {
                  const isSelected = selectedInterviewer === p.id;
                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedInterviewer(p.id)}
                      style={{
                        ...styles.interviewerCard,
                        borderColor: isSelected ? 'hsl(var(--accent-primary))' : 'rgba(255, 255, 255, 0.08)',
                        background: isSelected ? 'rgba(139, 92, 246, 0.08)' : 'rgba(255, 255, 255, 0.02)',
                      }}
                    >
                      <div style={{ ...styles.avatarIcon, backgroundColor: p.avatarBg, color: p.avatarColor }}>
                        {p.avatarEmoji}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'hsl(var(--text-bright))' }}>{p.name}</span>
                          <span style={{ fontSize: '0.7rem', color: 'hsl(var(--accent-secondary))' }}>{p.title}</span>
                        </div>
                        <p style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', margin: '4px 0 0 0', lineHeight: '1.3' }}>
                          {p.description}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Button */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '24px' }}>
            <button className="btn-premium btn-premium-primary" onClick={handleLaunch} style={{ padding: '12px 32px', fontSize: '1rem', fontWeight: 700 }}>
              Continue to Environment Check →
            </button>
          </div>
        </div>
      ) : (
        <div style={styles.innerContainer} className="glass-panel">
          <div style={styles.header}>
            <button className="btn-premium btn-premium-secondary" onClick={() => setSetupStep('SETTINGS')} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
              ← Reconfigure Setup
            </button>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800 }}>Pre-Interview Chamber Check</h2>
            <div style={{ width: '70px' }} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px', marginTop: '20px' }}>
            {/* Left: Device Verification & Controls */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={styles.checkCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600 }}>1. Camera & Mic Access</span>
                  <span style={{ color: hasCamera && hasMic ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))', fontSize: '0.85rem', fontWeight: 700 }}>
                    {hasCamera && hasMic ? '✓ Verified' : 'Action Required'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '6px 0 12px 0' }}>
                  Real-time face tracking and speech synthesis require hardware permissions.
                </p>
                <button className="btn-premium btn-premium-secondary" onClick={handleGrantPermissions} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                  {hasCamera && hasMic ? 'Re-test Hardware' : '⚡ Grant Camera & Mic Access'}
                </button>
                {hasMic && (
                  <div style={{ marginTop: '12px' }}>
                    <div style={{ fontSize: '0.75rem', color: 'hsl(var(--text-muted))', marginBottom: '4px' }}>Mic Input Volume:</div>
                    <div style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                      <div style={{ height: '100%', width: `${micVolume}%`, backgroundColor: 'hsl(var(--accent-emerald))', transition: 'width 0.1s ease' }} />
                    </div>
                  </div>
                )}
              </div>

              <div style={styles.checkCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600 }}>2. Full Screen Mode</span>
                  <span style={{ color: isFullscreen ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-amber))', fontSize: '0.85rem', fontWeight: 700 }}>
                    {isFullscreen ? '✓ Active' : 'Required'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '6px 0 12px 0' }}>
                  To maintain interview integrity, full screen mode is enforced during the session.
                </p>
                <button className="btn-premium btn-premium-secondary" onClick={handleEnableFullscreen} style={{ padding: '8px 16px', fontSize: '0.85rem' }}>
                  {isFullscreen ? '✓ Full Screen Enabled' : '⛶ Enable Full Screen'}
                </button>
              </div>

              <div style={styles.checkCard}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontWeight: 600 }}>3. Internet Connectivity</span>
                  <span style={{ color: isOnline ? 'hsl(var(--accent-emerald))' : 'hsl(var(--accent-rose))', fontSize: '0.85rem', fontWeight: 700 }}>
                    {isOnline ? '✓ Online' : 'Offline'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8rem', color: 'hsl(var(--text-muted))', margin: '6px 0 0 0' }}>
                  Connected to Gemini Pro AI endpoints with local database fallback.
                </p>
              </div>
            </div>

            {/* Right: Camera Preview */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(0,0,0,0.4)', borderRadius: '16px', border: '1px solid rgba(255,255,255,0.08)', padding: '20px', minHeight: '280px' }}>
              {hasCamera ? (
                <video
                  ref={videoPreviewRef}
                  autoPlay
                  playsInline
                  muted
                  style={{ width: '100%', maxHeight: '240px', borderRadius: '12px', objectFit: 'cover', transform: 'scaleX(-1)' }}
                />
              ) : (
                <div style={{ textAlign: 'center', color: 'hsl(var(--text-muted))' }}>
                  <div style={{ fontSize: '2.5rem', marginBottom: '8px' }}>📷</div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 600 }}>Camera Stream Inactive</div>
                  <p style={{ fontSize: '0.75rem', marginTop: '4px' }}>Click "Grant Camera & Mic Access" to initialize hardware.</p>
                </div>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '28px', gap: '12px' }}>
            <button className="btn-premium btn-premium-secondary" onClick={() => setSetupStep('SETTINGS')} style={{ padding: '12px 24px', fontSize: '0.9rem' }}>
              Cancel
            </button>
            <button
              className="btn-premium btn-premium-primary"
              onClick={handleStartChamber}
              style={{ padding: '12px 36px', fontSize: '1rem', fontWeight: 800 }}
            >
              Enter Interview Chamber →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    padding: '40px 20px',
    position: 'relative',
    overflow: 'hidden'
  },
  innerContainer: {
    maxWidth: '960px',
    width: '100%',
    padding: '36px',
    borderRadius: '24px',
    backgroundColor: '#0c0e14',
    border: '1px solid rgba(139, 92, 246, 0.2)',
    boxShadow: '0 25px 60px rgba(0, 0, 0, 0.8)',
    position: 'relative',
    zIndex: 10
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
    paddingBottom: '20px',
    marginBottom: '24px'
  },
  settingsGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '20px'
  },
  formGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '8px'
  },
  label: {
    fontSize: '0.85rem',
    fontWeight: 700,
    color: 'hsl(var(--text-bright))',
    display: 'flex',
    alignItems: 'center'
  },
  select: {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.9rem',
    cursor: 'pointer'
  },
  input: {
    width: '100%',
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.9rem'
  },
  textarea: {
    width: '100%',
    minHeight: '90px',
    padding: '12px 14px',
    borderRadius: '12px',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    backgroundColor: 'rgba(0, 0, 0, 0.4)',
    color: 'hsl(var(--text-bright))',
    fontSize: '0.85rem',
    fontFamily: 'Inter, sans-serif',
    lineHeight: '1.4',
    resize: 'vertical'
  },
  resumeBadgeContainer: {
    gridColumn: '1 / -1',
    display: 'flex',
    marginTop: '4px'
  },
  resumeBadge: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: '8px',
    padding: '8px 16px',
    borderRadius: '10px',
    background: 'rgba(16, 185, 129, 0.1)',
    border: '1px solid rgba(16, 185, 129, 0.3)',
    color: 'hsl(var(--accent-emerald))',
    fontSize: '0.825rem',
    fontWeight: 600
  },
  interviewerGrid: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '12px',
    marginTop: '6px'
  },
  interviewerCard: {
    display: 'flex',
    alignItems: 'center',
    gap: '14px',
    padding: '14px 16px',
    borderRadius: '14px',
    border: '1px solid rgba(255, 255, 255, 0.08)',
    cursor: 'pointer',
    transition: 'all 0.2s ease'
  },
  avatarIcon: {
    width: '40px',
    height: '40px',
    borderRadius: '12px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: '1.3rem',
    flexShrink: 0
  },
  checkCard: {
    padding: '16px 18px',
    borderRadius: '14px',
    backgroundColor: 'rgba(255, 255, 255, 0.02)',
    border: '1px solid rgba(255, 255, 255, 0.06)'
  }
};
