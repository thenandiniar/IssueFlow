import { useCallback, useEffect, useMemo, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import {
  Activity, AlertCircle, ArrowDown, ArrowUp, Bell, Blocks, Check,
  CheckCircle2, ChevronDown, ChevronLeft, Circle, Clock3, Command,

  FolderKanban, LayoutDashboard, List, LogOut, Menu,
  MessageSquare, MoreHorizontal, Plus, Search, Settings, ShieldCheck,
  SlidersHorizontal, UserRound, Workflow, X,
} from "lucide-react";
import {
  addComment, createIssue, createProject, getActivities, getComments,
  getCurrentUser, getIssues, getProjects, login, logout, register,
  updateIssue,
} from "./lib/api";
import type {
  Activity as ActivityItem, Comment, Issue, IssueStatus, Priority,
  Project, User,
} from "./lib/api";
import "./App.css";

type Page = "overview" | "projects" | "issues" | "board" | "activity";
type Modal = "project" | "issue" | null;

const statuses: IssueStatus[] = ["Open", "In Progress", "Review", "Done"];
const priorities: Priority[] = ["Low", "Medium", "High", "Critical"];

function errorMessage(error: unknown) {
  const e = error as { response?: { data?: { message?: string } }; message?: string };
  return e.response?.data?.message || e.message || "Something went wrong. Please try again.";
}

function initials(name: string) {
  return name.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();
}

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authChecking, setAuthChecking] = useState(() => Boolean(localStorage.getItem("issueflow_token")));
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [authName, setAuthName] = useState("");
  const [authEmail, setAuthEmail] = useState("");
  const [authPassword, setAuthPassword] = useState("");
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState("");

  const [projects, setProjects] = useState<Project[]>([]);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [activityRevision, setActivityRevision] = useState(0);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState<Page>("overview");
  const [modal, setModal] = useState<Modal>(null);
  const [selectedIssue, setSelectedIssue] = useState<Issue | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState("");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState("All");
  const [statusFilter, setStatusFilter] = useState("All");
  const [projectFilter, setProjectFilter] = useState("All");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [formError, setFormError] = useState("");

  const [projectName, setProjectName] = useState("");
  const [projectKey, setProjectKey] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [issueTitle, setIssueTitle] = useState("");
  const [issueDescription, setIssueDescription] = useState("");
  const [issuePriority, setIssuePriority] = useState<Priority>("Medium");
  const [issueDueDate, setIssueDueDate] = useState("");

  const refreshProjects = useCallback(async () => {
    const result = await getProjects();
    setProjects(result);
    setSelectedProject((current) => {
      if (!current) return result[0] || null;
      return result.find((p) => p.id === current.id) || result[0] || null;
    });
  }, []);

  const refreshProjectData = useCallback(async (projectId: string) => {
    setLoading(true);
    try {
      setIssues(await getIssues(projectId));
    } catch (error) {
      setNotice(errorMessage(error));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("issueflow_token");
    if (!token) return;

    const checkAuth = async () => {
      try {
        const currentUser = await getCurrentUser();
        setUser(currentUser);
      } catch {
        logout();
      } finally {
        setAuthChecking(false);
      }
    };

    void checkAuth();
  }, []);

  useEffect(() => {
    if (!user) return;

    const loadProjects = async () => {
      try {
        await refreshProjects();
      } catch (error) {
        setNotice(errorMessage(error));
      }
    };

    void loadProjects();
  }, [user, refreshProjects]);

  useEffect(() => {
    if (!selectedProject) return;

    const loadProjectData = async () => {
      await refreshProjectData(selectedProject.id);
    };

    void loadProjectData();
  }, [selectedProject, refreshProjectData]);

  const activityProjectId = selectedProject?.id;
  useEffect(() => {
    if (!activityProjectId) return;
    let active = true;

    void getActivities(activityProjectId).then(
      (items) => { if (active) setActivities(items); },
      (error) => { if (active) setNotice(errorMessage(error)); },
    );

    return () => { active = false; };
  }, [activityProjectId, activityRevision]);

  useEffect(() => {
    if (!selectedIssue) return;

    const loadComments = async () => {
      try {
        const result = await getComments(selectedIssue.id);
        setComments(result);
      } catch (error) {
        setNotice(errorMessage(error));
      }
    };

    void loadComments();
  }, [selectedIssue]);

  const filteredIssues = useMemo(() => {
    return issues.filter((issue) => {
      const text = `${issue.title} ${issue.description} ${issue.id}`.toLowerCase();
      return (
        text.includes(search.toLowerCase()) &&
        (priorityFilter === "All" || issue.priority === priorityFilter) &&
        (statusFilter === "All" || issue.status === statusFilter) &&
        (projectFilter === "All" || issue.project === projectFilter)
      );
    });
  }, [issues, search, priorityFilter, statusFilter, projectFilter]);

  const counts = useMemo(() => ({
    total: issues.length,
    open: issues.filter((i) => i.status === "Open").length,
    progress: issues.filter((i) => i.status === "In Progress").length,
    review: issues.filter((i) => i.status === "Review").length,
    done: issues.filter((i) => i.status === "Done").length,
  }), [issues]);

  async function handleAuth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError("");
    try {
      const result = authMode === "login"
        ? await login(authEmail, authPassword)
        : await register(authName, authEmail, authPassword);
      setUser(result.user);
    } catch (error) {
      setAuthError(errorMessage(error));
    } finally {
      setAuthBusy(false);
    }
  }

  function handleLogout() {
    logout();
    setUser(null);
    setProjects([]);
    setIssues([]);
    setActivities([]);
    setSelectedProject(null);
    setSelectedIssue(null);
  }

  async function handleCreateProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError("");
    try {
      await createProject({
        name: projectName,
        key: projectKey.toUpperCase(),
        description: projectDescription,
      });
      setProjectName("");
      setProjectKey("");
      setProjectDescription("");
      setModal(null);
      await refreshProjects();
      setNotice("Project created successfully.");
    } catch (error) {
      setFormError(errorMessage(error));
    }
  }

  async function handleCreateIssue(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProject) return;
    setFormError("");
    try {
      await createIssue({
        projectId: selectedProject.id,
        title: issueTitle,
        description: issueDescription,
        priority: issuePriority,
        assignee: null,
        dueDate: issueDueDate ? new Date(`${issueDueDate}T12:00:00`).toISOString() : null,
      });
      setIssueTitle("");
      setIssueDescription("");
      setIssuePriority("Medium");
      setIssueDueDate("");
      setModal(null);
      await refreshProjectData(selectedProject.id);
      setNotice("Issue created successfully.");
    } catch (error) {
      setFormError(errorMessage(error));
    }
  }

  async function changeStatus(issue: Issue, status: IssueStatus) {
    try {
      const updated = await updateIssue(issue.id, { status });
      setIssues((current) => current.map((i) => i.id === updated.id ? updated : i));
      setSelectedIssue((current) => current?.id === updated.id ? updated : current);
      setNotice(`Issue moved to ${status}.`);
    } catch (error) {
      setNotice(errorMessage(error));
    }
  }

  async function submitComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedIssue || !commentText.trim()) return;
    try {
      const created = await addComment(selectedIssue.id, commentText.trim());
      setComments((current) => [...current, created]);
      setCommentText("");
      setActivityRevision((revision) => revision + 1);
    } catch (error) {
      setNotice(errorMessage(error));
    }
  }

  function openNewIssue() {
    if (!selectedProject) {
      setNotice("Create or select a project before creating an issue.");
      return;
    }
    setFormError("");
    setModal("issue");
  }

  if (authChecking) {
    return <div className="loading-screen"><div className="loader" /><span>Loading IssueFlow...</span></div>;
  }

  if (!user) {
    return (
      <main className="auth-screen">
        <section className="auth-brand-panel">
          <div className="brand-lockup"><span className="brand-mark"><Workflow size={23} /></span><span>IssueFlow</span></div>
          <div className="auth-pitch">
            <span className="eyebrow">PROJECTS, WITHOUT THE CHAOS</span>
            <h1>Make work<br />flow forward.</h1>
            <p>Plan projects, track issues, and bring your team’s work together in one clear workspace.</p>
            <div className="auth-feature"><CheckCircle2 size={17} /> Keep every task moving</div>
            <div className="auth-feature"><CheckCircle2 size={17} /> See progress at a glance</div>
            <div className="auth-feature"><CheckCircle2 size={17} /> Keep conversations connected</div>
          </div>
          <span className="auth-footer">IssueFlow · Project management workspace</span>
        </section>
        <section className="auth-form-panel">
          <form className="auth-form" onSubmit={handleAuth}>
            <div className="mobile-brand"><span className="brand-mark"><Workflow size={21} /></span> IssueFlow</div>
            <span className="eyebrow">{authMode === "login" ? "WELCOME BACK" : "GET STARTED"}</span>
            <h2>{authMode === "login" ? "Sign in to your workspace" : "Create your account"}</h2>
            <p className="muted">Your projects and issues, all in one place.</p>
            {authMode === "register" && (
              <label className="field-label">Full name<input required value={authName} onChange={(e) => setAuthName(e.target.value)} placeholder="Your name" /></label>
            )}
            <label className="field-label">Email address<input required type="email" value={authEmail} onChange={(e) => setAuthEmail(e.target.value)} placeholder="you@example.com" /></label>
            <label className="field-label">Password<input required type="password" minLength={authMode === "register" ? 8 : 1} value={authPassword} onChange={(e) => setAuthPassword(e.target.value)} placeholder="Enter your password" /></label>
            {authError && <div className="error-message"><AlertCircle size={16} />{authError}</div>}
            <button className="primary-button full-button" disabled={authBusy}>{authBusy ? "Please wait..." : authMode === "login" ? "Sign in" : "Create account"} <ChevronLeft className="button-arrow" size={16} /></button>
            <p className="auth-switch">{authMode === "login" ? "New to IssueFlow?" : "Already have an account?"} <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setAuthError(""); }}>{authMode === "login" ? "Create an account" : "Sign in"}</button></p>
            <div className="auth-security"><ShieldCheck size={15} /> Your workspace is protected with secure authentication.</div>
          </form>
        </section>
      </main>
    );
  }

  const pageTitle = page === "overview" ? "Overview" : page === "projects" ? "Projects" : page === "issues" ? "All issues" : page === "board" ? "Board" : "Activity";

  return (
    <div className="app-shell">
      <aside className={`sidebar ${sidebarOpen ? "sidebar-open" : ""}`}>
        <div className="sidebar-top">
          <div className="brand-lockup"><span className="brand-mark"><Workflow size={21} /></span><span>IssueFlow</span></div>
          <button className="icon-button sidebar-close" onClick={() => setSidebarOpen(false)} aria-label="Close menu"><X size={18} /></button>
          <button className="workspace-switch"><span className="workspace-avatar">I</span><span className="workspace-copy"><strong>My workspace</strong><small>Personal workspace</small></span><ChevronDown size={15} /></button>
        </div>
        <nav className="sidebar-nav">
          <span className="nav-heading">WORKSPACE</span>
          <button className={`nav-link ${page === "overview" ? "active" : ""}`} onClick={() => setPage("overview")}><LayoutDashboard size={18} />Overview</button>
          <button className={`nav-link ${page === "projects" ? "active" : ""}`} onClick={() => setPage("projects")}><FolderKanban size={18} />Projects<span className="nav-count">{projects.length}</span></button>
          <button className={`nav-link ${page === "issues" ? "active" : ""}`} onClick={() => setPage("issues")}><List size={18} />All issues<span className="nav-count">{issues.length}</span></button>
          <button className={`nav-link ${page === "board" ? "active" : ""}`} onClick={() => setPage("board")}><Blocks size={18} />Board</button>
          <button className={`nav-link ${page === "activity" ? "active" : ""}`} onClick={() => setPage("activity")}><Activity size={18} />Activity</button>
          <div className="nav-section-row"><span className="nav-heading">YOUR PROJECTS</span><button className="tiny-icon-button" onClick={() => setModal("project")} aria-label="Add project"><Plus size={15} /></button></div>
          {projects.map((project) => (
            <button key={project.id} className={`project-nav-link ${selectedProject?.id === project.id ? "selected" : ""}`} onClick={() => { setSelectedProject(project); setPage("overview"); setSidebarOpen(false); }}>
              <span className="project-key">{project.key.slice(0, 2)}</span><span className="project-nav-name">{project.name}</span>
            </button>
          ))}
          {projects.length === 0 && <p className="sidebar-empty">No projects yet</p>}
        </nav>
        <div className="sidebar-bottom">
          <button className="nav-link"><Settings size={18} />Settings</button>
          <div className="profile-row">
            <span className="user-avatar">{initials(user.name)}</span>
            <span className="profile-copy"><strong>{user.name}</strong><small>{user.email}</small></span>
            <button className="tiny-icon-button" onClick={handleLogout} title="Sign out"><LogOut size={16} /></button>
          </div>
        </div>
      </aside>

      {sidebarOpen && <button className="sidebar-backdrop" onClick={() => setSidebarOpen(false)} aria-label="Close sidebar" />}

      <main className="main-panel">
        <header className="topbar">
          <div className="topbar-left">
            <button className="icon-button mobile-menu" onClick={() => setSidebarOpen(true)} aria-label="Open menu"><Menu size={19} /></button>
            <div className="breadcrumb"><span>Workspace</span><ChevronLeft size={14} className="breadcrumb-chevron" /><strong>{pageTitle}</strong></div>
          </div>
          <div className="topbar-actions">
            <label className="global-search"><Search size={16} /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search issues..." /><kbd><Command size={11} /> K</kbd></label>
            <button className="icon-button notification-button" title="Notifications"><Bell size={18} /><i /></button>
            <span className="topbar-avatar">{initials(user.name)}</span>
          </div>
        </header>

        <div className="page-content">
          {notice && <div className="toast-message"><CheckCircle2 size={16} />{notice}<button onClick={() => setNotice("")}><X size={15} /></button></div>}

          <div className="page-heading">
            <div><div className="eyebrow">WORKSPACE / {pageTitle.toUpperCase()}</div><h1>{page === "overview" ? `Good afternoon, ${user.name.split(" ")[0]}` : pageTitle}</h1><p>{page === "overview" ? "Here’s what’s happening across your workspace." : page === "board" ? "Move work forward through each stage." : page === "issues" ? "Track, prioritize, and manage your issues." : "A timeline of recent project updates."}</p></div>
            <div className="heading-actions"><button className="secondary-button" onClick={() => setModal("project")}><Plus size={16} />New project</button><button className="primary-button" onClick={openNewIssue}><Plus size={16} />Create issue</button></div>
          </div>

          {page === "overview" && (
            <>
              <section className="stats-grid">
                <StatCard label="Total issues" value={counts.total} detail="Across selected project" icon={<Blocks size={18} />} tone="blue" />
                <StatCard label="Open" value={counts.open} detail="Waiting to be started" icon={<Circle size={18} />} tone="slate" />
                <StatCard label="In progress" value={counts.progress} detail="Currently being worked on" icon={<Clock3 size={18} />} tone="purple" />
                <StatCard label="Completed" value={counts.done} detail="Successfully finished" icon={<CheckCircle2 size={18} />} tone="green" />
              </section>

              <div className="overview-grid">
                <section className="content-card project-summary-card">
                  <div className="card-heading"><div><h2>Your projects</h2><p>Manage your active workspaces</p></div><button className="text-button" onClick={() => setModal("project")}><Plus size={15} />Add project</button></div>
                  {projects.length === 0 ? <EmptyState title="No projects yet" description="Create your first project to start tracking work." action="Create project" onAction={() => setModal("project")} /> :
                    <div className="project-list">{projects.map((project) => {
                      const count = project.id === selectedProject?.id ? issues.length : 0;
                      return <button key={project.id} className={`project-card ${selectedProject?.id === project.id ? "project-card-active" : ""}`} onClick={() => setSelectedProject(project)}>
                        <span className="project-icon">{project.key.slice(0, 2)}</span><span className="project-card-copy"><strong>{project.name}</strong><small>{project.description || "No project description"}</small><span className="project-meta">{count} issues <span>·</span> {dateLabel(project.createdAt)}</span></span><ChevronLeft className="project-arrow" size={17} />
                      </button>;
                    })}</div>}
                </section>
                <section className="content-card activity-card">
                  <div className="card-heading"><div><h2>Recent activity</h2><p>Latest workspace updates</p></div><button className="text-button" onClick={() => setPage("activity")}>View all</button></div>
                  <ActivityFeed items={activities.slice(0, 5)} />
                </section>
              </div>
              <section className="content-card issues-card">
                <div className="card-heading"><div><h2>Recent issues</h2><p>{filteredIssues.length} issues found</p></div><button className="text-button" onClick={() => setPage("issues")}>View all issues <ChevronLeft size={14} /></button></div>
                <IssueFilters priority={priorityFilter} setPriority={setPriorityFilter} status={statusFilter} setStatus={setStatusFilter} project={projectFilter} setProject={setProjectFilter} projects={projects} />
                <IssueTable issues={filteredIssues.slice(0, 6)} onSelect={setSelectedIssue} onStatus={changeStatus} />
              </section>
            </>
          )}

          {page === "projects" && (
            <section className="projects-workspace">
              <div className="projects-intro">
                <div>
                  <span className="eyebrow">WORKSPACE / PROJECT DIRECTORY</span>
                  <h2>Your projects</h2>
                  <p>All your projects in one place. Select a project to open its workspace.</p>
                </div>
                <button className="primary-button" onClick={() => setModal("project")}>
                  <Plus size={16} /> Create project
                </button>
              </div>

              {projects.length === 0 ? (
                <section className="content-card">
                  <EmptyState
                    title="Your workspace is empty"
                    description="Create your first project to start organizing issues and tracking progress."
                    action="Create your first project"
                    onAction={() => setModal("project")}
                  />
                </section>
              ) : (
                <div className="projects-grid">
                  {projects.map((project) => {
                    const active = selectedProject?.id === project.id;
                    const issueCount = active ? issues.length : 0;
                    const completedCount = active
                      ? issues.filter((issue) => issue.status === "Done").length
                      : 0;
                    const progress = issueCount
                      ? Math.round((completedCount / issueCount) * 100)
                      : 0;

                    return (
                      <article className={`project-tile ${active ? "project-tile-active" : ""}`} key={project.id}>
                        <div className="project-tile-top">
                          <span className="project-tile-icon">{project.key.slice(0, 2)}</span>
                          <span className="project-tile-key">{project.key}</span>
                          <button
                            className="tiny-icon-button"
                            title="Open project"
                            onClick={() => {
                              setSelectedProject(project);
                              setPage("overview");
                            }}
                          >
                            <ChevronLeft size={17} className="project-arrow" />
                          </button>
                        </div>
                        <h3>{project.name}</h3>
                        <p>{project.description || "No description provided."}</p>
                        <div className="project-tile-progress">
                          <div className="project-tile-progress-label">
                            <span>Completion</span><strong>{progress}%</strong>
                          </div>
                          <div className="progress-track">
                            <span style={{ width: `${progress}%` }} />
                          </div>
                        </div>
                        <div className="project-tile-footer">
                          <span>{issueCount} issues loaded</span>
                          <button
                            className="text-button"
                            onClick={() => {
                              setSelectedProject(project);
                              setPage("overview");
                            }}
                          >
                            Open workspace
                          </button>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}
          {page === "issues" && (
            <section className="content-card issues-card full-card">
              <div className="card-heading"><div><h2>Issue tracker</h2><p>{filteredIssues.length} issues in {selectedProject?.name || "your workspace"}</p></div><button className="primary-button" onClick={openNewIssue}><Plus size={16} />Create issue</button></div>
              <IssueFilters priority={priorityFilter} setPriority={setPriorityFilter} status={statusFilter} setStatus={setStatusFilter} project={projectFilter} setProject={setProjectFilter} projects={projects} />
              <IssueTable issues={filteredIssues} onSelect={setSelectedIssue} onStatus={changeStatus} />
            </section>
          )}

          {page === "board" && (
            <section className="board-section">
              <div className="board-toolbar"><div><strong>{selectedProject?.name || "Select a project"}</strong><span>{issues.length} issues</span></div><button className="secondary-button" onClick={openNewIssue}><Plus size={16} />Add issue</button></div>
              <div className="kanban-board">{statuses.map((status) => {
                const columnIssues = filteredIssues.filter((issue) => issue.status === status);
                return <div className="kanban-column" key={status} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { const id = e.dataTransfer.getData("text/plain"); const issue = issues.find((i) => i.id === id); if (issue && issue.status !== status) changeStatus(issue, status); }}>
                  <div className="kanban-column-heading"><span className={`status-dot status-${statusClass(status)}`} /><strong>{status}</strong><span className="column-count">{columnIssues.length}</span><button className="tiny-icon-button" onClick={openNewIssue}><Plus size={15} /></button></div>
                  {columnIssues.map((issue) => <article key={issue.id} className="kanban-card" draggable onDragStart={(e) => e.dataTransfer.setData("text/plain", issue.id)} onClick={() => setSelectedIssue(issue)}>
                    <span className="issue-key">{issue.id.slice(0, 8).toUpperCase()}</span><h3>{issue.title}</h3><p>{issue.description || "No description provided."}</p><div className="kanban-card-footer"><PriorityLabel priority={issue.priority} /><span className="card-date">{dateLabel(issue.createdAt)}</span></div>
                  </article>)}
                  {columnIssues.length === 0 && <div className="column-empty">Drop an issue here</div>}
                </div>;
              })}</div>
            </section>
          )}

          {page === "activity" && <section className="content-card full-card"><div className="card-heading"><div><h2>Project activity</h2><p>Recent changes and collaboration</p></div></div><ActivityFeed items={activities} /></section>}
        </div>
      </main>

      {modal && <div className="modal-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setModal(null); }}>
        <form className="modal-card" onSubmit={modal === "project" ? handleCreateProject : handleCreateIssue}>
          <div className="modal-heading"><div><span className="eyebrow">{modal === "project" ? "WORKSPACE" : "ISSUE TRACKER"}</span><h2>{modal === "project" ? "Create a project" : "Create an issue"}</h2></div><button type="button" className="icon-button" onClick={() => setModal(null)}><X size={18} /></button></div>
          {modal === "project" ? <>
            <label className="field-label">Project name<input required minLength={2} maxLength={100} value={projectName} onChange={(e) => setProjectName(e.target.value)} placeholder="e.g. Website redesign" /></label>
            <label className="field-label">Project key<input required minLength={2} maxLength={10} pattern="[A-Za-z0-9]+" value={projectKey} onChange={(e) => setProjectKey(e.target.value.toUpperCase())} placeholder="e.g. WEB" /><small>2–10 letters or numbers. Used to identify issues.</small></label>
            <label className="field-label">Description<textarea maxLength={1000} value={projectDescription} onChange={(e) => setProjectDescription(e.target.value)} placeholder="What is this project about?" rows={3} /></label>
          </> : <>
            <label className="field-label">Issue title<input required minLength={3} maxLength={150} value={issueTitle} onChange={(e) => setIssueTitle(e.target.value)} placeholder="What needs to be done?" /></label>
            <label className="field-label">Project<select value={selectedProject?.id || ""} disabled><option value={selectedProject?.id}>{selectedProject?.name}</option></select></label>
            <label className="field-label">Description<textarea maxLength={5000} value={issueDescription} onChange={(e) => setIssueDescription(e.target.value)} placeholder="Add details about this issue..." rows={4} /></label>
            <div className="form-two-col"><label className="field-label">Priority<select value={issuePriority} onChange={(e) => setIssuePriority(e.target.value as Priority)}>{priorities.map((p) => <option key={p}>{p}</option>)}</select></label><label className="field-label">Due date<input type="date" value={issueDueDate} onChange={(e) => setIssueDueDate(e.target.value)} /></label></div>
          </>}
          {formError && <div className="error-message"><AlertCircle size={16} />{formError}</div>}
          <div className="modal-actions"><button type="button" className="secondary-button" onClick={() => setModal(null)}>Cancel</button><button className="primary-button"><Plus size={16} />{modal === "project" ? "Create project" : "Create issue"}</button></div>
        </form>
      </div>}

      {selectedIssue && <div className="drawer-backdrop" onMouseDown={(e) => { if (e.target === e.currentTarget) setSelectedIssue(null); }}>
        <aside className="issue-drawer">
          <div className="drawer-top"><span className="eyebrow">ISSUE DETAILS</span><button className="icon-button" onClick={() => setSelectedIssue(null)}><X size={18} /></button></div>
          <div className="drawer-content">
            <span className="issue-key">{selectedProject?.key}-{selectedIssue.id.slice(0, 5).toUpperCase()}</span>
            <h2>{selectedIssue.title}</h2>
            <p className="drawer-description">{selectedIssue.description || "No description provided."}</p>
            <div className="detail-grid">
              <span>Status</span><select value={selectedIssue.status} onChange={(e) => changeStatus(selectedIssue, e.target.value as IssueStatus)}>{statuses.map((s) => <option key={s}>{s}</option>)}</select>
              <span>Priority</span><PriorityLabel priority={selectedIssue.priority} />
              <span>Created</span><strong>{dateLabel(selectedIssue.createdAt)}</strong>
              <span>Due date</span><strong>{selectedIssue.dueDate ? dateLabel(selectedIssue.dueDate) : "Not set"}</strong>
            </div>
            <div className="drawer-divider" />
            <div className="comments-heading"><h3>Comments</h3><span>{comments.length}</span></div>
            <div className="comment-list">{comments.length ? comments.map((comment) => <div className="comment-item" key={comment.id}><span className="comment-avatar">{initials(comment.author || "U")}</span><div><strong>{comment.author === user.id ? user.name : "Workspace member"}</strong><small>{dateLabel(comment.createdAt)}</small><p>{comment.content}</p></div></div>) : <p className="muted small-text">No comments yet. Start the conversation.</p>}</div>
            <form className="comment-form" onSubmit={submitComment}><textarea value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Write a comment..." rows={3} /><button className="primary-button" disabled={!commentText.trim()}><MessageSquare size={15} />Add comment</button></form>
          </div>
        </aside>
      </div>}
      {loading && <div className="sync-indicator"><span className="loader-small" />Syncing project...</div>}
    </div>
  );
}

function StatCard({ label, value, detail, icon, tone }: { label: string; value: number; detail: string; icon: ReactNode; tone: string }) {
  return <div className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div className="stat-value">{value}</div><strong>{label}</strong><small>{detail}</small></div>;
}

function EmptyState({ title, description, action, onAction }: { title: string; description: string; action: string; onAction: () => void }) {
  return <div className="empty-state"><span className="empty-icon"><FolderKanban size={23} /></span><strong>{title}</strong><p>{description}</p><button className="secondary-button" onClick={onAction}><Plus size={15} />{action}</button></div>;
}

function statusClass(status: IssueStatus) {
  return status.toLowerCase().replace(" ", "-");
}

function PriorityLabel({ priority }: { priority: Priority }) {
  const Icon = priority === "Critical" || priority === "High" ? ArrowUp : priority === "Low" ? ArrowDown : Circle;
  return <span className={`priority-label priority-${priority.toLowerCase()}`}><Icon size={13} />{priority}</span>;
}

function IssueFilters({ priority, setPriority, status, setStatus, project, setProject, projects }: {
  priority: string; setPriority: (value: string) => void;
  status: string; setStatus: (value: string) => void;
  project: string; setProject: (value: string) => void; projects: Project[];
}) {
  return <div className="filter-bar"><span className="filter-caption"><SlidersHorizontal size={15} />Filters</span><select value={priority} onChange={(e) => setPriority(e.target.value)}><option>All</option>{priorities.map((p) => <option key={p}>{p}</option>)}</select><select value={status} onChange={(e) => setStatus(e.target.value)}><option>All</option>{statuses.map((s) => <option key={s}>{s}</option>)}</select><select value={project} onChange={(e) => setProject(e.target.value)}><option value="All">All projects</option>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select><button className="clear-filters" onClick={() => { setPriority("All"); setStatus("All"); setProject("All"); }}>Clear</button></div>;
}

function IssueTable({ issues, onSelect, onStatus }: { issues: Issue[]; onSelect: (issue: Issue) => void; onStatus: (issue: Issue, status: IssueStatus) => void }) {
  if (!issues.length) return <div className="table-empty"><span className="empty-icon"><List size={22} /></span><strong>No issues found</strong><p>Try changing your filters or create a new issue.</p></div>;
  return <div className="table-scroll"><table className="issue-table"><thead><tr><th>Issue</th><th>Priority</th><th>Status</th><th>Created</th><th>Assignee</th><th /></tr></thead><tbody>{issues.map((issue) => <tr key={issue.id} onClick={() => onSelect(issue)}><td><div className="issue-title-cell"><span className="issue-type-icon"><Check size={13} /></span><span><strong>{issue.title}</strong><small>{issue.id.slice(0, 8).toUpperCase()}</small></span></div></td><td><PriorityLabel priority={issue.priority} /></td><td onClick={(e) => e.stopPropagation()}><select className={`status-select status-${statusClass(issue.status)}`} value={issue.status} onChange={(e) => onStatus(issue, e.target.value as IssueStatus)}>{statuses.map((s) => <option key={s}>{s}</option>)}</select></td><td className="date-cell">{dateLabel(issue.createdAt)}</td><td><span className="unassigned"><UserRound size={14} />Unassigned</span></td><td><button className="tiny-icon-button" onClick={(e) => { e.stopPropagation(); onSelect(issue); }}><MoreHorizontal size={17} /></button></td></tr>)}</tbody></table></div>;
}

function ActivityFeed({ items }: { items: ActivityItem[] }) {
  if (!items.length) return <div className="activity-empty"><span className="empty-icon"><Activity size={21} /></span><strong>Nothing to show yet</strong><p>Activity will appear here as you work on projects.</p></div>;
  return <div className="activity-feed">{items.map((item, index) => <div className="activity-item" key={item.id || index}><span className="activity-dot"><Activity size={13} /></span><div><strong>{(item.action || "Project updated").replaceAll("_", " ")}</strong><p>Activity recorded in this project.</p><small>{dateLabel(item.createdAt)}</small></div></div>)}</div>;
}

export default App;





