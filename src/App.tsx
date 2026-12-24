import { lazy, Suspense, useEffect, useRef, useState, type FormEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { BrowserRouter, Link, NavLink, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { gsap } from 'gsap'
import { mountSpaceJourney } from './spaceJourney'
import type { MoonSceneHandle } from './MoonSphere'
import {
  ArrowRight, ArrowDown, ArrowUpRight, Bell, CircuitBoard, Cpu, Download, ExternalLink, Home as HomeIcon,
  LayoutDashboard, LogOut, Menu, Megaphone, Send, Settings, Trophy,
  UserRound, Users, X, CheckCircle2, ClipboardCheck, MessageSquare,
  Eye, EyeOff, Search, Radio, Wrench, Lightbulb, Layers3, Plus, Trash2
} from 'lucide-react'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import './index.css'
import './home.css'
import './dark-theme.css'
import './moonlight.css'
import './cinematic.css'
import './workspace.css'

const MoonSphere = lazy(() => import('./MoonSphere'))

type Profile = {
  id: string; full_name: string; email: string; college_name?: string;
  department?: string; semester?: string; phone?: string; role: 'student' | 'admin';
  created_at?: string
}
type TeamMember = { full_name: string; email: string }
type RecentApplication = Pick<Submission, 'id' | 'application_id' | 'project_title' | 'status'> & {
  profiles?: Pick<Profile, 'full_name'>
}
type Submission = {
  id: string; application_id?: string; user_id: string; project_title?: string;
  problem_description?: string; problem_importance?: string; proposed_solution?: string;
  innovation?: string; technologies?: string; implementation_plan?: string;
  expected_impact?: string; ppt_link?: string; video_link?: string;
  drive_link?: string; github_link?: string; team_members?: TeamMember[];
  declaration_accepted?: boolean; status: string; admin_feedback?: string;
  submitted_at?: string; updated_at: string
}

function useSession() {
  const [session, setSession] = useState<any>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!supabase) {
      const loadDemo = () => {
        try {
          const demo = localStorage.getItem('makersnight-demo-session')
          if (!demo) { setSession(null); setProfile(null); setLoading(false); return }
          const parsed = JSON.parse(demo)
          setSession({ user: { id: parsed.id, email: parsed.email } })
          setProfile({
            id: parsed.id,
            full_name: parsed.full_name,
            email: parsed.email,
            college_name: parsed.college_name || 'College of Engineering Perumon',
            department: parsed.department,
            semester: parsed.semester,
            phone: parsed.phone,
            role: parsed.role || 'student',
            created_at: parsed.created_at
          })
        } catch {
          setSession(null); setProfile(null)
        }
        setLoading(false)
      }
      loadDemo()
      window.addEventListener('makersnight-demo-change', loadDemo)
      return () => window.removeEventListener('makersnight-demo-change', loadDemo)
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      if (next) setLoading(true)
      else {
        setProfile(null)
        setLoading(false)
      }
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session?.user || !supabase) { setProfile(null); setLoading(false); return }
    setLoading(true)
    supabase.from('profiles').select('*').eq('id', session.user.id).single()
      .then(({ data }) => { setProfile(data); setLoading(false) })
  }, [session])
  return { session, profile, loading }
}

function SetupBanner() {
  if (isSupabaseConfigured) return null
  return <div className="setup-banner">Demo mode — configure Supabase in your deployment and redeploy</div>
}

function Logo({ compact = false }: { compact?: boolean }) {
  return (
    <Link className="logo" to="/">
      <span className="logo-mark"><CircuitBoard size={20} /></span>
      {!compact && <span><strong>Maker&apos;sNight</strong><small>2026</small></span>}
    </Link>
  )
}

function MySubmission({ session }: { session: any }) {
  const [submission, setSubmission] = useState<Submission | null>(null)
  useEffect(() => {
    if (!supabase) {
      const demoSubmission = localStorage.getItem('makersnight-demo-submission')
      if (demoSubmission) setSubmission(JSON.parse(demoSubmission))
      return
    }
    if (!session?.user) return
    supabase.from('idea_submissions').select('*').eq('user_id', session.user.id).maybeSingle()
      .then(({ data }) => setSubmission(data))
  }, [session])
  if (!submission) return <div className="empty-state panel"><ClipboardCheck /><h2>No submission yet</h2><p>Complete the idea application to generate your application ID.</p><Link className="button primary" to="/dashboard/submit">Submit Idea</Link></div>
  return (
    <div className="submission-view">
      <div className="submission-summary panel"><div><span className="overline">APPLICATION</span><h1>{submission.application_id}</h1><p>{submission.project_title}</p></div><StatusBadge status={submission.status} /></div>
      {submission.admin_feedback && <div className="feedback-box"><strong>Admin feedback</strong><p>{submission.admin_feedback}</p></div>}
      <div className="panel answer-view">{ideaQuestions.map(([field,title]) => <article key={field}><small>{title}</small><p>{(submission as any)[field] || 'Not provided'}</p></article>)}</div>
      <div className="panel material-view"><h2>Project materials</h2><p><strong>Project files:</strong> {submission.drive_link ? <a href={submission.drive_link} target="_blank" rel="noreferrer">Open Drive folder <ExternalLink size={14}/></a> : 'Not provided'}</p><p><strong>GitHub:</strong> {submission.github_link ? <a href={submission.github_link} target="_blank" rel="noreferrer">Open repository <ExternalLink size={14}/></a> : 'Not provided'}</p><p><strong>PPT:</strong> {submission.ppt_link ? <a href={submission.ppt_link} target="_blank" rel="noreferrer">Open presentation <ExternalLink size={14}/></a> : 'Not provided'}</p><p><strong>Video:</strong> {submission.video_link ? <a href={submission.video_link} target="_blank" rel="noreferrer">Open video <ExternalLink size={14}/></a> : 'Not provided'}</p></div>
      <div className="panel material-view"><h2>Team members</h2><p>{submission.team_members?.length ? submission.team_members.map(member => `${member.full_name} (${member.email})`).join(', ') : 'You are participating as an individual.'}</p></div>
      <Link className="button primary" to="/dashboard/submit">Edit Submission</Link>
    </div>
  )
}

function AnnouncementPage() {
  const [items,setItems]=useState<any[]>([])
  useEffect(()=>{ if(supabase) supabase.from('announcements').select('*').eq('published',true).order('created_at',{ascending:false}).then(({data})=>setItems(data||[])) },[])
  return <section className="panel"><div className="panel-head"><div><span className="overline">UPDATES</span><h2>Announcements</h2></div></div>{items.length ? <div className="announcement-list">{items.map(a=><article key={a.id}>{a.important&&<span className="important">IMPORTANT</span>}<h3>{a.title}</h3><p>{a.message}</p><small>{new Date(a.created_at).toLocaleDateString()}</small></article>)}</div>:<div className="empty-state"><Megaphone/><h3>No announcements yet</h3></div>}</section>
}

function HelpPage() {
  return <div className="panel"><div className="panel-head"><div><span className="overline">SUPPORT</span><h2>Help & Support</h2></div></div><p>For assistance with registration or applications, contact <a href="mailto:fossceprn@gmail.com">fossceprn@gmail.com</a>.</p></div>
}

function AdminDashboard() {
  const [stats,setStats]=useState({students:0,submissions:0,underReview:0,revision:0,shortlisted:0,notSelected:0,pending:0})
  const [recent,setRecent]=useState<RecentApplication[]>([])
  useEffect(()=>{
    if(!supabase)return
    Promise.all([
      supabase.from('profiles').select('id',{count:'exact',head:true}).eq('role','student'),
      supabase.from('idea_submissions').select('id,status'),
      supabase.from('idea_submissions').select('id,application_id,project_title,status,submitted_at,updated_at,profiles(full_name)').order('updated_at',{ascending:false}).limit(5)
    ]).then(([students,submissions,latest])=>{
      const rows=submissions.data||[]
      setRecent((latest.data||[]).map(item=>({
        id:item.id,
        application_id:item.application_id,
        project_title:item.project_title,
        status:item.status,
        profiles:Array.isArray(item.profiles)?item.profiles[0]:item.profiles
      })))
      setStats({
        students:students.count||0,submissions:rows.length,pending:rows.filter(r=>r.status==='Submitted'||r.status==='Submission Pending').length,
        underReview:rows.filter(r=>r.status==='Under Review').length,revision:rows.filter(r=>r.status==='Revision Requested').length,
        shortlisted:rows.filter(r=>r.status==='Shortlisted').length,notSelected:rows.filter(r=>r.status==='Not Selected').length
      })
    })
  },[])
  return <div className="admin-dashboard"><div className="welcome-row"><div><span className="overline">ADMINISTRATION</span><h1>Event overview</h1><p>Live application statistics</p></div><div className="dashboard-actions"><Link className="button outline" to="/admin/settings"><Settings size={16}/>Event settings</Link><Link className="button primary" to="/admin/submissions">Review applications<ArrowRight size={16}/></Link></div></div><div className="admin-stat-grid">
    {[
      {label:'Total Registered Students',value:stats.students,Icon:Users,href:'/admin/students'},{label:'Total Idea Submissions',value:stats.submissions,Icon:Send,href:'/admin/submissions'},
      {label:'Pending Reviews',value:stats.pending,Icon:ClipboardCheck,href:'/admin/submissions'},{label:'Under Review',value:stats.underReview,Icon:Eye,href:'/admin/submissions'},
      {label:'Shortlisted',value:stats.shortlisted,Icon:Trophy,href:'/admin/shortlisted'},{label:'Revision Requested',value:stats.revision,Icon:MessageSquare,href:'/admin/submissions'},
      {label:'Not Selected',value:stats.notSelected,Icon:X,href:'/admin/submissions'}
    ].map(({label,value,Icon,href})=><Link className="admin-stat" to={href} key={label}><Icon/><span>{label}</span><strong>{value}</strong><ArrowUpRight className="stat-link-icon" size={16}/></Link>)}
  </div><section className="panel recent-applications"><div className="panel-head"><div><span className="overline">LATEST ACTIVITY</span><h2>Recent applications</h2></div><Link className="table-action" to="/admin/submissions">View all <ArrowRight size={15}/></Link></div>{recent.length?<div className="recent-list">{recent.map(item=><Link className="recent-row" to="/admin/submissions" key={item.id}><span className="recent-avatar">{item.profiles?.full_name?.[0]?.toUpperCase()||'M'}</span><span className="recent-copy"><strong>{item.project_title||'Untitled idea'}</strong><small>{item.profiles?.full_name||'Participant'} · {item.application_id||'Draft'}</small></span><StatusBadge status={item.status}/><ArrowUpRight className="recent-arrow" size={16}/></Link>)}</div>:<div className="empty-state"><ClipboardCheck/><h3>No applications yet</h3><p>New participant submissions will appear here.</p></div>}</section></div>
}

