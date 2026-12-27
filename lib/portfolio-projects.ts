import type { LucideIcon } from "lucide-react"
import { accomScreenshots } from "./accom-walkthrough"
import { expandedScreens } from "./project-screenshot-expansion"
import { BrainCircuit, Building2, Bus, Database, Gamepad2, HeartPulse, Layers, Leaf, LockKeyhole, ShieldCheck, Smartphone } from "lucide-react"

export type ProjectGroup = "AI & Data" | "Security" | "Web Apps" | "Systems & APIs"
export type FilterCategory = "All" | "Available to test" | ProjectGroup | "Production-ready projects"
export type Screenshot = { src: string; alt: string; caption: string; note?: string; chapter?: string; device?: "Phone" | "Desktop" }
export type Project = {
  title: string
  shortTitle: string
  category: string
  group: ProjectGroup
  releaseStatus?: "production" | "development"
  bookable?: boolean
  description: string
  features: string[]
  technologies: string[]
  github: string
  icon: LucideIcon
  accent: string
  screenshots: Screenshot[]
  emptyGalleryNote?: string
}

export const projects: Project[] = [
  {
    title: "Accom — Student Living Platform", shortTitle: "Accom",
    releaseStatus: "development",
    bookable: true,
    category: "Student Services · In development", group: "Web Apps",
    description: "A student living platform connecting accommodation discovery, applications, community updates and direct conversations. Separate workspaces support accommodation teams, university reviewers and platform administrators. In active development and available for a scheduled test.",
    features: ["Explore accommodation and track applications, offers, and a final choice.", "Follow campus updates and open full posts from the What's Happening previews.", "Work across student, accommodation, listing, and staff responsibilities.", "Connect the web interface to separate AI, messaging, maintenance, and discovery services."],
    technologies: ["Next.js", "React", "TypeScript", "Node.js", "Docker Compose", "Microservices", "PostgreSQL", "Supabase", "Ollama"],
    github: "https://github.com/Shakira2022/accom-app", icon: Building2,
    accent: "from-sky-500/20 via-cyan-500/10 to-slate-950",
    screenshots: accomScreenshots,
  },
  {
    title: "CipherLab — Cryptography Learning App", shortTitle: "CipherLab",
    category: "Security · ITRI 615", group: "Security",
    description: "A browser-based cryptography workspace for learning classical ciphers through hands-on encryption and decryption.",
    features: ["Encrypt and decrypt text and files with four cipher algorithms.", "Explore Vigenère, Columnar Transposition, Vernam, and Position Shift ciphers.", "Keep cryptographic operations in the browser so message content is not sent to a server.", "Practice with guided cipher exercises."],
    technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS"],
    github: "https://github.com/Shakira2022/cryptography", icon: LockKeyhole,
    accent: "from-cyan-500/20 via-blue-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/cipherlab-home.png", alt: "CipherLab home screen with four classical cipher algorithms", caption: "CipherLab landing page" },
      { src: "/projects/cipherlab-tested-encryption.png", alt: "CipherLab Vigenère workspace with sample text encrypted using the key ORBIT", caption: "Vigenère encryption flow exercised with sample text" },
      ...expandedScreens.CipherLab,
    ],
  },
  {
    title: "Residence Visitor Access System", shortTitle: "RVAS",
    releaseStatus: "production",
    category: "Security · Microservices", group: "Security",
    description: "A residence access platform with visitor approvals, entry validation, and a security operations service that connects alerts to graph evidence and AI-assisted investigations.",
    features: ["Register visitors, manage approvals, and record residence access decisions.", "Separate accounts, visitors, access, and SOC monitoring behind an API gateway.", "Evaluate eleven detection rules and link alerts to their source events.", "Retrieve Neo4j evidence and answer investigation questions through a local language model."],
    technologies: ["Next.js", "Node.js", "Express", "Microservices", "PostgreSQL", "Supabase", "Neo4j", "Cypher", "Ollama", "Docker Compose", "Prometheus"],
    github: "https://github.com/Shakira2022/RVAS", icon: ShieldCheck,
    accent: "from-emerald-500/20 via-cyan-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/rvas-admin-dashboard.png", alt: "RVAS residence access administrator dashboard with user, visitor, access, and service health totals", caption: "Administrator operations dashboard", note: "Runtime capture using synthetic visitor and account records; no live backend data." },
      { src: "/projects/rvas-student-visitors.png", alt: "RVAS student visitor register showing pending and approved guest requests", caption: "Student visitor register", note: "Runtime capture using synthetic visitor records." },
      { src: "/projects/rvas-security-control.png", alt: "RVAS security access control form and recent residence entry events", caption: "Security access control", note: "Runtime capture using synthetic visitor and access-event records." },
      { src: "/projects/rvas-admin-users.png", alt: "RVAS administrator user management table", caption: "Account and role management", note: "Runtime capture using synthetic accounts." },
      { src: "/projects/rvas-access-events.png", alt: "RVAS access event and suspicious activity audit logs", caption: "Access and security logs", note: "Runtime capture using synthetic access events." },
      { src: "/projects/rvas-soc-console.png", alt: "RVAS SOC monitoring and GraphRAG view with security events, alerts, and detection rules", caption: "SOC monitoring and GraphRAG", note: "Runtime capture using synthetic SOC records; no live Neo4j data." },
      { src: "/projects/rvas-soc-overview.png", alt: "Running RVAS SOC console showing Neo4j as the data source, collected events, generated alerts, and eleven detection rules", caption: "The SOC service and its stored security records", note: "Recorded isolated local run using controlled event submissions. The original SOC engine, Neo4j driver, and graph database processed the records." },
      { src: "/projects/rvas-soc-alerts.png", alt: "RVAS alert records with rule names, severity, affected services, status, and recommended responses", caption: "Alerts generated from the collected events", note: "Alerts were generated by the running detection engine and retrieved from the isolated Neo4j database; these are not production incidents." },
      { src: "/projects/rvas-detection-rules.png", alt: "RVAS detection rule catalogue describing conditions, input events, severity, and recommended responses", caption: "The rules behind the alerts", note: "Actual rule catalogue returned by the running SOC service." },
      { src: "/projects/rvas-graph-dependencies.png", alt: "RVAS graph query results showing four service dependency paths returned by Neo4j", caption: "Querying the service dependency graph", note: "The original Cypher query ran against the isolated Neo4j graph and returned these rows." },
      { src: "/projects/rvas-ai-alert-investigation.png", alt: "RVAS GraphRAG assistant showing an alert-specific question and generated answer with retrieved graph evidence", caption: "Asking why a specific alert was created", note: "The displayed question, model response, and evidence are recorded results from the real local SOC-to-Neo4j-to-Ollama workflow. The UI replays those exact recorded responses for capture." },
      { src: "/projects/rvas-ai-alert-answer.png", alt: "Focused RVAS generated answer explaining the multiple failed login alert and suggested checks", caption: "An answer grounded in the alert records", note: "Actual qwen3 local-model output from retrieved Neo4j rows. An interpretation still needs review against its supporting evidence." },
      { src: "/projects/rvas-ai-retrieval-evidence.png", alt: "RVAS retrieval details showing the selected query, investigation target, retrieval method, and structured graph evidence", caption: "Tracing the answer back to its retrieval", note: "Recorded retrieval metadata and evidence returned by the running local graph workflow." },
      { src: "/projects/rvas-ai-graph-nodes.png", alt: "RVAS retrieved graph nodes for alerts, events, services, threats, and controls", caption: "The entities connected to the investigation", note: "Nodes and relationships were derived from the actual returned Neo4j query rows in the isolated run." },
      { src: "/projects/rvas-ai-evidence-rows.png", alt: "RVAS evidence rows displayed with the query result fields that support the answer", caption: "Inspecting the records used by the assistant", note: "Actual recorded Neo4j query results shown through the application's evidence table." },
      { src: "/projects/rvas-ai-mitigation-controls.png", alt: "RVAS assistant answering a controls question using graph relationships between controls and threats", caption: "A different question: which controls apply?", note: "Recorded local-model response from the controls retrieval query. It is kept with the original graph evidence for review." },
      { src: "/projects/rvas-ai-mitigation-controls-detail.png", alt: "Focused RVAS AI answer describing controls linked to the graph threats", caption: "Reading the controls explanation", note: "Focused capture of the actual recorded local-model answer, with no authored replacement text." },
      { src: "/projects/rvas-ai-service-impact.png", alt: "RVAS assistant answering a gateway failure impact question using direct and indirect service dependency paths", caption: "A different question: what depends on the gateway?", note: "Recorded local-model answer from the dependency query, based on four Neo4j paths. This does not establish that an outage occurred." },
      { src: "/projects/rvas-ai-service-impact-detail.png", alt: "Focused RVAS AI answer explaining direct and indirect service dependencies and checks", caption: "Reading the service-impact explanation", note: "Focused capture of the original local-model response generated from the retrieved dependency rows." },
      { src: "/projects/rvas-sign-in.png", alt: "RVAS sign-in screen", caption: "Sign-in screen" },
    ],
  },
  {
    title: "Plant Disease Detection", shortTitle: "LeafLens",
    category: "Machine Learning · Computer Vision", group: "AI & Data",
    description: "A leaf-image classifier comparing CNN and transfer-learning models across 38 plant health and disease classes.",
    features: ["Compare a custom CNN, ResNet-18, and MobileNetV3 Small.", "Evaluate color, grayscale, and segmented image representations.", "Upload a leaf image, optionally choose a crop, and review the prediction.", "Collect confirmed crop and condition feedback for later supervised retraining."],
    technologies: ["Python", "PyTorch", "FastAPI", "React", "TypeScript", "Vite"],
    github: "https://github.com/Shakira2022/PlantDiseaseDetection", icon: Leaf,
    accent: "from-green-500/20 via-emerald-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/plant-disease-prediction.png", alt: "LeafLens runtime screen with an uploaded tomato leaf and an Early blight result", caption: "Leaf upload and condition prediction", note: "Runtime UI capture with a deterministic local demo API response; this is not a live model inference." },
      { src: "/projects/plant-crop-selector.png", alt: "LeafLens crop selector for limiting classification to supported conditions for a selected plant", caption: "Choose an optional crop filter", note: "Runtime capture of the crop selection flow." },
      { src: "/projects/plant-feedback-review.png", alt: "LeafLens feedback form asking the user to confirm a tomato and Early blight label", caption: "Review the predicted label before feedback" , note: "Runtime capture using a local demo prediction." },
      { src: "/projects/plant-feedback.png", alt: "LeafLens confirmation after a user saves a corrected crop and disease label", caption: "Submit confirmed feedback for later training", note: "Runtime capture using the local demo API; feedback is not persisted to a production service." },
      { src: "/projects/plant-training-saved-run.png", alt: "LeafLens fine-tuning screen showing the repository's saved feedback training run and results", caption: "Review the saved feedback fine-tuning run", note: "Runtime capture of saved training metadata found in the repository, not a newly run training session. The original dataset image files are absent from the checkout." },
      { src: "/projects/plant-training-learning-metrics.png", alt: "LeafLens saved training metrics, learning curves, and model checkpoint information", caption: "Inspect learning metrics and checkpoints", note: "Saved repository run metadata shown in the actual training UI; no new training was performed for this capture." },
      { src: "/projects/plant-training-data-selection.png", alt: "LeafLens PlantDoc dataset selection with training, validation, test, and class counts", caption: "Select an external PlantDoc dataset", note: "Runtime capture using synthetic local fixture counts because PlantDoc image files are absent from the repository checkout." },
      { src: "/projects/plant-training-progress.png", alt: "LeafLens fine-tuning screen showing batch progress and a selected PlantDoc image split", caption: "Monitor the fine-tuning workflow", note: "UI workflow demonstration driven by a local synthetic progress fixture; no PlantDoc images were available, so no model training occurred." },
      ...expandedScreens.LeafLens,
    ],
  },
  {
    title: "HelpLift Giving Platform", shortTitle: "HelpLift",
    category: "Community · Full Stack", group: "Web Apps",
    description: "A giving platform connecting community organisations with individuals and businesses offering goods, services, and support.",
    features: ["Let organisations share needs and givers browse opportunities to help.", "Provide separate dashboards for givers, organisations, and administrators.", "Include a gift library, organisation verification, and account recovery workflows.", "Offer an in-app assistant for navigating the giving platform."],
    technologies: ["Next.js", "React", "TypeScript", "Supabase", "Node.js", "Express"],
    github: "https://github.com/Shakira2022/HelpLift", icon: HeartPulse,
    accent: "from-rose-500/20 via-orange-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/helplift-giver-dashboard.png", alt: "HelpLift giver dashboard with saved needs, interests, completed support, and gift offerings", caption: "Giver dashboard", note: "Runtime capture after a local demo sign-in, using the repository's sample giving records." },
      { src: "/projects/helplift-giver-browse-needs.png", alt: "HelpLift giver browse-needs view with community support opportunities", caption: "Browse community needs", note: "Runtime capture using sample needs and a local demo session." },
      { src: "/projects/helplift-organization-dashboard.png", alt: "HelpLift organization dashboard for verified needs and giver coordination", caption: "Organization dashboard", note: "Runtime capture after a local demo sign-in, using sample organization records." },
      { src: "/projects/helplift-organization-needs.png", alt: "HelpLift organization needs management view", caption: "Manage organization needs", note: "Runtime capture using sample organization data and a local demo session." },
      { src: "/projects/helplift-admin-dashboard.png", alt: "HelpLift administrator dashboard for organization, needs, and gift approvals", caption: "Platform administration", note: "Runtime capture after a local demo sign-in, using sample moderation records." },
      { src: "/projects/helplift-admin-approvals.png", alt: "HelpLift organization approval workflow for platform administrators", caption: "Organization review workflow", note: "Runtime capture using sample approval records and a local demo session." },
      { src: "/projects/helplift-login.png", alt: "HelpLift user sign-in page", caption: "User sign-in" },
      { src: "/projects/helplift-home.png", alt: "HelpLift giving platform homepage describing verified organisations, open needs, and the Gift Library", caption: "Public giving platform" },
      ...expandedScreens.HelpLift,
    ],
  },
  {
    title: "LIVE Emergency Response Platform", shortTitle: "LIVE",
    releaseStatus: "production",
    bookable: true,
    category: "Civic Technology · Emergency Response", group: "Web Apps",
    description: "A role-based emergency response platform for submitting requests, coordinating responders, and reviewing operational activity.",
    features: ["Submit and track requests through role-specific response workspaces.", "Connect WebRTC call controls to the incident and response map.", "Offer eleven interface languages and six assistant answer languages.", "Support voice navigation, spoken status updates, and blind voice guidance.", "Adapt requester and responder tracking maps to phone screens."],
    technologies: ["Next.js", "TypeScript", "Supabase", "Tailwind CSS", "Leaflet", "Capacitor"],
    github: "https://github.com/Shakira2022/LIVE", icon: Smartphone,
    accent: "from-teal-500/20 via-cyan-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/live-assistant-answer-detail.png", alt: "LIVE assistant conversation with a question and a formatted response about following request status", caption: "A conversation inside the application", note: "A focused capture of the real assistant UI. The streamed response text is a deterministic local fixture, not output from a connected model." },
      { src: "/projects/live-settings-language.png", alt: "LIVE requester settings with appearance, language, and accessibility preferences", caption: "Language and accessibility preferences", note: "Running application with a synthetic requester account; the settings controls are the project's actual UI." },
      { src: "/projects/live-language-choices.png", alt: "LIVE language picker listing the supported interface languages", caption: "Choose the interface language", note: "Actual language picker in the running app, using a demonstration account." },
      { src: "/projects/live-assistant-welcome.png", alt: "LIVE assistant welcome view with suggested questions and chat controls", caption: "Starting a conversation with LIVE", note: "Actual welcome text and suggested questions from the running application." },
      { src: "/projects/live-assistant-answer.png", alt: "LIVE assistant answering a question alongside the application settings page", caption: "The assistant alongside the application", note: "Actual conversation UI with a deterministic local streamed response; no connected model inference." },
      { src: "/projects/live-assistant-language-support.png", alt: "LIVE assistant language support explanation listing six supported AI answer languages", caption: "Understanding the assistant's language support", note: "Actual language-support interface from the running application." },
      { src: "/projects/live-assistant-isizulu-detail.png", alt: "LIVE assistant with an isiZulu greeting, translated controls, and an isiZulu example answer", caption: "The conversation in isiZulu", note: "Translated greeting and controls come from the app. The answer is a local fixture used to demonstrate response rendering in isiZulu." },
      { src: "/projects/live-assistant-isizulu.png", alt: "LIVE settings and assistant interface after selecting isiZulu", caption: "Language settings reach the conversation", note: "Real local language selection and translated interface; the assistant answer uses a local fixture." },
      { src: "/projects/live-system-afrikaans.png", alt: "LIVE system settings after changing the interface language to Afrikaans", caption: "System settings after choosing Afrikaans", note: "Actual language selection and translated application labels, using a synthetic requester account." },
      { src: "/projects/live-assistant-afrikaans.png", alt: "LIVE assistant showing an Afrikaans question and reply beside the Afrikaans settings interface", caption: "An Afrikaans conversation in context", note: "The app provides the translated controls. The Afrikaans reply is authored demo text streamed through a local API adapter, not output from a connected model." },
      { src: "/projects/live-assistant-afrikaans-detail.png", alt: "Focused LIVE assistant panel with an Afrikaans reply about tracking a request", caption: "Reading the assistant reply in Afrikaans", note: "Focused capture of the actual assistant UI with an authored sample response; live translation quality was not tested." },
      { src: "/projects/live-blind-voice-settings.png", alt: "LIVE request settings with voice navigation, voice guidance, and blind voice guidance all enabled", caption: "Enabling voice and blind-accessibility settings", note: "The three real settings were enabled in the local app. Browser speech recognition and playback were simulated for the capture." },
      { src: "/projects/live-blind-voice-settings-detail.png", alt: "Focused view of the three LIVE voice settings and descriptions with their switches enabled", caption: "What each voice setting controls", note: "Focused capture of the actual enabled settings. Audio output and physical-microphone recognition were not tested." },
      { src: "/projects/live-voice-navigation.png", alt: "LIVE requester map with a voice-command navigation panel and numbered navigation choices", caption: "Opening navigation without pressing a button", note: "A synthetic Web Speech recognition result for Open navigation reached the app's real command handler and opened these choices; this is not a microphone test." },
      { src: "/projects/live-voice-navigation-detail.png", alt: "Focused LIVE voice-command panel showing navigation choices and the completed action", caption: "Recognised navigation and numbered choices", note: "Actual command panel after processing a simulated recognition result. The app's own navigation code performed the action." },
      { src: "/projects/live-voice-tracking.png", alt: "LIVE tracking route opened through a recognised Open tracking voice command, with the response map and request details", caption: "A voice command opens the tracking map", note: "The real command handler navigated to the tracking page after a simulated recognition result. Account, incident, responder positions, and route are synthetic fixtures." },
      { src: "/projects/live-voice-tracking-detail.png", alt: "Focused LIVE listening panel showing I heard Open tracking", caption: "The recognised tracking command", note: "Actual UI feedback for the simulated phrase Open tracking. This confirms command handling, not speech-recognition accuracy." },
      { src: "/projects/live-mobile-requester.png", alt: "LIVE requester home page in a narrow phone browser viewport", caption: "The requester experience on a phone", note: "Browser viewport capture at 390 by 844 pixels with a synthetic account; not a physical-device test." },
      { src: "/projects/live-phone-requester-map.png", alt: "Phone requester home view with an active request, response route, and assigned responder marker", caption: "Requester: the active response map on a phone", note: "Actual 430 by 932 browser layout using a synthetic account, incident, positions, and route. The map background is rendered by Leaflet." },
      { src: "/projects/live-phone-requester-tracking.png", alt: "Phone requester tracking view showing the responder, requester, route, and arrival information", caption: "Requester: following the response on a phone", note: "Opened through the real Open tracking control. Incident and route details are fixtures; no live responder was tracked." },
      { src: "/projects/live-phone-responder-mission.png", alt: "Phone responder mission view showing the route to the requester and mission controls", caption: "Responder: the mission and map on a phone", note: "Actual phone browser layout with a synthetic responder session, assignment, incident, and route." },
      { src: "/projects/live-phone-responder-tracking.png", alt: "Responder phone tracking screen with a full-screen route map, requester marker, and Call requester control", caption: "Responder: tracking the route to the requester", note: "Opened from the actual mission control. Position, route, and arrival status are demonstration fixtures; no physical device or live mission was tested." },
      { src: "/projects/live-dispatcher-operations.png", alt: "LIVE dispatcher workspace showing the active incident queue and response map", caption: "Dispatcher live operations", note: "Runtime capture using the repository's demo incident records; no live Supabase data." },
      { src: "/projects/live-requester-dashboard.png", alt: "LIVE requester dashboard showing an active medical emergency and response tracking", caption: "Requester active incident", note: "Runtime capture using the repository's demo incident records; no live Supabase data." },
      { src: "/projects/live-responder-mission.png", alt: "LIVE responder mission screen with the response route, incident details, and estimated arrival", caption: "Responder mission", note: "Runtime capture using the repository's demo incident records; no live Supabase data." },
      { src: "/projects/live-admin-dashboard.png", alt: "LIVE administrator dashboard with user, organisation, request, support, and report totals", caption: "Administrator overview", note: "Runtime capture using the repository's demo records; no live Supabase data." },
      { src: "/projects/live-auditor-overview.png", alt: "LIVE auditor overview with recent incidents and audit totals", caption: "Auditor incident review", note: "Runtime capture using the repository's demo incident and audit records; no live Supabase data." },
      { src: "/projects/live-auditor-security.png", alt: "LIVE auditor security logs with event filters and a read-only security event list", caption: "Auditor security events", note: "Runtime capture using the repository's demo audit records; no live Supabase data." },
      { src: "/projects/live-manager-analytics.png", alt: "LIVE manager analytics with incident volume, severity, and response metrics", caption: "Manager analytics", note: "Runtime capture using mock analytics based on the repository's demo incidents; no live Supabase data." },
      { src: "/projects/live-call-outgoing.png", alt: "LIVE requester dashboard while the app starts a call to the assigned responder", caption: "Requester starts a responder call", note: "Real app button and call overlay captured with synthetic API responses. Supabase signaling was not connected, so no realtime call was established." },
      { src: "/projects/live-call-outgoing-detail.png", alt: "Focused view of LIVE calling responder controls with mute and end-call actions", caption: "A closer look at the outgoing call controls", note: "Crop of the actual outgoing-call screenshot. Local API fixtures were used; no realtime audio connection was established." },
      { src: "/projects/live-call-incoming.png", alt: "LIVE incoming responder call overlay with accept and decline controls", caption: "Incoming responder call controls", note: "Call state is a local demo fixture rendered by the actual call UI; no realtime call was established." },
      { src: "/projects/live-call-connected.png", alt: "LIVE connected call overlay with mute and end-call controls over the active request map", caption: "Connected call controls and incident context", note: "Connected state is a local demo fixture rendered by the actual call UI; no peer connection or realtime audio call was established." },
      { src: "/projects/live-call-connected-detail.png", alt: "Focused view of LIVE connected call status, elapsed timer, mute, and end-call controls", caption: "The connected conversation controls", note: "Crop of the actual call overlay rendered with a local connected-state fixture; it is not evidence of a completed audio call." },
      { src: "/projects/live-dispatcher-call-track.png", alt: "LIVE dispatcher incoming call overlay showing the option to track the caller's location", caption: "Dispatcher caller tracking controls", note: "Call state and location response use synthetic fixtures; Supabase signaling was not connected." },
    ],
  },
  {
    title: "Phishing Email Detection", shortTitle: "Phishing Detection",
    category: "Machine Learning · Cybersecurity", group: "AI & Data",
    description: "An email classifier distinguishing phishing from legitimate messages, with held-out evaluation, a prediction API, and a desktop review tool.",
    features: ["Train a context-aware text classifier using word trigrams and email-structure signals.", "Track accuracy, precision, recall, F1, ROC-AUC, and log loss during training.", "Review a held-out email, prediction, probability, and correctness in the desktop app.", "Expose predictions through FastAPI and explain them with influential terms."],
    technologies: ["Python", "scikit-learn", "TF-IDF", "FastAPI", "Tkinter", "Matplotlib"],
    github: "https://github.com/Shakira2022/Phishing-Detection", icon: BrainCircuit,
    accent: "from-violet-500/20 via-fuchsia-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/phishing-training-metrics.png", alt: "Classifier training accuracy, precision, recall, F1, ROC-AUC, and loss metrics", caption: "Training metrics", note: "Saved model evaluation output from the repository, not a runtime UI screenshot." },
      { src: "/projects/phishing-confusion-matrix.png", alt: "Phishing email classifier confusion matrix", caption: "Held-out confusion matrix", note: "Saved model evaluation output from the repository, not a runtime UI screenshot." },
      { src: "/projects/phishing-roc-pr.png", alt: "ROC and precision-recall curves for the phishing email classifier", caption: "ROC and precision-recall curves", note: "Saved model evaluation output from the repository, not a runtime UI screenshot." },
      ...expandedScreens["Phishing Detection"],
    ],
  },
  {
    title: "Ncuva Machine Learning Game", shortTitle: "Ncuva",
    category: "Machine Learning · Game", group: "AI & Data",
    description: "A playable Ncuva strategy game with an AI opponent and a developer mode for exploring how its learning agent improves.",
    features: ["Play against the AI or challenge another player.", "Use developer mode to inspect Q-learning metrics and training activity.", "Compare difficulty levels and computer-controlled matches.", "Review Q-values, AI state, and learning logs while experimenting."],
    technologies: ["Next.js", "React", "TypeScript", "Q-learning", "Tailwind CSS"],
    github: "https://github.com/Shakira2022/Ncuva-MachineLearningGame", icon: Gamepad2,
    accent: "from-amber-500/20 via-orange-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/ncuva-home.png", alt: "Ncuva game landing page with Player vs AI, Developer Mode, and Two Player Mode", caption: "Ncuva game modes" },
      { src: "/projects/ncuva-game-board.png", alt: "Ncuva seed board before starting a game", caption: "Ncuva game board" },
      { src: "/projects/ncuva-developer-mode-select.png", alt: "Ncuva developer mode options for AI self-training and player-vs-computer training", caption: "Choose an AI training mode", note: "Runtime capture of the project UI." },
      { src: "/projects/ncuva-ai-training-setup.png", alt: "Ncuva AI self-training setup with board size and difficulty selection", caption: "Configure an AI self-training session", note: "Runtime capture of the project UI." },
      { src: "/projects/ncuva-ai-self-training.png", alt: "Ncuva computer-vs-computer match with AI intelligence, reward, and learned move details", caption: "Watch the AI learn during self-play", note: "Local self-play run in the project UI; the displayed reward and learned state were generated during this capture." },
      { src: "/projects/ncuva-ai-learning-dashboard.png", alt: "Ncuva learning dashboard showing Q-values and the training log for a learned move", caption: "Inspect Q-value updates and the training log", note: "Local self-play run in the project UI; the displayed Q-value update and reward were generated during this capture." },
      ...expandedScreens.Ncuva,
    ],
  },
  {
    title: "Student Records Microservices", shortTitle: "Student Records",
    category: "Education · Distributed Systems", group: "Systems & APIs",
    description: "A student academic records system with a web interface and separate backend services for authentication, records, student data, logging, and API routing.",
    features: ["Separate the backend into focused services behind an API gateway.", "Provide student and administrator dashboards.", "Support student management, academic records, and recent activity views.", "Use token-based authentication and request logging in backend services."],
    technologies: ["Node.js", "Express", "Microservices", "JWT", "Next.js", "TypeScript"],
    github: "https://github.com/Shakira2022/student-records-microservice", icon: Database,
    accent: "from-blue-500/20 via-indigo-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/student-records-student-dashboard.png", alt: "Student academic portal showing John Doe's module progress and current marks", caption: "Student dashboard", note: "Runtime capture using the frontend's bundled demo account and sample academic records." },
      { src: "/projects/student-records-student-results.png", alt: "Student results page with assessment, exam, final marks, and pass status by module", caption: "Student academic results", note: "Runtime capture using the frontend's bundled demo account and sample academic records." },
      { src: "/projects/student-records-admin-dashboard.png", alt: "Academic records administrator dashboard with student, module, and activity summaries", caption: "Administrator dashboard", note: "Runtime capture using the frontend's bundled demo account and sample academic records." },
      { src: "/projects/student-records-admin-students.png", alt: "Administrator student management table with study year, module count, and academic status", caption: "Student management", note: "Runtime capture using the frontend's bundled demo account and sample academic records." },
      { src: "/projects/student-records-admin-marks.png", alt: "Administrator academic marks table with module results and status filters", caption: "Marks management", note: "Runtime capture using the frontend's bundled demo account and sample academic records." },
      { src: "/projects/student-records-admin-activity.png", alt: "Administrator activity log showing successful, failed, and warning events", caption: "Activity and security logs", note: "Runtime capture using the frontend's bundled demo account and sample activity records." },
      { src: "/projects/student-records-entry.png", alt: "Student academic records portal sign-in page", caption: "Academic portal sign-in", note: "Runtime capture of the sign-in page." },
      ...expandedScreens["Student Records"],
    ],
  },
  {
    title: "UniLift Transportation System", shortTitle: "UniLift",
    category: "Education · Transport Operations", group: "Web Apps",
    description: "A North-West University transportation management system connecting students, drivers, and campus operations.",
    features: ["Let students request rides and manage travel schedules.", "Give drivers and administrators tools to manage requests and vehicles.", "Show ride status and estimated arrival information.", "Include vehicle allocation and operational reporting features."],
    technologies: ["Next.js", "React", "TypeScript", "Tailwind CSS", "Pusher", "Recharts"],
    github: "https://github.com/Shakira2022/uniliftsystem", icon: Bus,
    accent: "from-sky-500/20 via-blue-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/unilift-student-dashboard.png", alt: "UniLift student dashboard with active university ride and completed travel history", caption: "Student ride dashboard", note: "Runtime capture after a local demo sign-in, using synthetic ride and profile records." },
      { src: "/projects/unilift-student-request.png", alt: "UniLift student ride request form for campus pickup and destination", caption: "Request a campus ride", note: "Runtime capture using a local demo student account." },
      { src: "/projects/unilift-driver-dashboard.png", alt: "UniLift driver dashboard showing assigned rides, vehicle, and today's activity", caption: "Driver operations", note: "Runtime capture after a local demo sign-in, using synthetic ride and vehicle records." },
      { src: "/projects/unilift-driver-reports.png", alt: "UniLift driver trip reports and performance view", caption: "Driver trip reports", note: "Runtime capture using synthetic report data." },
      { src: "/projects/unilift-admin-dashboard.png", alt: "UniLift administrator dashboard with transportation system usage and ride charts", caption: "Transport administration overview", note: "Runtime capture using synthetic campus transport totals." },
      { src: "/projects/unilift-admin-vehicles.png", alt: "UniLift vehicle administration and campus fleet management view", caption: "Fleet management", note: "Runtime capture using synthetic vehicle records." },
      { src: "/projects/unilift-login.png", alt: "UniLift student sign-in page", caption: "Student sign-in" },
      { src: "/projects/unilift-home.png", alt: "UniLift transport portal for students, drivers, and campus administrators", caption: "Student and staff transport entry points" },
      ...expandedScreens.UniLift.filter((screen) => screen.src !== "/projects/unilift-home.png"),
    ],
  },
  {
    title: "ResHelp Residence Support", shortTitle: "ResHelp",
    category: "Student Services · Issue Tracking", group: "Web Apps",
    description: "A residence support portal for students to report maintenance issues and follow them through staff and manager workflows.",
    features: ["Let students submit and track residence issues.", "Give support staff tools to review and progress assigned requests.", "Provide managers with dashboards, issue views, and analytics.", "Support separate student, staff, and manager experiences."],
    technologies: ["Next.js", "React", "TypeScript", "Firebase", "Tailwind CSS"],
    github: "https://github.com/Shakira2022/reshelp", icon: Layers,
    accent: "from-orange-500/20 via-amber-500/10 to-slate-950",
    screenshots: [
      { src: "/projects/reshelp-student-dashboard.png", alt: "ResHelp student residence support dashboard with open and completed maintenance issues", caption: "Student issue tracking", note: "Runtime capture using a temporary mock identity and synthetic issue records; no Firebase or live API data." },
      { src: "/projects/reshelp-staff-dashboard.png", alt: "ResHelp staff dashboard with pending maintenance requests and assigned work", caption: "Support staff work queue", note: "Runtime capture using synthetic maintenance records and a temporary mock identity." },
      { src: "/projects/reshelp-staff-issues.png", alt: "ResHelp staff issue management list with status and priority details", caption: "Staff issue management", note: "Runtime capture using synthetic maintenance records." },
      { src: "/projects/reshelp-manager-dashboard.png", alt: "ResHelp residence manager dashboard with issue response metrics and trends", caption: "Manager operations dashboard", note: "Runtime capture using synthetic residence support analytics." },
      { src: "/projects/reshelp-manager-analytics.png", alt: "ResHelp manager detailed analytics for issue categories and response times", caption: "Support service analytics", note: "Runtime capture using synthetic analytics fixtures." },
      { src: "/projects/reshelp-sign-in.png", alt: "ResHelp user sign-in screen with student, staff, and residence manager roles", caption: "Role-based sign-in" },
      ...expandedScreens.ResHelp.filter((screen) => screen.src !== "/projects/reshelp-sign-in-workspace.png"),
    ],
  },
]