function PublicNav({ session, profile }: { session: any; profile: Profile | null }) {
  const [open, setOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const portalPath = profile?.role === 'admin' ? '/admin' : '/dashboard'
  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 24)
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])
  return (
    <header className={`nav nav-editorial ${scrolled ? 'is-scrolled' : ''}`}>
      <div className="nav-inner">
        <Logo />
        <nav className="nav-links editorial-nav">
          <a href="#about">About</a>
          <a href="#experience">Experience</a>
          <a href="#timeline">Timeline</a>
          <a href="#faq">FAQ</a>
          {session
            ? <Link className="button primary nav-register" to={portalPath}>Your portal <ArrowUpRight size={15} /></Link>
            : <><Link className="button ghost" to="/login">Login</Link><Link className="button primary nav-register" to="/register">Register Now <ArrowUpRight size={15} /></Link></>}
        </nav>
        <button className="icon-button mobile-menu" onClick={() => setOpen(!open)} aria-label={open ? 'Close navigation' : 'Open navigation'} aria-expanded={open}>
          {open ? <X /> : <Menu />}
        </button>
      </div>
      <AnimatePresence>
        {open && <motion.nav className="mobile-nav-panel" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: .2 }}>
          <a href="#about" onClick={() => setOpen(false)}>About <ArrowUpRight size={15} /></a>
          <a href="#experience" onClick={() => setOpen(false)}>Experience <ArrowUpRight size={15} /></a>
          <a href="#timeline" onClick={() => setOpen(false)}>Timeline <ArrowUpRight size={15} /></a>
          <a href="#faq" onClick={() => setOpen(false)}>FAQ <ArrowUpRight size={15} /></a>
          {session
            ? <Link className="button primary" to={portalPath} onClick={() => setOpen(false)}>Your portal <ArrowUpRight size={15} /></Link>
            : <><Link to="/login" onClick={() => setOpen(false)}>Login <ArrowUpRight size={15} /></Link><Link className="button primary" to="/register" onClick={() => setOpen(false)}>Register Now <ArrowUpRight size={15} /></Link></>}
        </motion.nav>}
      </AnimatePresence>
    </header>
  )
}

function NightSky() {
  const layers = [
    { name: 'far', count: 44, offset: 13 },
    { name: 'mid', count: 58, offset: 37 },
    { name: 'near', count: 34, offset: 71 }
  ]
  return (
    <div className="night-sky" aria-hidden="true">
      <div className="space-veil" />
      <div className="galaxy galaxy-one" />
      <div className="galaxy galaxy-two" />
      <div className="sky-nebula sky-nebula-one" />
      <div className="sky-nebula sky-nebula-two" />
      {layers.map(({ name, count, offset }) => (
        <div className={`star-depth star-depth-${name}`} key={name}>
          <div className="star-field">
            {Array.from({ length: count }, (_, index) => (
              <i
                key={index}
                className={`sky-star ${index % 13 === 0 ? 'sky-star-bright' : ''}`}
                style={{
                  left: `${(index * 37 + offset) % 100}%`,
                  top: `${(index * 61 + offset * 3) % 100}%`,
                  animationDelay: `-${((index * 17) % 90) / 10}s`
                }}
              />
            ))}
          </div>
        </div>
      ))}
      <svg className="constellation" viewBox="0 0 360 180">
        <path d="M25 126 86 83 145 108 211 40 270 72 332 23" />
        <g><circle cx="25" cy="126" r="2" /><circle cx="86" cy="83" r="2.5" /><circle cx="145" cy="108" r="2" /><circle cx="211" cy="40" r="3" /><circle cx="270" cy="72" r="2" /><circle cx="332" cy="23" r="2.5" /></g>
      </svg>
      <svg className="space-orbit" viewBox="0 0 1200 700">
        <ellipse cx="600" cy="350" rx="520" ry="180" />
        <ellipse cx="600" cy="350" rx="410" ry="270" />
      </svg>
      <span className="space-planet space-planet-one"><i /></span>
      <span className="space-planet space-planet-two"><i /></span>
      <span className="space-planet space-planet-three"><i /></span>
      <span className="space-particle space-particle-one" />
      <span className="space-particle space-particle-two" />
      {Array.from({ length: 7 }, (_, index) => (
        <span
          key={index}
          className="space-particle space-particle-fg"
          style={{ left: `${(index * 13 + 9) % 90}%`, top: `${(index * 17 + 12) % 84}%` }}
        />
      ))}
      <svg className="journey-circuit" viewBox="0 0 1200 280" aria-hidden="true">
        <path d="M20 70 H240 L310 130 H560 L630 70 H980 L1040 130 H1180" />
        <path d="M80 200 H360 L430 150 H700 L770 210 H1120" />
        <path d="M310 130 V210 H520" />
      </svg>
      <div className="shooting-star" />
    </div>
  )
}

function HeroAtmosphere() {
  return (
    <div className="hero-atmosphere" aria-hidden="true">
      <div className="sky-cloud sky-cloud-back" />
      <div className="sky-cloud sky-cloud-front" />
      <div className="sky-horizon" />
    </div>
  )
}

function MoonEmergence() {
  return (
    <div className="moon-emergence-title" aria-hidden="true">
      <strong>MAKER&apos;S</strong>
      <strong>NIGHT</strong>
    </div>
  )
}

function MoonVisual() {
  return (
    <div className="moon-scene" data-cursor="VIEW" role="img" aria-label="A luminous moon above a layer of drifting clouds">
      <div className="moon-orbit moon-orbit-wide"><i /></div>
      <div className="moon-orbit moon-orbit-inner"><i /></div>
      <div className="moon-aura">
        <div className="moon-ray moon-ray-one" />
        <div className="moon-ray moon-ray-two" />
      </div>
      <div className="moon-cloud moon-cloud-back" />
      <div className="moon-cloud moon-cloud-front" />
      <span className="moon-satellite"><i /></span>
    </div>
  )
}

function CustomCursor() {
  const cursorRef = useRef<HTMLSpanElement>(null)
  const trailRef = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (window.matchMedia('(pointer: coarse)').matches || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const cursor = cursorRef.current
    const trail = trailRef.current
    const page = cursor?.closest<HTMLElement>('.makers-site')
    if (!cursor || !trail || !page) return
    document.body.classList.add('has-custom-cursor')
    let frame = 0
    let currentX = -40
    let currentY = -40
    let trailX = -40
    let trailY = -40
    let targetX = -40
    let targetY = -40
    let lastX = -40
    let lastY = -40
    const move = (event: PointerEvent) => {
      targetX = event.clientX
      targetY = event.clientY
      page.style.setProperty('--pointer-x', `${event.clientX}px`)
      page.style.setProperty('--pointer-y', `${event.clientY}px`)
      const x = event.clientX / window.innerWidth - .5
      const y = event.clientY / window.innerHeight - .5
      page.style.setProperty('--pointer-nx', x.toFixed(4))
      page.style.setProperty('--pointer-ny', y.toFixed(4))
      page.style.setProperty('--moon-shift-x', `${x * 16}px`)
      page.style.setProperty('--moon-shift-y', `${y * 12}px`)
      page.style.setProperty('--stars-shift-x', `${x * -22}px`)
      page.style.setProperty('--stars-shift-y', `${y * -14}px`)
      page.style.setProperty('--dust-shift-x', `${x * 34}px`)
      page.style.setProperty('--dust-shift-y', `${y * 26}px`)
      page.style.setProperty('--cloud-shift-x', `${x * 12}px`)
      page.style.setProperty('--cloud-shift-x-reverse', `${x * -12}px`)
      page.style.setProperty('--particle-shift-x', `${x * 26}px`)
      page.style.setProperty('--particle-shift-y', `${y * 22}px`)
      const speed = Math.min(1, Math.hypot(event.clientX - lastX, event.clientY - lastY) / 90)
      cursor.style.setProperty('--cursor-rotation', `${speed * 22}deg`)
      lastX = event.clientX
      lastY = event.clientY
      if (!frame) frame = requestAnimationFrame(animate)
    }
    const animate = () => {
      currentX += (targetX - currentX) * .34
      currentY += (targetY - currentY) * .34
      trailX += (targetX - trailX) * .12
      trailY += (targetY - trailY) * .12
      cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0)`
      trail.style.transform = `translate3d(${trailX}px, ${trailY}px, 0)`
      if (Math.abs(targetX - currentX) + Math.abs(targetY - currentY) + Math.abs(targetX - trailX) + Math.abs(targetY - trailY) > .5) {
        frame = requestAnimationFrame(animate)
      } else {
        frame = 0
      }
    }
    const setCursorLabel = (event: PointerEvent) => {
      const currentTarget = event.type === 'pointerout' ? event.relatedTarget : event.target
      if (!(currentTarget instanceof Element)) {
        cursor.dataset.label = ''
        cursor.classList.remove('is-active')
        return
      }
      const target = currentTarget.closest<HTMLElement>('[data-cursor], a, button')
      const mode = target?.dataset.cursor ? 'view' : target?.matches('button, .button') ? 'button' : target ? 'link' : ''
      cursor.dataset.label = target?.dataset.cursor || (mode === 'button' ? 'ENTER' : '')
      cursor.dataset.mode = mode
      cursor.classList.toggle('is-button', mode === 'button')
      cursor.classList.toggle('is-view', mode === 'view')
      cursor.classList.toggle('is-link', mode === 'link')
      cursor.classList.toggle('is-active', Boolean(target))
    }
    window.addEventListener('pointermove', move, { passive: true })
    window.addEventListener('pointerover', setCursorLabel, { passive: true })
    window.addEventListener('pointerout', setCursorLabel, { passive: true })
    return () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerover', setCursorLabel)
      window.removeEventListener('pointerout', setCursorLabel)
      cancelAnimationFrame(frame)
      document.body.classList.remove('has-custom-cursor')
    }
  }, [])
  return (
    <>
      <span ref={trailRef} className="cursor-trail" aria-hidden="true" />
      <span ref={cursorRef} className="custom-cursor" aria-hidden="true" data-label="">
        <span className="cursor-crescent" />
        <span className="cursor-stars"><i /><i /></span>
      </span>
    </>
  )
}

function MotionFaqItem({ question, answer }: { question: string; answer: string }) {
  const [open, setOpen] = useState(false)
  return (
    <div className={`faq-item ${open ? 'open' : ''}`}>
      <button onClick={() => setOpen(!open)} aria-expanded={open}>
        <span>{question}</span><motion.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: .2 }}><ArrowUpRight size={19} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {open && <motion.div className="faq-answer" initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: .25 }}>
          <p>{answer}</p>
        </motion.div>}
      </AnimatePresence>
    </div>
  )
}

function MagneticLink({ to, children }: { to: string; children: ReactNode }) {
  const ref = useRef<HTMLAnchorElement>(null)
  function move(event: ReactPointerEvent<HTMLAnchorElement>) {
    if (window.matchMedia('(pointer: coarse), (prefers-reduced-motion: reduce)').matches) return
    const rect = event.currentTarget.getBoundingClientRect()
    const dx = event.clientX - rect.left - rect.width / 2
    const dy = event.clientY - rect.top - rect.height / 2
    gsap.to(event.currentTarget, { x: dx * .12, y: dy * .16, duration: .28, ease: 'power2.out' })
  }
  function reset() { if (ref.current) gsap.to(ref.current, { x: 0, y: 0, duration: .45, ease: 'elastic.out(1, .45)' }) }
  return <Link ref={ref} to={to} className="button primary hero-register magnetic-link" onPointerMove={move} onPointerLeave={reset}>{children}</Link>
}

function HowItWorks() {
  const steps = [
    ['01','REGISTER','Bring your curiosity. Sign up to start your Maker’sNight journey.'],
    ['02','SUBMIT YOUR IDEA','Tell us about a problem worth solving and the innovation you imagine.'],
    ['03','BUILD TOGETHER','Shape ideas into prototypes with a community of makers.'],
    ['04','SHOWCASE YOUR INNOVATION','Present what you built and the impact it can make.']
  ]
  return (
    <section className="section process-section journey-scene">
      <svg className="circuit-field" viewBox="0 0 1200 420" preserveAspectRatio="none" aria-hidden="true">
        <path d="M30 90 H260 L330 150 H610 L690 90 H1040" />
        <path d="M90 300 H390 L470 220 H760 L840 300 H1160" />
        <path d="M330 150 V250 H560 V340" />
        <path d="M690 90 V190 H900 V280" />
      </svg>
      <div className="scene-drift">
      <div className="section-label reveal-up">03 / THE PROCESS</div>
      <div className="process-heading reveal-up"><h2>One idea.<br /><span>Four moves.</span></h2><p>A clear path from first thought to something you can hold, test and share.</p></div>
      <div className="process-rail">
        {steps.map(([number,title,description]) => <article className="process-step reveal-up" key={number}>
          <span className="process-number">{number}</span><div className="process-node"><i /></div>
          <h3>{title}</h3><p>{description}</p>
        </article>)}
      </div>
      </div>
    </section>
  )
}

function EventTimeline() {
  const milestones = [
    ['01','WEBSITE LAUNCH','To Be Announced'],
    ['02','REGISTRATIONS OPEN','To Be Announced'],
    ['03','IDEA SUBMISSION','To Be Announced'],
    ['04','APPLICATION REVIEW','To Be Announced'],
    ['05','SHORTLISTING','To Be Announced'],
    ['06','MAKER’S NIGHT 2026','To Be Announced']
  ]
  return (
    <section className="section timeline-section journey-scene" id="timeline">
      <div className="scene-drift">
      <div className="timeline-intro reveal-up"><div><div className="section-label">05 / THE ROAD AHEAD</div><h2>The road to<br /><span>Maker&apos;sNight.</span></h2></div><p>Every milestone moves an idea closer to the real world.<br />Dates will be announced by the organizing team.</p></div>
      <div className="timeline-track">
        <div className="timeline-rule" />
        {milestones.map(([number,title,date]) => <article className="timeline-milestone reveal-up" key={number}>
          <span className="timeline-number">{number}</span><span className="timeline-point"><i /></span>
          <h3>{title}</h3><p>{date}</p>
        </article>)}
      </div>
      <div className="timeline-foot"><span>MAKER&apos;SNIGHT 2026</span><span>COLLEGE OF ENGINEERING PERUMON · KERALA</span></div>
      </div>
    </section>
  )
}

function Home({ session, profile }: { session: any; profile: Profile | null }) {
  const pageRef = useRef<HTMLDivElement>(null)
  const moonRef = useRef<MoonSceneHandle>(null)
  const prefersReducedMotion = useReducedMotion()
  const [settings, setSettings] = useState<any>(null)
  const portalPath = profile?.role === 'admin' ? '/admin' : '/dashboard'
  useEffect(() => {
    if (supabase) supabase.from('event_settings').select('*').limit(1).single().then(({ data }) => setSettings(data))
  }, [])
  useEffect(() => {
    const page = pageRef.current
    if (!page) return
    return mountSpaceJourney(page, {
      onProgress: progress => moonRef.current?.setJourneyProgress(progress)
    })
  }, [prefersReducedMotion])
  const faqs = [
    ['Who can participate?', 'Eligibility details will be announced by the organizing team.'],
    ['Can students from different departments participate?', 'Maker’sNight brings together students across hardware, software and engineering. Team composition details are to be announced.'],
    ['Can I submit a hardware-based idea?', 'Yes. Hardware, electronics and embedded-system ideas are welcome.'],
    ['Can I submit a software-based idea?', 'Yes. Software applications and open-source projects are welcome.'],
    ['Is PPT submission mandatory?', 'No. The project presentation link is optional.'],
    ['Is a video mandatory?', 'No. The demonstration video link is optional.'],
    ['When will the event happen?', 'The event date is To Be Announced.'],
    ['How will ideas be evaluated?', 'Evaluation criteria will be announced by the organizing team.']
  ]
  const experiences = [
    { number: '01', title: 'Hardware innovation', note: 'SENSE · CONNECT · BUILD', icon: Cpu, text: 'Electronics and embedded systems that make ideas tangible.' },
    { number: '02', title: 'Software development', note: 'DESIGN · CODE · SHIP', icon: Layers3, text: 'Useful digital tools shaped around real needs.' },
    { number: '03', title: 'Open-source collaboration', note: 'SHARE · LEARN · CONTRIBUTE', icon: Radio, text: 'Build in the open and grow stronger through community.' },
    { number: '04', title: 'Real-world problem solving', note: 'OBSERVE · QUESTION · SOLVE', icon: Lightbulb, text: 'Start with people, then engineer a thoughtful response.' },
    { number: '05', title: 'Prototype development', note: 'TEST · ITERATE · REFINE', icon: Wrench, text: 'Move from first sketch to a working proof of concept.' },
    { number: '06', title: 'Innovation & entrepreneurship', note: 'IMAGINE · VALIDATE · GROW', icon: ArrowUpRight, text: 'Explore how technical possibility can become lasting impact.' }
  ]
  return (
    <div className="makers-site" ref={pageRef}>
      <div className="scroll-progress" aria-hidden="true"><span className="scroll-progress-fill" /></div>
      <NightSky />
      <div className="moon-journey" aria-hidden="true">
        <div className="moon-pointer">
          <div className="moon-drift">
            <div className="moon-glow" />
            <Suspense fallback={<div className="moon-3d-stage"><img className="moon-fallback" src="/moon.svg" alt="" /></div>}>
              <MoonSphere ref={moonRef} reducedMotion={Boolean(prefersReducedMotion)} />
            </Suspense>
          </div>
        </div>
      </div>
      <MoonEmergence />
      <CustomCursor />
      <PublicNav session={session} profile={profile} />
      <main>
        <section className="hero-section hero-editorial" id="home">
          <HeroAtmosphere />
          <div className="hero-topline"><span className="hero-overline">FOSS CLUB CEPERUMON PRESENTS</span><span>HARDWARE × SOFTWARE · KERALA, INDIA</span></div>
          <div className="hero-layout">
            <div className="hero-copy">
              <p className="hero-motto">THINK BEYOND.<br />BUILD TOGETHER.<br /><span>MAKE IT REAL.</span></p>
              <p className="hero-intro">A Hardware × Software Innovation Hackathon.<br />A meeting point for curious minds, thoughtful engineering and ideas ready to become real.</p>
              <div className="hero-actions">
                <MagneticLink to={session ? portalPath : '/register'}>{session ? 'Open your portal' : 'Register Now'} <ArrowUpRight size={17} /></MagneticLink>
                <a className="hero-scroll-link" href="#about"><span>SCROLL TO EXPLORE</span><ArrowDown size={16} /></a>
              </div>
              <div className="event-meta">
                <div><small>DATE</small><strong>{settings?.event_date || 'To Be Announced'}</strong></div>
                <div><small>VENUE</small><strong>{settings?.event_venue || 'College of Engineering Perumon'}</strong></div>
              </div>
            </div>
            <div className="hero-visual"><MoonVisual /></div>
          </div>
          <div className="hero-bottomline"><span>OPEN BY DESIGN</span><span>01 — 06 / THE MAKER MINDSET</span><span>SCROLL TO DISCOVER ↓</span></div>
        </section>
        <section className="section about about-editorial journey-scene" id="about">
          <div className="scene-drift">
          <div className="section-label reveal-up">01 / A DIFFERENT KIND OF NIGHT</div>
          <div className="about-grid">
            <h2 className="reveal-up">MORE THAN<br />JUST A<br /><span>HACKATHON.</span></h2>
            <div className="about-copy reveal-up">
              <p className="about-lead">A problem noticed.<br />A question asked.<br /><strong>A prototype that changes what comes next.</strong></p>
              <p>Maker&apos;sNight is an interdisciplinary innovation hackathon where students turn real-world problems into functional solutions. Hardware meets software; experimentation meets open-source culture.</p>
              <div className="about-stamp"><span>MAKER&apos;SNIGHT</span><strong>THINK<br />IN PUBLIC.</strong><small>CEP · 2026</small></div>
            </div>
          </div>
          </div>
        </section>
        <section className="section experience experience-editorial journey-scene" id="experience">
          <div className="scene-drift">
          <div className="section-label reveal-up">02 / THE MAKER MINDSET</div>
          <div className="experience-heading reveal-up"><h2>IDEAS ARE JUST<br /><span>THE BEGINNING.</span></h2><p>From a first sketch to the first spark of a working prototype — there is more than one way to make an impact.</p></div>
          <div className="experience-layout">
            <div className="experience-list">
              {experiences.map(({number,title,note,icon:Icon,text}) => <article className="experience-row reveal-up" data-cursor="EXPLORE" key={number}>
                <span className="experience-number">{number}</span><div className="experience-symbol"><Icon size={20} /></div>
                <div className="experience-row-copy"><small>{note}</small><h3>{title}</h3><p>{text}</p></div><ArrowUpRight className="experience-arrow" size={18} />
              </article>)}
            </div>
            <div className="experience-object reveal-up" aria-hidden="true">
              <div className="object-grid" /><div className="object-ring ring-one" /><div className="object-ring ring-two" />
              <div className="object-core"><CircuitBoard size={54} strokeWidth={1} /><span>IDEA<br />→ IMPACT</span></div>
              <div className="object-label label-top">HARDWARE / SOFTWARE</div><div className="object-label label-bottom">BUILD WHAT MATTERS</div>
              <span className="object-node node-1" /><span className="object-node node-2" /><span className="object-node node-3" />
            </div>
          </div>
          </div>
        </section>
        <HowItWorks />
        <section className="section organizers-section journey-scene">
          <div className="scene-drift">
          <div className="section-label reveal-up">04 / THE PEOPLE BEHIND IT</div>
          <div className="organizers-heading reveal-up"><h2>Built by a community<br /><span>that believes in building.</span></h2><p>Maker&apos;sNight is organized by FOSS Club CEPerumon, in collaboration with the campus innovation ecosystem.</p></div>
          <div className="organizer-lockup reveal-up">
            <div className="organizer-primary"><div className="organizer-mark"><CircuitBoard size={25} /></div><div><small>ORGANIZED BY</small><h3>FOSS Club <span>CEPerumon</span></h3></div></div>
            <div className="organizer-collabs"><small>IN COLLABORATION WITH</small><div><span className="partner-mark">IIC</span><strong>IIC CEP</strong><i>×</i><span className="partner-mark">ED</span><strong>ED CEP</strong></div></div>
          </div>
          </div>
        </section>
        <EventTimeline />
        <section className="section faq faq-editorial journey-scene" id="faq">
          <div className="scene-drift">
          <div className="faq-heading reveal-up"><div><div className="section-label">06 / GOOD TO KNOW</div><h2>Questions,<br /><span>answered.</span></h2></div><p>Still curious? We&apos;re happy to help.<br /><a href="mailto:fossceprn@gmail.com">Contact the organizing team <ArrowUpRight size={15} /></a></p></div>
          <div className="faq-list">{faqs.map(([q,a]) => <MotionFaqItem key={q} question={q} answer={a} />)}</div>
          </div>
        </section>
        <section className="final-cta journey-scene">
          <div className="destination-aura" aria-hidden="true" />
          <div className="scene-drift">
          <div className="cta-topline"><span>YOUR NEXT BIG THING STARTS HERE</span><span>MAKER&apos;SNIGHT / 2026</span></div>
          <h2 className="reveal-up">YOUR IDEA.<br />YOUR TEAM.<br /><span>YOUR NIGHT.</span></h2>
          <div className="cta-bottom reveal-up"><p>Think Beyond. Build Together. Make It Real.</p><MagneticLink to={session ? portalPath : '/register'}>{session ? 'Open your portal' : 'Register Now'} <ArrowUpRight size={17} /></MagneticLink></div>
          </div>
        </section>
      </main>
      <footer className="site-footer" id="contact">
        <div className="footer-main"><Logo /><p>Think Beyond. Build Together. Make It Real.</p></div>
        <div className="footer-grid">
          <div><small>ORGANIZED BY</small><p>FOSS Club CEPerumon</p></div>
          <div><small>INSTITUTION</small><p>College of Engineering Perumon, Kerala</p></div>
          <div><small>IN COLLABORATION WITH</small><p>IIC CEP · ED CEP</p></div>
          <div><small>CONNECT</small><p><a href="#">Instagram</a><br /><a href="#">LinkedIn</a><br /><a href="mailto:fossceprn@gmail.com">Contact email</a></p></div>
        </div>
        <div className="footer-bottom"><span>© 2026 Maker&apos;sNight · FOSS CEPrn</span><span><a href="#">Privacy Policy</a><a href="#">Terms and Conditions</a></span></div>
      </footer>
    </div>
  )
}

function AuthPage({ mode }: { mode: 'login' | 'register' }) {
  const navigate = useNavigate()
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError(''); setMessage(''); setLoading(true)
    const data = new FormData(event.currentTarget)
    const email = String(data.get('email')).trim()
    const password = String(data.get('password') || '')
    if (!supabase) {
      if (mode === 'register') {
        const fullName = String(data.get('name'))
        if (password.length < 8) { setError('Password must be at least 8 characters.'); setLoading(false); return }
        if (password !== String(data.get('confirm'))) { setError('Passwords do not match.'); setLoading(false); return }
        const demo = { id: crypto.randomUUID(), full_name: fullName, email, created_at: new Date().toISOString() }
        localStorage.setItem('makersnight-demo-session', JSON.stringify(demo))
        window.dispatchEvent(new Event('makersnight-demo-change'))
        setMessage('Demo account created. Redirecting to your dashboard…')
        setTimeout(() => navigate('/dashboard'), 500)
        setLoading(false)
        return
      }
      if (password.length < 8) { setError('Password must be at least 8 characters.'); setLoading(false); return }
      const isAdmin = email.toLowerCase() === 'fossceprn@gmail.com'
      const demo = isAdmin
        ? {
            id: 'makersnight-demo-admin',
            full_name: 'FOSS Club Administrator',
            email,
            role: 'admin',
            created_at: new Date().toISOString()
          }
        : {
            id: 'makersnight-demo-student',
            full_name: email === 'student@example.com'
              ? 'Adil Hassan'
              : email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()),
            email,
            role: 'student',
            created_at: new Date().toISOString()
          }
      localStorage.setItem('makersnight-demo-session', JSON.stringify(demo))
      window.dispatchEvent(new Event('makersnight-demo-change'))
      navigate(isAdmin ? '/admin' : '/dashboard')
      setLoading(false)
      return
    }
    try {
      if (mode === 'register') {
        const fullName = String(data.get('name'))
        if (password.length < 8) throw new Error('Password must be at least 8 characters.')
        if (password !== String(data.get('confirm'))) throw new Error('Passwords do not match.')
        const { data: signUpData, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: fullName } }
        })
        if (error) throw error
        if (signUpData.session) {
          navigate('/dashboard')
        } else {
          setMessage('Account created, but email confirmation is enabled in Supabase. Turn off Confirm email in Authentication settings to allow immediate sign-in.')
        }
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password })
        if (error) throw error
        const { data: { user } } = await supabase.auth.getUser()
        const { data: profile } = await supabase.from('profiles').select('role').eq('id', user!.id).single()
        navigate(profile?.role === 'admin' ? '/admin' : '/dashboard')
      }
    } catch (err: any) {
      const errorMessage = String(err.message || '')
      setError(
        errorMessage.toLowerCase().includes('email rate limit')
          ? 'Supabase is still attempting to send signup confirmation emails. Turn off Confirm email in Supabase Authentication settings, then wait for the current email limit to reset before retrying.'
          : errorMessage || 'Something went wrong.'
      )
    }
    setLoading(false)
  }

  const titles = { login: ['Welcome back', 'Sign in to your application portal'], register: ['Create your account', 'Start your Maker’sNight journey'] }
  function fillDemo(email: string, password: string) {
    const form = document.querySelector<HTMLFormElement>('.auth-card')
    if (!form) return
    const emailInput = form.elements.namedItem('email') as HTMLInputElement
    const passwordInput = form.elements.namedItem('password') as HTMLInputElement
    emailInput.value = email
    passwordInput.value = password
  }
  return (
    <div className="auth-page auth-split">
      <aside className="auth-showcase">
        <div className="auth-showcase-brand"><Logo /></div>
        <div className="auth-showcase-copy"><span>MAKER&apos;SNIGHT 2026 · PERUMON, KERALA</span><h2>Good ideas<br />don&apos;t stay<br /><em>on paper.</em></h2><p>Hardware × Software<br />Innovation Hackathon</p></div>
        <div className="auth-showcase-object"><img src="/moon.svg" alt="" /><span>BUILD<br />WHAT<br />MATTERS</span><i /></div>
        <div className="auth-showcase-bottom"><span>THINK BEYOND.</span><span>BUILD TOGETHER.</span><span>MAKE IT REAL.</span></div>
      </aside>
      <div className="auth-form-side">
        <div className="auth-mobile-brand"><Logo /></div>
      <form className="auth-card" onSubmit={submit}>
        <div className="auth-heading"><div className="eyebrow">MAKER’S NIGHT 2026</div><h1>{titles[mode][0]}</h1><p>{titles[mode][1]}</p></div>
        {mode === 'login' && !isSupabaseConfigured && (
          <div className="demo-credentials">
            <div>
              <strong>Demo mode only — real accounts cannot sign in</strong>
              <span>Student: student@example.com</span>
              <small>Password: MakersNight2026</small>
              <small>To enable real login, set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY in your hosting provider’s build environment, then redeploy.</small>
            </div>
            <button type="button" onClick={() => fillDemo('student@example.com', 'MakersNight2026')}>Use demo</button>
          </div>
        )}
        {mode === 'register' && <label>Full Name<input name="name" required placeholder="Your full name" /></label>}
        <label>Email Address<input name="email" type="email" required placeholder="you@example.com" /></label>
          <label>Password
            <div className="password-field"><input name="password" type={show ? 'text' : 'password'} required minLength={8} placeholder="At least 8 characters" /><button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility">{show ? <EyeOff /> : <Eye />}</button></div>
          </label>
        {mode === 'register' && (
          <label>Confirm Password
            <div className="password-field"><input name="confirm" type={show ? 'text' : 'password'} required placeholder="Re-enter password" /><button type="button" onClick={() => setShow(!show)} aria-label="Toggle password visibility">{show ? <EyeOff /> : <Eye />}</button></div>
          </label>
        )}
        {error && <div className="form-error">{error}</div>}
        {message && <div className="form-success">{message}</div>}
        <button className="button primary full" disabled={loading}><span className="auth-submit-label">{loading ? 'Please wait…' : mode === 'register' ? 'Create Account' : 'Login'}</span>{!loading && <ArrowRight size={17} />}</button>
        {mode === 'login' && <div className="auth-links"><Link to="/register">Create Account</Link></div>}
        {mode === 'register' && <div className="auth-links"><Link to="/login">Back to Login</Link></div>}
      </form>
      </div>
    </div>
  )
}

function PortalShell({ profile, title, children, admin = false }: {
  session?: any; profile: Profile | null; title: string; children: ReactNode; admin?: boolean
}) {
  const navigate = useNavigate()
  const [mobile, setMobile] = useState(false)
  async function logout() {
    if (supabase) await supabase.auth.signOut()
    else {
      localStorage.removeItem('makersnight-demo-session')
      window.dispatchEvent(new Event('makersnight-demo-change'))
    }
    navigate('/login')
  }
  const items = admin ? [
    {label:'Overview',href:'/admin',Icon:LayoutDashboard},{label:'Students',href:'/admin/students',Icon:Users},{label:'Idea Submissions',href:'/admin/submissions',Icon:ClipboardCheck},
    {label:'Shortlisted',href:'/admin/shortlisted',Icon:Trophy},{label:'Announcements',href:'/admin/announcements',Icon:Megaphone},
    {label:'Reports & Exports',href:'/admin/reports',Icon:Download},{label:'Event Settings',href:'/admin/settings',Icon:Settings},{label:'Admin Profile',href:'/admin/profile',Icon:UserRound}
  ] : [
    {label:'Overview',href:'/dashboard',Icon:LayoutDashboard},{label:'My Profile',href:'/dashboard/profile',Icon:UserRound},{label:'Submit Idea',href:'/dashboard/submit',Icon:Send},
    {label:'My Submission',href:'/dashboard/submission',Icon:ClipboardCheck},{label:'Announcements',href:'/dashboard/announcements',Icon:Megaphone},{label:'Help & Support',href:'/dashboard/help',Icon:MessageSquare}
  ]
  const homeItem = {label:'Event home',href:'/',Icon:HomeIcon}
  return (
    <div className="portal">
      <aside className={mobile ? 'sidebar open' : 'sidebar'}>
        <div className="sidebar-head"><Logo compact /><button onClick={() => setMobile(false)}><X /></button></div>
        <nav>{[homeItem,...items].map(({label,href,Icon}) => <NavLink key={href} to={href} end={href==='/'} onClick={() => setMobile(false)}><Icon size={18} /><span>{label}</span></NavLink>)}</nav>
        <button className="sidebar-logout" onClick={logout}><LogOut size={18} />Logout</button>
      </aside>
      <div className="portal-main">
        <header className="portal-header">
          <button className="icon-button" onClick={() => setMobile(true)} aria-label="Open menu"><Menu /></button>
          <h2>{title}</h2>
          <div className="portal-actions"><Link className="icon-button" aria-label="View announcements" title="View announcements" to={admin?'/admin/announcements':'/dashboard/announcements'}><Bell size={19} /></Link><div className="avatar"><span className="avatar-mark">{profile?.full_name?.[0]?.toUpperCase() || 'M'}</span><span>{profile?.full_name || 'Participant'}</span></div></div>
        </header>
        <main className="portal-content">{children}</main>
      </div>
    </div>
  )
}

function StatusBadge({ status }: { status: string }) {
  return <span className={`status-badge status-${status.toLowerCase().replaceAll(' ','-')}`}>{status}</span>
}

function StudentDashboard({ session, profile }: { session: any; profile: Profile | null }) {
  const [submission, setSubmission] = useState<Submission | null>(null)
  const [announcements, setAnnouncements] = useState<any[]>([])

  useEffect(() => {
    if (!supabase) {
      const demoSubmission = localStorage.getItem('makersnight-demo-submission')
      if (demoSubmission) setSubmission(JSON.parse(demoSubmission))
      return
    }
    if (!session?.user) return
    supabase.from('idea_submissions').select('*').eq('user_id', session.user.id).maybeSingle()
      .then(({ data }) => setSubmission(data))
    supabase.from('announcements').select('*').eq('published', true).order('created_at', { ascending: false })
      .then(({ data }) => setAnnouncements(data || []))
  }, [session])

  return (
    <div>
      <div className="welcome-row"><div><span className="overline">STUDENT PORTAL</span><h1>Welcome back, {profile?.full_name || 'Maker'}.</h1><p>Your journey at Maker&apos;sNight 2026 starts here.</p></div></div>
      <div className="stats-grid">
        <div className="metric"><span>Registration Status</span><strong><CheckCircle2 /> Registration Completed</strong></div>
        <div className="metric"><span>Idea Submission Status</span><StatusBadge status={submission?.status || 'Submission Pending'} /></div>
        <div className="metric"><span>Application ID</span><strong>{submission?.application_id || 'Not generated'}</strong></div>
        <div className="metric"><span>Last Updated</span><strong>{submission?.updated_at ? new Date(submission.updated_at).toLocaleDateString() : '—'}</strong></div>
      </div>
      <div className="progress-card">
        <div><span className="overline">APPLICATION PROGRESS</span><h2>{submission?.submitted_at ? 'Your idea has been submitted successfully.' : 'Your idea deserves to be built.'}</h2></div>
        <Link className="button primary" to={submission?.submitted_at ? '/dashboard/submission' : '/dashboard/submit'}>{submission?.submitted_at ? 'View My Submission' : 'Submit Your Idea'}<ArrowRight size={17} /></Link>
        <div className="progress-track"><i style={{ width: submission?.submitted_at ? '100%' : submission ? '60%' : '25%' }} /></div>
        <div className="progress-steps"><span className="done">Register</span><span className={submission ? 'done' : ''}>Draft</span><span className={submission?.submitted_at ? 'done' : ''}>Submit</span><span className={submission?.status && submission.status !== 'Submitted' ? 'done' : ''}>Review</span></div>
      </div>
      <div className="participant-shortcuts"><Link className="participant-shortcut" to="/dashboard/profile"><UserRound/><span><strong>Complete your profile</strong><small>Keep your participant details up to date</small></span><ArrowUpRight/></Link><Link className="participant-shortcut" to="/dashboard/help"><MessageSquare/><span><strong>Need a hand?</strong><small>Get help with your application</small></span><ArrowUpRight/></Link></div>
      <section className="panel">
        <div className="panel-head"><div><span className="overline">LATEST UPDATE</span><h2>Announcements</h2></div></div>
        {announcements.length ? <div className="announcement-list">{announcements.map(a => <article key={a.id}>{a.important && <span className="important">IMPORTANT</span>}<h3>{a.title}</h3><p>{a.message}</p><small>{new Date(a.created_at).toLocaleDateString()}</small></article>)}</div> : <div className="empty-state"><Megaphone /><h3>No announcements yet</h3><p>Published updates from the organizers will appear here.</p></div>}
      </section>
    </div>
  )
}

function ProfilePage({ session, profile }: { session: any; profile: Profile | null }) {
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setMessage('')
    if (!supabase) {
      const data = new FormData(event.currentTarget)
      const demo = localStorage.getItem('makersnight-demo-session')
      if (demo) {
        const parsed = JSON.parse(demo)
        const updated = {
          ...parsed,
          full_name: String(data.get('full_name')),
          college_name: String(data.get('college_name')),
          department: String(data.get('department')),
          semester: String(data.get('semester')),
          phone: String(data.get('phone'))
        }
        localStorage.setItem('makersnight-demo-session', JSON.stringify(updated))
        window.dispatchEvent(new Event('makersnight-demo-change'))
        setMessage('Profile updated successfully.')
      }
      setSaving(false)
      return
    }
    const data = new FormData(event.currentTarget)
    const { error } = await supabase.from('profiles').update({
      full_name: data.get('full_name'), college_name: data.get('college_name'),
      department: data.get('department'), semester: data.get('semester'), phone: data.get('phone'),
      updated_at: new Date().toISOString()
    }).eq('id', session.user.id)
    setMessage(error ? error.message : 'Profile updated successfully.')
    setSaving(false)
  }
  return (
    <form className="panel form-panel" onSubmit={save}>
      <div className="panel-head"><div><span className="overline">ACCOUNT</span><h2>My Profile</h2></div></div>
      <div className="form-grid">
        <label>Full Name<input name="full_name" defaultValue={profile?.full_name} required /></label>
        <label>Registered Email<input value={profile?.email || session?.user?.email || ''} disabled /></label>
        <label>College Name<input name="college_name" defaultValue={profile?.college_name || 'College of Engineering Perumon'} /></label>
        <label>Department<input name="department" defaultValue={profile?.department} placeholder="e.g. Computer Science" /></label>
        <label>Current Semester / Year<input name="semester" defaultValue={profile?.semester} placeholder="e.g. 5th Semester" /></label>
        <label>Contact Number<input name="phone" defaultValue={profile?.phone} placeholder="+91…" /></label>
      </div>
      {message && <div className="form-success">{message}</div>}
      <button className="button primary" disabled={saving}>{saving ? 'Saving…' : 'Save Profile'}</button>
    </form>
  )
}

const ideaQuestions = [
  ['project_title','What is the title of your proposed innovation?', 'Short text.', true],
  ['problem_description','What real-world problem are you trying to solve?', 'Describe the problem clearly and identify who experiences it.', true],
  ['problem_importance','Why is this problem important?', 'Explain the impact of the problem and why it needs a solution.', true],
  ['proposed_solution','Describe your proposed solution.', 'Explain how your idea works and what it aims to achieve.', true],
  ['innovation','What makes your idea innovative or different from existing solutions?', 'Describe what distinguishes your approach.', true],
  ['technologies','What technologies, tools or components do you plan to use?', 'Examples: Arduino, ESP32, Raspberry Pi, sensors, IoT, AI/ML, web technologies, mobile applications, embedded systems or open-source tools.', true],
  ['implementation_plan','How do you plan to implement your idea?', 'Describe major development stages and explain how hardware and software components will work together, if applicable.', true],
  ['expected_impact','What impact do you expect your innovation to create?', 'Explain expected benefits, feasibility and real-world applications.', true],
] as const

function SubmissionForm({ session, profile }: { session: any; profile: Profile | null }) {
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<any>({})
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  useEffect(() => {
    if (!supabase) {
      const demoSubmission = localStorage.getItem('makersnight-demo-submission')
      if (demoSubmission) setDraft(JSON.parse(demoSubmission))
      return
    }
    if (!session?.user) return
    supabase.from('idea_submissions').select('*').eq('user_id', session.user.id).maybeSingle()
      .then(({ data }) => { if (data) setDraft(data) })
  }, [session])

  async function save(finalSubmit = false) {
    setSaving(true); setMessage(''); setError('')
    try {
      if (finalSubmit) {
        const missing = ideaQuestions.find(([field]) => !String(draft[field] || '').trim())
        if (missing) throw new Error(`Please answer: ${missing[1]}`)
        const members = (draft.team_members || []) as TeamMember[]
        if (members.length > 3) throw new Error('A team can have at most 4 people, including you.')
        if (members.some(member => !member.full_name.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(member.email.trim()))) {
          throw new Error('Enter each team member’s name and a valid email address, or remove the empty member.')
        }
        for (const field of ['drive_link', 'github_link', 'ppt_link', 'video_link']) {
          const value = String(draft[field] || '').trim()
          if (value) {
            try { new URL(value) } catch { throw new Error('Project links must be valid URLs, including https://.') }
          }
        }
        if (!draft.declaration_accepted) throw new Error('Please accept the declaration before submitting.')
      }
      if (!supabase) {
        const next = {
          ...draft,
          team_members: draft.team_members || [],
          id: draft.id || crypto.randomUUID(),
          user_id: session.user.id,
          application_id: finalSubmit ? (draft.application_id || `MN26-${String(Date.now()).slice(-4).padStart(4,'0')}`) : draft.application_id,
          status: finalSubmit ? 'Submitted' : 'Submission Pending',
          submitted_at: finalSubmit ? new Date().toISOString() : draft.submitted_at,
          updated_at: new Date().toISOString(),
          declaration_accepted: !!draft.declaration_accepted
        }
        localStorage.setItem('makersnight-demo-submission', JSON.stringify(next))
        setDraft(next)
        setMessage(finalSubmit ? `Idea submitted successfully. Application ID: ${next.application_id}` : 'Draft saved successfully.')
        return
      }
      const payload = {
        id: draft.id,
        user_id: session.user.id,
        project_title: draft.project_title || null,
        problem_description: draft.problem_description || null,
        problem_importance: draft.problem_importance || null,
        proposed_solution: draft.proposed_solution || null,
        innovation: draft.innovation || null,
        technologies: draft.technologies || null,
        implementation_plan: draft.implementation_plan || null,
        expected_impact: draft.expected_impact || null,
        ppt_link: draft.ppt_link || null,
        video_link: draft.video_link || null,
        drive_link: draft.drive_link || null,
        github_link: draft.github_link || null,
        team_members: draft.team_members || [],
        declaration_accepted: !!draft.declaration_accepted,
        status: finalSubmit ? 'Submitted' : 'Submission Pending',
        submitted_at: finalSubmit ? new Date().toISOString() : draft.submitted_at,
        application_id: finalSubmit ? (draft.application_id || await getApplicationId()) : draft.application_id,
        updated_at: new Date().toISOString()
      }
      const { error: saveError } = await supabase.from('idea_submissions').upsert(payload, { onConflict: 'user_id' }).select().single()
      if (saveError) throw saveError
      setMessage(finalSubmit ? 'Idea submitted successfully.' : 'Draft saved successfully.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save your submission. Please try again.')
    } finally {
      setSaving(false)
    }
  }
  async function getApplicationId() {
    const { data, error: idError } = await supabase!.rpc('generate_application_id')
    if (idError) throw idError
    if (!data) throw new Error('Could not generate an application ID. Please try again.')
    return data
  }
  function update(field: string, value: any) { setDraft((old: any) => ({ ...old, [field]: value })) }
  function updateMember(index: number, field: keyof TeamMember, value: string) {
    const members = [...((draft.team_members || []) as TeamMember[])]
    members[index] = { ...members[index], [field]: value }
    update('team_members', members)
  }
  function addMember() {
    const members = (draft.team_members || []) as TeamMember[]
    if (members.length < 3) update('team_members', [...members, { full_name: '', email: '' }])
  }
  const steps = ['Student Information','Idea Information','Team & Project Links','Declaration','Review']
  return (
    <div className="submission-form">
      <div className="panel-head submission-head"><div><span className="overline">IDEA APPLICATION</span><h1>Submit your innovation</h1></div><button className="button outline" onClick={() => save(false)} disabled={saving}>Save Draft</button></div>
      <div className="stepper">{steps.map((name,i) => <button type="button" key={name} onClick={() => setStep(i)} className={i === step ? 'active' : i < step ? 'complete' : ''}><span>{i+1}</span><small>{name}</small></button>)}</div>
      <div className="panel form-panel">
        {step === 0 && <div className="form-grid">
          <label>Full Name<input value={draft.full_name || profile?.full_name || ''} onChange={e => update('full_name',e.target.value)} required /></label>
          <label>College Name<input value={draft.college_name || profile?.college_name || 'College of Engineering Perumon'} onChange={e => update('college_name',e.target.value)} required /></label>
          <label>Department<input value={draft.department || profile?.department || ''} onChange={e => update('department',e.target.value)} required /></label>
          <label>Current Semester / Year<input value={draft.semester || profile?.semester || ''} onChange={e => update('semester',e.target.value)} required /></label>
          <label>Contact Number<input value={draft.phone || profile?.phone || ''} onChange={e => update('phone',e.target.value)} required /></label>
          <label>Registered Email<input value={profile?.email || session?.user?.email || ''} disabled /></label>
        </div>}
        {step === 1 && <div className="questions">{ideaQuestions.map(([field,title,guidance]) => <label key={field}><span>{title}</span><small>{guidance}</small>{field === 'project_title' ? <input value={draft[field] || ''} onChange={e => update(field,e.target.value)} maxLength={120} required /> : <textarea value={draft[field] || ''} onChange={e => update(field,e.target.value)} maxLength={3000} required />}</label>)}</div>}
        {step === 2 && <div className="form-grid">
          <div className="full-span team-section">
            <div className="team-heading"><div><strong>Team members</strong><small>Add up to 3 teammates. You are counted as the first member (maximum team size: 4).</small></div><button type="button" className="button outline" onClick={addMember} disabled={(draft.team_members || []).length >= 3}><Plus size={16}/>Add member</button></div>
            {(draft.team_members || []).map((member: TeamMember, index: number) => <div className="team-member-row" key={index}><label>Member {index + 2} name<input value={member.full_name} onChange={e => updateMember(index, 'full_name', e.target.value)} placeholder="Full name" /></label><label>Email address<input type="email" value={member.email} onChange={e => updateMember(index, 'email', e.target.value)} placeholder="teammate@example.com" /></label><button type="button" className="icon-button remove-member" aria-label={`Remove member ${index + 2}`} onClick={() => update('team_members', (draft.team_members as TeamMember[]).filter((_: TeamMember, i: number) => i !== index))}><Trash2 size={17}/></button></div>)}
          </div>
          <label className="full-span">Project files / Google Drive link <small>Optional · Link to your project folder or files</small><input type="url" value={draft.drive_link || ''} onChange={e => update('drive_link',e.target.value)} placeholder="https://" /></label>
          <label>GitHub repository <small>Optional · Public repository or shared access</small><input type="url" value={draft.github_link || ''} onChange={e => update('github_link',e.target.value)} placeholder="https://github.com/…" /></label>
          <label>PPT Presentation Link <small>Optional · Google Drive, OneDrive or another accessible link</small><input type="url" value={draft.ppt_link || ''} onChange={e => update('ppt_link',e.target.value)} placeholder="https://" /></label>
          <label>Project Demonstration Video <small>Optional · YouTube or Google Drive link</small><input type="url" value={draft.video_link || ''} onChange={e => update('video_link',e.target.value)} placeholder="https://" /></label>
          <div className="full-span reminder">Please enable public or invited link access so the organizers can review your materials.</div>
        </div>}
        {step === 3 && <label className="declaration"><input type="checkbox" checked={!!draft.declaration_accepted} onChange={e => update('declaration_accepted',e.target.checked)} /><span>I confirm that the information provided is accurate and that this innovation idea is my original work or my team&apos;s original work. I agree to the event guidelines and understand that the organizers may contact me regarding this submission.</span></label>}
        {step === 4 && <div className="review-list">
          <h2>Review and submit</h2>
          {ideaQuestions.map(([field,title]) => <div key={field}><small>{title}</small><p>{draft[field] || 'Not provided'}</p></div>)}
          <div className="review-links"><p><strong>Project files:</strong> {draft.drive_link || 'Not provided'}</p><p><strong>GitHub:</strong> {draft.github_link || 'Not provided'}</p><p><strong>PPT:</strong> {draft.ppt_link || 'Not provided'}</p><p><strong>Video:</strong> {draft.video_link || 'Not provided'}</p><p><strong>Team:</strong> {draft.team_members?.length ? draft.team_members.map((member: TeamMember) => `${member.full_name || 'Name missing'} (${member.email || 'email missing'})`).join(', ') : 'Individual submission'}</p></div>
        </div>}
        {error && <div className="form-error" role="alert">{error}</div>}
        {message && <div className="form-success">{message}</div>}
        <div className="form-actions"><button type="button" className="button outline" disabled={step===0} onClick={() => setStep(step-1)}>Back</button>{step < 4 ? <button type="button" className="button primary" onClick={() => setStep(step+1)}>Continue<ArrowRight size={17}/></button> : <button type="button" className="button primary" disabled={!draft.declaration_accepted || saving} onClick={() => save(true)}>{saving?'Submitting…':'Final Submit'}</button>}</div>
      </div>
    </div>
  )
}

function AdminStudents() {
  const [students,setStudents]=useState<Profile[]>([])
  const [search,setSearch]=useState('')
  useEffect(()=>{ if(supabase) supabase.from('profiles').select('*').eq('role','student').order('created_at',{ascending:false}).then(({data})=>setStudents(data||[])) },[])
  const filtered=students.filter(s=>`${s.full_name} ${s.email} ${s.department||''}`.toLowerCase().includes(search.toLowerCase()))
  async function exportStudents(){
    const XLSX = await import('xlsx')
    const ws=XLSX.utils.json_to_sheet(filtered)
    const wb=XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb,ws,'Students')
    XLSX.writeFile(wb,'makersnight-registered-students.xlsx')
  }
  return <section className="panel"><div className="panel-head"><div><span className="overline">DIRECTORY</span><h2>Registered Students</h2></div><button className="button outline" onClick={exportStudents}><Download size={16}/>Export</button></div><div className="table-tools"><label><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, email or department"/></label></div><div className="table-wrap"><table><thead><tr><th>Student</th><th>Email</th><th>Department</th><th>Semester</th><th>Registered</th></tr></thead><tbody>{filtered.map(s=><tr key={s.id}><td><strong>{s.full_name||'—'}</strong></td><td>{s.email}</td><td>{s.department||'—'}</td><td>{s.semester||'—'}</td><td>{new Date(s.created_at as any).toLocaleDateString()}</td></tr>)}</tbody></table>{!filtered.length&&<div className="empty-state"><Users/><h3>No students found</h3></div>}</div></section>
}

function AdminSubmissions({ shortlisted=false }: { shortlisted?: boolean }) {
  const [rows,setRows]=useState<(Submission & {profiles?:Profile})[]>([])
  const [search,setSearch]=useState('')
  const [selected,setSelected]=useState<(Submission & {profiles?:Profile})|null>(null)
  const [feedback,setFeedback]=useState('')
  useEffect(()=>{ if(!supabase)return; let q=supabase.from('idea_submissions').select('*, profiles(full_name,email,department,phone,college_name)').order('submitted_at',{ascending:false}); if(shortlisted)q=q.eq('status','Shortlisted'); q.then(({data})=>setRows((data||[]) as any)) },[shortlisted])
  const filtered=rows.filter(r=>`${r.application_id||''} ${r.project_title||''} ${(r as any).profiles?.full_name||''}`.toLowerCase().includes(search.toLowerCase()))
  async function updateStatus(status:string){
    if(!selected||!supabase||!window.confirm(`Change application status to "${status}"?`))return
    const {error}=await supabase.from('idea_submissions').update({status,admin_feedback:feedback||null,updated_at:new Date().toISOString()}).eq('id',selected.id)
    if(!error){setSelected({...selected,status,admin_feedback:feedback});setRows(rows.map(r=>r.id===selected.id?{...r,status,admin_feedback:feedback}:r))}
  }
  async function reopen(){ if(!selected||!supabase||!window.confirm('Allow this student to reopen and edit the submission?'))return; await supabase.from('idea_submissions').update({status:'Revision Requested',updated_at:new Date().toISOString()}).eq('id',selected.id);setSelected({...selected,status:'Revision Requested'}) }
  return <>
    <section className="panel"><div className="panel-head"><div><span className="overline">APPLICATIONS</span><h2>{shortlisted?'Shortlisted Ideas':'Idea Submissions'}</h2></div></div><div className="table-tools"><label><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search application, title or student"/></label></div><div className="table-wrap"><table><thead><tr><th>Application</th><th>Student</th><th>Project</th><th>Department</th><th>Status</th><th>Action</th></tr></thead><tbody>{filtered.map(r=><tr key={r.id}><td><strong>{r.application_id||'Draft'}</strong></td><td>{(r as any).profiles?.full_name||'—'}<small>{(r as any).profiles?.email||''}</small></td><td>{r.project_title||'Untitled'}</td><td>{(r as any).profiles?.department||'—'}</td><td><StatusBadge status={r.status}/></td><td><button className="table-action" onClick={()=>{setSelected(r);setFeedback(r.admin_feedback||'')}}>Review</button></td></tr>)}</tbody></table>{!filtered.length&&<div className="empty-state"><ClipboardCheck/><h3>No applications found</h3></div>}</div></section>
    {selected&&<div className="modal-backdrop" onClick={()=>setSelected(null)}><aside className="review-modal" onClick={e=>e.stopPropagation()}><div className="modal-head"><div><span className="overline">APPLICATION REVIEW</span><h2>{selected.application_id}</h2></div><button className="icon-button" onClick={()=>setSelected(null)}><X/></button></div><div className="review-modal-content"><h3>{selected.project_title}</h3><StatusBadge status={selected.status}/>{ideaQuestions.map(([field,title])=><article key={field}><small>{title}</small><p>{(selected as any)[field]||'Not provided'}</p></article>)}<div className="material-view"><p>Project files: {selected.drive_link?<a href={selected.drive_link} target="_blank" rel="noreferrer">Open Drive folder <ExternalLink size={14}/></a>:'Not provided'}</p><p>GitHub: {selected.github_link?<a href={selected.github_link} target="_blank" rel="noreferrer">Open repository <ExternalLink size={14}/></a>:'Not provided'}</p><p>PPT: {selected.ppt_link?<a href={selected.ppt_link} target="_blank" rel="noreferrer">Open <ExternalLink size={14}/></a>:'Not provided'}</p><p>Video: {selected.video_link?<a href={selected.video_link} target="_blank" rel="noreferrer">Open <ExternalLink size={14}/></a>:'Not provided'}</p><h4>Team members</h4>{selected.team_members?.length?selected.team_members.map((member,index)=><p key={index}>{member.full_name} · {member.email}</p>):<p>Individual submission</p>}</div><label>Private feedback<textarea value={feedback} onChange={e=>setFeedback(e.target.value)} placeholder="Feedback for the student"/></label><div className="review-actions"><button className="button outline" onClick={()=>updateStatus('Under Review')}>Under Review</button><button className="button primary" onClick={()=>updateStatus('Shortlisted')}>Shortlist</button><button className="button outline" onClick={()=>updateStatus('Revision Requested')}>Request Revision</button><button className="button outline danger" onClick={()=>updateStatus('Not Selected')}>Not Selected</button><button className="button outline" onClick={reopen}>Reopen Editing</button></div></div></aside></div>}
  </>
}

function AdminAnnouncements() {
  const [items,setItems]=useState<any[]>([])
  const [title,setTitle]=useState('')
  const [message,setMessage]=useState('')
  const [important,setImportant]=useState(false)
  async function load(){if(supabase){const {data}=await supabase.from('announcements').select('*').order('created_at',{ascending:false});setItems(data||[])}} useEffect(()=>{load()},[])
  async function create(e:FormEvent){e.preventDefault();if(!supabase)return;await supabase.from('announcements').insert({title,message,important,published:true});setTitle('');setMessage('');setImportant(false);load()}
  async function toggle(a:any){await supabase!.from('announcements').update({published:!a.published,updated_at:new Date().toISOString()}).eq('id',a.id);load()}
  async function remove(a:any){if(window.confirm('Delete this announcement?')){await supabase!.from('announcements').delete().eq('id',a.id);load()}}
  return <div className="admin-announcements"><form className="panel form-panel" onSubmit={create}><div className="panel-head"><div><span className="overline">NEW UPDATE</span><h2>Create Announcement</h2></div></div><label>Title<input value={title} onChange={e=>setTitle(e.target.value)} required/></label><label>Description<textarea value={message} onChange={e=>setMessage(e.target.value)} required/></label><label className="inline-check"><input type="checkbox" checked={important} onChange={e=>setImportant(e.target.checked)}/>Mark as important</label><button className="button primary">Publish Announcement</button></form><section className="panel"><div className="panel-head"><h2>All Announcements</h2></div>{items.map(a=><article className="admin-announcement" key={a.id}><div><h3>{a.title}</h3><p>{a.message}</p></div><div className="announcement-actions"><StatusBadge status={a.published?'Published':'Unpublished'}/><button className="table-action" onClick={()=>toggle(a)}>{a.published?'Unpublish':'Publish'}</button><button className="table-action" onClick={()=>remove(a)}>Delete</button></div></article>)}</section></div>
}

function AdminReports() {
  async function exportData(kind:string){
    if(!supabase)return
    let rows:any[]=[]
    if(kind==='students'){const r=await supabase.from('profiles').select('*').eq('role','student');rows=r.data||[]}
    else {let q=supabase.from('idea_submissions').select('*, profiles(full_name,email,department,college_name,phone)'); if(kind==='shortlisted')q=q.eq('status','Shortlisted'); if(kind==='pending')q=q.in('status',['Submitted','Submission Pending']); if(kind==='not-selected')q=q.eq('status','Not Selected'); const r=await q;rows=(r.data||[]).map((r:any)=>({...r,student_name:r.profiles?.full_name,gmail:r.profiles?.email,department:r.profiles?.department,college:r.profiles?.college_name,phone:r.profiles?.phone}))}
    const XLSX = await import('xlsx')
    const ws=XLSX.utils.json_to_sheet(rows);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,'Maker\'sNight');XLSX.writeFile(wb,`makersnight-${kind}.xlsx`)
  }
  const options=['students','all-submissions','shortlisted','pending','not-selected','complete']
  return <section className="panel"><div className="panel-head"><div><span className="overline">DATA</span><h2>Reports & Exports</h2></div></div><div className="report-grid">{options.map(kind=><article key={kind}><Download/><div><h3>{kind==='students'?'All Registered Students':kind==='all-submissions'?'All Idea Submissions':kind==='complete'?'Complete Application Data':`${kind.replace('-',' ').replace(/\b\w/g,c=>c.toUpperCase())} Applications`}</h3><p>Export live Supabase records as Excel.</p></div><button className="button outline" onClick={()=>exportData(kind)}>Export <Download size={15}/></button></article>)}</div></section>
}

function AdminSettings() {
  const [settings,setSettings]=useState<any>(null);const [saving,setSaving]=useState(false);const [message,setMessage]=useState('')
  useEffect(()=>{if(supabase)supabase.from('event_settings').select('*').limit(1).single().then(({data})=>setSettings(data))},[])
  async function save(e:FormEvent){e.preventDefault();if(!supabase||!settings)return;setSaving(true);const {error}=await supabase.from('event_settings').update({...settings,updated_at:new Date().toISOString()}).eq('id',settings.id);setMessage(error?error.message:'Event settings saved.');setSaving(false)}
  if(!settings)return <div className="panel"><div className="loading-line"/></div>
  return <form className="panel form-panel" onSubmit={save}><div className="panel-head"><div><span className="overline">CONFIGURATION</span><h2>Event Settings</h2></div></div><div className="form-grid">
    <label>Event Name<input value={settings.event_name||''} onChange={e=>setSettings({...settings,event_name:e.target.value})}/></label>
    <label>Event Date<input value={settings.event_date||''} onChange={e=>setSettings({...settings,event_date:e.target.value})}/></label>
    <label>Event Venue<input value={settings.event_venue||''} onChange={e=>setSettings({...settings,event_venue:e.target.value})}/></label>
    <label>Registration Deadline<input type="datetime-local" value={settings.registration_deadline?.slice(0,16)||''} onChange={e=>setSettings({...settings,registration_deadline:e.target.value})}/></label>
    <label>Submission Deadline<input type="datetime-local" value={settings.submission_deadline?.slice(0,16)||''} onChange={e=>setSettings({...settings,submission_deadline:e.target.value})}/></label>
  </div><div className="settings-toggles"><label><input type="checkbox" checked={settings.registration_allowed} onChange={e=>setSettings({...settings,registration_allowed:e.target.checked})}/>New registrations allowed</label><label><input type="checkbox" checked={settings.submissions_open} onChange={e=>setSettings({...settings,submissions_open:e.target.checked})}/>Idea submissions open</label><label><input type="checkbox" checked={settings.allow_editing} onChange={e=>setSettings({...settings,allow_editing:e.target.checked})}/>Students can edit submissions</label></div>{message&&<div className="form-success">{message}</div>}<button className="button primary" disabled={saving}>{saving?'Saving…':'Save Settings'}</button></form>
}

function AdminProfile({profile}:{profile:Profile|null}){return <div className="panel"><div className="panel-head"><div><span className="overline">ACCOUNT</span><h2>Admin Profile</h2></div></div><div className="form-grid"><label>Full Name<input value={profile?.full_name||''} disabled/></label><label>Email<input value={profile?.email||''} disabled/></label><label>Role<input value="Administrator" disabled/></label></div></div>}

function App() {
  const {session,profile,loading}=useSession()
  if(loading) return <div className="app-loading"><div className="loading-mark"><CircuitBoard/></div><span>Loading Maker&apos;sNight…</span></div>
  const studentAllowed=session&&profile?.role==='student'
  const adminAllowed=session&&profile?.role==='admin'
  return <BrowserRouter><SetupBanner/><Routes>
    <Route path="/" element={<Home session={session} profile={profile}/>}/>
    <Route path="/login" element={<AuthPage mode="login"/>}/>
    <Route path="/register" element={<AuthPage mode="register"/>}/>
    <Route path="/dashboard" element={studentAllowed?<PortalShell session={session} profile={profile} title="Overview"><StudentDashboard session={session} profile={profile}/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/dashboard/profile" element={studentAllowed?<PortalShell session={session} profile={profile} title="My Profile"><ProfilePage session={session} profile={profile}/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/dashboard/submit" element={studentAllowed?<PortalShell session={session} profile={profile} title="Submit Idea"><SubmissionForm session={session} profile={profile}/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/dashboard/submission" element={studentAllowed?<PortalShell session={session} profile={profile} title="My Submission"><MySubmission session={session}/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/dashboard/announcements" element={studentAllowed?<PortalShell session={session} profile={profile} title="Announcements"><AnnouncementPage/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/dashboard/help" element={studentAllowed?<PortalShell session={session} profile={profile} title="Help & Support"><HelpPage/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin" element={adminAllowed?<PortalShell session={session} profile={profile} title="Overview" admin><AdminDashboard/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/students" element={adminAllowed?<PortalShell session={session} profile={profile} title="Students" admin><AdminStudents/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/submissions" element={adminAllowed?<PortalShell session={session} profile={profile} title="Idea Submissions" admin><AdminSubmissions/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/shortlisted" element={adminAllowed?<PortalShell session={session} profile={profile} title="Shortlisted" admin><AdminSubmissions shortlisted/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/announcements" element={adminAllowed?<PortalShell session={session} profile={profile} title="Announcements" admin><AdminAnnouncements/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/reports" element={adminAllowed?<PortalShell session={session} profile={profile} title="Reports & Exports" admin><AdminReports/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/settings" element={adminAllowed?<PortalShell session={session} profile={profile} title="Event Settings" admin><AdminSettings/></PortalShell>:<Navigate to="/login"/>}/>
    <Route path="/admin/profile" element={adminAllowed?<PortalShell session={session} profile={profile} title="Admin Profile" admin><AdminProfile profile={profile}/></PortalShell>:<Navigate to="/login"/>}/>
  </Routes></BrowserRouter>
}

export default App