// Keep the longer walkthroughs in user-journey order as new captures are added.
const walkthroughOrder: Record<string, string[]> = {
  HelpLift: [
    "helplift-home", "helplift-platform-features", "helplift-assistant-verification",
    "helplift-login", "helplift-register", "helplift-giver-registration",
    "helplift-organization-registration", "helplift-recovery", "helplift-admin-login",
    "helplift-giver-dashboard", "helplift-giver-browse-needs", "helplift-giver-browse",
    "helplift-giver-saved", "helplift-giver-interests", "helplift-giver-contributions",
    "helplift-giver-gift-library", "helplift-organization-dashboard",
    "helplift-organization-needs", "helplift-admin-dashboard", "helplift-admin-approvals",
    "helplift-admin-organizations", "helplift-admin-users",
  ],
  UniLift: [
    "unilift-home", "unilift-login", "unilift-staff-login", "unilift-register",
    "unilift-recovery", "unilift-student-dashboard", "unilift-student-request",
    "unilift-student-return-route", "unilift-student-profile", "unilift-student-profile-edit",
    "unilift-driver-dashboard", "unilift-driver-profile", "unilift-driver-profile-edit",
    "unilift-driver-reports", "unilift-admin-dashboard", "unilift-admin-vehicles",
    "unilift-admin-requests", "unilift-admin-students", "unilift-admin-student-add-form",
    "unilift-admin-drivers", "unilift-admin-driver-add-form", "unilift-admin-reports",
  ],
  ResHelp: [
    "reshelp-sign-in", "reshelp-registration", "reshelp-student-registration",
    "reshelp-staff-registration", "reshelp-password-recovery",
    "reshelp-student-dashboard", "reshelp-student-report-form",
    "reshelp-staff-dashboard", "reshelp-staff-issues", "reshelp-staff-issues-list",
    "reshelp-manager-dashboard", "reshelp-manager-analytics", "reshelp-manager-issues-list",
    "reshelp-manager-issues-add-form", "reshelp-manager-students-list",
    "reshelp-manager-students-add-form", "reshelp-manager-staff-list",
    "reshelp-manager-staff-add-form",
  ],
}

for (const project of projects) {
  const sequence = walkthroughOrder[project.shortTitle]
  if (!sequence) continue
  const rank = (screen: Screenshot) => {
    const name = screen.src.split("/").pop()?.replace(/\.png$/, "") ?? ""
    const index = sequence.indexOf(name)
    return index < 0 ? Number.MAX_SAFE_INTEGER : index
  }
  project.screenshots.sort((left, right) => rank(left) - rank(right))
}

