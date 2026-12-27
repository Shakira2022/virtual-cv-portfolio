import { accomScreenStories } from "./accom-walkthrough"
import { expandedScreenStories } from "./project-screenshot-expansion"

export type ScreenStory = { paragraphs: string[]; focus?: string }

// Product descriptions. Detailed screenshot provenance is stored in docs.
export const screenStories: Record<string, ScreenStory> = {
  "accom-dashboard": { paragraphs: [
    "Accom brings the student's everyday workspace together: navigation for accommodation, applications, community activity, and conversations, with campus updates alongside the main content. The layout keeps frequently used destinations close while giving the current task enough room to read and act.",
    "The current application is still in development. Most features are available to explore in a scheduled test, including the student journey and the workspaces used by accommodation operators. The interface sits over separate services for messaging, maintenance, discovery, and AI support, rather than putting every responsibility in a single request handler."
  ] },
  "accom-discovery": { paragraphs: [
    "Accommodation discovery gives students a place to compare the information behind a possible home. Residence cards bring the location, price, images, and relevant details into the browsing flow. Opening a residence gives the student more context before deciding whether to apply or contact its operator.",
    "This part of the platform connects browsing with the next stages of student living. A residence can lead into an application, a conversation, or saved information to review later. The responsive interface supports that process on a desktop and on a phone, using the same application records."
  ] },
  "accom-applications": { paragraphs: [
    "The application workspace shows what the student has submitted and how each request is progressing. Counts and status filters separate pending work from offers that need a decision. The history keeps the residence and application state together so the student can follow several requests without losing track of them.",
    "An accepted application becomes an offer to review, rather than silently becoming the student's final choice. The visible controls let the student confirm a place or decline an offer. This connects the residence's decision with the student's response and makes the next action clear in the interface."
  ] },
  "accom-applications-phone": { paragraphs: [
    "The phone layout retains the same application states and decisions as the desktop workspace. Summary information, filters, and the application history are arranged within the narrower screen, while offer actions remain attached to the residence they affect.",
    "This is useful when a student needs to check an update or respond away from a computer. The task remains the same: find the relevant application, understand its status, and review the available next step. A scheduled session can include both desktop and phone browsing of this workflow."
  ] },
  "accom-maintenance": { paragraphs: [
    "The maintenance workspace organises residence issues by the state of the work. Categories and filters help the operator narrow a longer list to the reports that need attention. Each issue keeps its own context so responsibility and progress can be reviewed alongside the reported problem.",
    "Maintenance has a separate service behind the interface. That separation gives issue handling its own API and operating responsibility while keeping it connected to accommodation access and the current actor. The walkthrough shows how the resulting workflow is presented to the person managing the residence."
  ] },
  "accom-communities": { paragraphs: [
    "Community discovery gives students a way to find groups and conversations connected to campus life. The interface presents communities and their membership actions so the student can choose where to participate, rather than navigating an undifferentiated feed.",
    "Community activity sits alongside accommodation and application tasks within the wider student workspace. Access and membership still belong to the selected community; changing the current account or accommodation actor changes the context used to prepare the relevant workspace."
  ] },
  "accom-notifications": { paragraphs: [
    "The notification sheet brings updates into the current workspace without requiring the user to leave the task immediately. Each entry explains the update and provides a route back to the resource that needs attention, such as an application, a conversation, or community activity.",
    "A notification is useful when it connects the message with the action behind it. Accom carries that destination through to the relevant view, keeping the actor's context and access checks with the underlying resource. The sheet layout lets the user review updates and then continue with the selected task."
  ] },
  "accom-landing": { paragraphs: [
    "The public introduction explains Accom before a student enters the signed-in workspace. Accommodation previews and feature explanations introduce the platform's purpose, while the navigation provides a route into registration or sign-in.",
    "The portfolio presents the current work as an application in development. A visitor can request a test session to explore the working features and discuss the remaining development. The booking stays in the portfolio, and app access becomes available once the session is confirmed and the correct project is running."
  ] },
  "cipherlab-home": {
    "paragraphs": [
      "CipherLab brings several classical cipher exercises into one browser workspace. The landing screen lets a learner choose a method before entering its text and key, making the starting point clear without asking them to install a separate tool.",
      "The application runs its message transformations in the browser. This project explores how to present technical inputs and results in a usable interface; the portfolio screens show the learning experience and its controls."
    ]
  },
  "cipherlab-tested-encryption": {
    "paragraphs": [
      "This workspace shows the learner’s input, the chosen key, and the resulting text together. A learner can follow the operation from the form through to its output rather than switching between separate pages to understand the result.",
      "The example is a local demonstration of the application’s encryption interface. Its purpose here is to show how the product presents a technical workflow, including the relationship between the input, controls, and output."
    ]
  },
  "rvas-admin-dashboard": {
    "paragraphs": [
      "The administrator starts with an overview of accounts, visitor requests, and access activity. Putting these totals alongside service health helps an operator understand whether the residence is busy and whether the supporting services are available before opening a specific record.",
      "RVAS separates account, visitor, and access responsibilities into services behind a gateway. The interface gives the administrator one place to review those responsibilities while keeping each service focused on its part of the workflow."
    ]
  },
  "rvas-student-visitors": {
    "paragraphs": [
      "A student registers an expected visitor and returns to this list to check approval. The status on each entry distinguishes requests that still need attention from visits that have already been approved, so the student can prepare before their guest arrives.",
      "This is the first part of the residence access flow: a visit is recorded in advance, then security checks the visitor’s access details at entry."
    ]
  },
  "rvas-security-control": {
    "paragraphs": [
      "Security staff use this screen at the point of entry. They enter the visitor’s access details, review the outcome, and see recent access events alongside the form. This keeps the decision and its audit trail close together during a busy shift.",
      "Entry, exit, denied, and suspicious attempts are different events in the system. Recording the outcome gives administrators a history to review later and gives the monitoring component structured activity to work with."
    ]
  },
  "rvas-admin-users": {
    "paragraphs": [
      "User management gives an administrator a view of the accounts that participate in residence access. The account’s role matters because a student preparing a visit and a security officer checking entry need different tools and permissions.",
      "The account table makes role separation visible to the administrator. A student needs the tools for preparing a visit, while a security officer needs the access decision workflow; managing those roles keeps each person's responsibilities clear."
    ]
  },
  "rvas-access-events": {
    "paragraphs": [
      "The audit view collects the outcomes of access checks into a reviewable history. An operator can move from a single entry decision to a broader view of residence activity, including denied or suspicious attempts that may need follow-up.",
      "An access log is useful because it preserves the event after the person operating the gate has moved on."
    ]
  },
  "rvas-soc-console": {
    "paragraphs": [
      "The SOC view brings security events, alerts, and detection rules into one monitoring workspace. It extends the gate workflow into operational review: staff can inspect activity that deserves attention rather than relying only on the most recent access decision.",
      "The repository also includes a Neo4j knowledge graph and graph-grounded retrieval work. That part connects security information for investigation and questions about related events."
    ]
  },
  "rvas-sign-in": {
    "paragraphs": [
      "The sign-in screen is the shared entry point for residence users. After authentication, the user’s role determines the parts of the system they can reach, such as student visitor registration, security access control, or administration.",
      "This is deliberately a small part of the walkthrough. The following screens explain the working application after sign-in, where the role-specific responsibilities become visible."
    ]
  },
  "plant-disease-prediction": {
    "paragraphs": [
      "The user uploads a leaf photograph and requests a condition prediction. The image stays visible beside the result, with the predicted crop, condition, confidence, and alternative matches together. An optional crop selection can restrict the set of conditions considered for that crop.",
      "The project compares CNN and transfer-learning approaches in PyTorch and exposes the selected model through a FastAPI application."
    ]
  },
  "plant-crop-selector": {
    "paragraphs": [
      "The crop selector lets the user tell the application which plant they photographed. That selection narrows the disease labels considered during prediction, which makes the scope of the classification clearer when the crop is already known.",
      "A selected crop is user-provided context. It does not mean the model has independently verified the plant type. The user can also skip this step and classify across the supported classes, then review the result before submitting feedback."
    ]
  },
  "plant-feedback-review": {
    "paragraphs": [
      "After seeing a result, the user can review both the crop and the condition. This confirmation step matters because a prediction should not automatically become a training label: an incorrect guess would otherwise feed the same mistake back into the model.",
      "The review form lets the user confirm or correct the label before saving. It is the connection between the prediction experience and the supervised feedback workflow shown in the training screens."
    ]
  },
  "plant-feedback": {
    "paragraphs": [
      "This is the confirmation after a label has been submitted. The user has finished reviewing the image and its crop and condition, so the interface acknowledges that feedback rather than silently returning to the upload form.",
      "The full workflow connects an uploaded image to a prediction, a reviewed label, and a later supervised training session. Training controls and evaluation views help the user distinguish the input data, saved checkpoints, and measurements used to review the model."
    ]
  },
  "plant-training-saved-run": {
    "paragraphs": [
      "The training page brings the selected dataset, available image counts, epoch controls, and checkpoint state into the same workspace. A user can see what will be used for fine-tuning and review whether a previous session completed before starting another run.",
      "The completed results here come from training metadata already saved in the repository. The page distinguishes the original held-out evaluation from the feedback fit, because matching images used in training is a different measurement from performance on unseen images."
    ]
  },
  "plant-training-learning-metrics": {
    "paragraphs": [
      "The learning view expands the training session into loss, accuracy, validation confidence, and macro F1. Looking at these measurements together helps explain what the training process is doing instead of presenting a progress percentage as evidence that the model improved.",
      "The labels also explain that this is supervised learning: the model uses labelled images and a loss function, rather than a game-style reward signal."
    ]
  },
  "plant-training-data-selection": {
    "paragraphs": [
      "The dataset selector switches the fine-tuning source to the PlantDoc field-image dataset. Training, validation, and test counts are shown separately so the user can understand the split before a session starts.",
      "The workflow keeps held-out evaluation images separate from images used to update the model."
    ]
  },
  "plant-training-progress": {
    "paragraphs": [
      "Once training starts, the page shows the active epoch, batch progress, loss, and completed checkpoints. The stop control is part of the same screen, giving the user an explicit way to interrupt the workflow and understand what has already been saved.",
      "The saved-run and learning-metrics screens in this walkthrough show the historical measurements that were available in the repository."
    ]
  },
  "live-dispatcher-operations": {
    "paragraphs": [
      "The dispatcher works with an incident queue and response map in the same view. This keeps location and operational state close to the assignment decision, so an incident can be reviewed in the context of the people responding to it.",
      "LIVE gives requesters, responders, dispatchers, managers, administrators, and auditors different responsibilities. The dispatcher is the coordination point between a submitted request and the response team; the other screens follow that same incident from different roles."
    ]
  },
  "live-requester-dashboard": {
    "paragraphs": [
      "The requester sees the active emergency, its current status, the assigned responder, and an arrival estimate beside the map. The goal is to answer the questions a person waiting for help is likely to have: has someone been assigned, where are they, and what happens next?",
      "From here the requester can open tracking, contact the responder, or use the assistant to understand the application. These tools stay attached to the incident context rather than requiring the user to search for a separate contact or conversation."
    ]
  },
  "live-responder-mission": {
    "paragraphs": [
      "The responder’s view concentrates on the assigned mission. It brings the route, incident details, and estimated arrival together so the response team can work from the same operational context while travelling to the requester.",
      "This is the other side of the requester’s tracking screen. Status changes made during the response are meaningful to both roles: the responder manages their mission while the requester follows its progress."
    ]
  },
  "live-admin-dashboard": {
    "paragraphs": [
      "The administrator reviews platform activity across users, organisations, requests, support, and reports. This is a management view of the service, distinct from the immediate dispatch work taking place on the response map.",
      "Role separation is an important part of this project. Administrative oversight, incident coordination, and audit review are presented through different workspaces so each user can focus on their responsibilities."
    ]
  },
  "live-auditor-overview": {
    "paragraphs": [
      "The auditor reviews incidents and recent activity after or during operations. The overview provides a starting point for checking what happened across the service, without mixing the review role with the controls used to dispatch a response.",
      "This screen demonstrates how the application supports accountability alongside its immediate response tools."
    ]
  },
  "live-auditor-security": {
    "paragraphs": [
      "Security event filters and a read-only log help the auditor narrow an investigation to relevant activity. The information is arranged as a history to inspect, rather than a screen for changing the incident itself.",
      "The audit workspace complements authentication and role-based access: controlling who can perform an action and recording activity for later review are separate responsibilities. Keeping events in a searchable history gives the reviewer a route back to the activity behind an investigation."
    ]
  },
  "live-manager-analytics": {
    "paragraphs": [
      "The manager’s analytics view moves from individual requests to patterns across incidents. Volume, severity, and response measurements help describe how the service is operating over time and where a manager may need a closer look.",
      "Charts are useful here because they summarise operational records into a view that can be compared."
    ]
  },
  "live-call-outgoing": {
    "paragraphs": [
      "The requester starts the conversation from “Call responder” on the active incident. The call controls appear while the map and request remain visible, so speaking to the assigned responder does not remove the location and status information the requester is following.",
      "The application creates a call record, asks for microphone access, and uses WebRTC peer connections with Supabase signaling to negotiate the session. A ringing state is different from an established audio connection: the other participant must accept and the peers must finish exchanging their connection information.",
      "The outgoing state gives the requester feedback while the conversation is being set up. Mute and end-call controls stay available alongside the incident so the person can manage the communication without losing the map and request context."
    ]
  },
  "live-call-incoming": {
    "paragraphs": [
      "An incoming call presents the caller and a clear accept-or-decline decision. The requester can decide whether to join while retaining the incident screen underneath, which connects the conversation to the emergency they are already tracking.",
      "Accepting is the point at which the receiver joins the call setup. Microphone permission and peer negotiation are still required for audio to flow."
    ]
  },
  "live-call-connected": {
    "paragraphs": [
      "The connected-call interface keeps mute, elapsed time, and end-call controls available over the response map. Mute changes the participant’s microphone state; ending the call closes the communication session while the incident itself remains available on screen.",
      "LIVE’s call implementation uses WebRTC for audio and Supabase channels for signaling."
    ]
  },
  "live-dispatcher-call-track": {
    "paragraphs": [
      "The dispatcher’s call controls include a route into caller tracking. That connects a conversation to the person’s location, helping the operator keep the discussion and the response map together instead of treating a call as an isolated event.",
      "The request remains the shared context across the application. A requester follows the response, a responder manages the mission, and a dispatcher coordinates the work; maps, conversations, and status information support those different responsibilities."
    ]
  },
  "live-settings-language": {
    "paragraphs": [
      "LIVE lets a requester change their language from the settings page. The preference belongs to the signed-in account and updates the interface, so navigation and request controls can be presented in a language the person is more comfortable using.",
      "The interface offers eleven language choices. The assistant has a narrower answer-translation scope: English plus Afrikaans, isiZulu, isiXhosa, Sesotho, and Setswana. Other interface languages currently fall back to English for AI answers, which is an important distinction when describing multilingual support."
    ]
  },
  "live-language-choices": {
    "paragraphs": [
      "The language picker makes the available choices explicit and marks the current selection. Selecting an option updates the account’s local preference and notifies the application so the surrounding UI can refresh without signing the user out.",
      "The application handles the selection through its account preference and translation code. The chosen language is available to the surrounding interface and the assistant, so a person can continue navigating after making the change."
    ]
  },
  "live-assistant-welcome": {
    "paragraphs": [
      "The LIVE assistant opens inside the application with starting questions about requesting help, tracking a response, and understanding status updates. Suggestions give a person an immediate way to begin instead of requiring them to invent a question while navigating an unfamiliar service.",
      "The assistant combines conversation history with request context when available. Its purpose is to explain and guide; the interface keeps that distinct from the actions taken by a dispatcher or responder. This screen shows the project’s actual assistant entry view."
    ]
  },
  "live-assistant-answer": {
    "paragraphs": [
      "This view follows a question through to a readable assistant response. The conversation remains visible beside the application’s context, and the user can continue with a follow-up, start a new chat, or revisit chat history.",
      "The project accepts a streamed response from its AI endpoint and renders it as the answer arrives."
    ]
  },
  "live-assistant-language-support": {
    "paragraphs": [
      "The assistant’s language help names the languages its answer-translation workflow supports and provides example questions. It gives the user a clearer idea of what they can ask and what language support applies specifically to AI answers.",
      "The application distinguishes eleven interface language settings from the six languages supported for assistant answers. Showing that distinction in the product helps avoid promising the same translation coverage in every part of the system."
    ]
  },
  "live-assistant-isizulu": {
    "paragraphs": [
      "After switching to isiZulu, the assistant’s greeting, suggested questions, and controls use the selected interface language.",
      "The request remains the shared context across the application. A requester follows the response, a responder manages the mission, and a dispatcher coordinates the work; maps, conversations, and status information support those different responsibilities."
    ]
  },
  "live-system-afrikaans": {
    "paragraphs": [
      "This is the system-settings page after the requester selected Afrikaans from the language picker. The selected value and surrounding translated labels show the result of the change, rather than only showing that a language menu exists. The preference belongs to the account and is available when the user moves to another part of LIVE.",
      "Changing the interface language also provides context to the assistant. LIVE distinguishes interface translation from assistant answer translation: the UI offers eleven language choices, while assistant answers target English, Afrikaans, isiZulu, isiXhosa, Sesotho, or Setswana."
    ]
  },
  "live-assistant-afrikaans": {
    "paragraphs": [
      "The requester asks in Afrikaans how to follow a request and understand its status. The assistant panel carries the same language into its heading, starting questions, and conversation controls, and the reply explains the tracking workflow in Afrikaans. English status labels are preserved in the answer so the explanation can be matched to the labels the application uses.",
      "The conversation remains inside the LIVE interface. The user can read the answer, continue with another question, start a new chat, or return to the underlying screen."
    ]
  },
  "live-blind-voice-settings": {
    "paragraphs": [
      "The requester has enabled three separate controls in Request settings. Voice navigation lets recognised commands move through the application. Voice guidance requests spoken status, distance, and arrival information on request and tracking screens. Blind voice guidance adds spoken page instructions, notifications, and request or call updates for someone who relies on audio rather than reading the screen.",
      "Keeping these controls separate lets the person choose the kind of assistance they need. Someone may want arrival updates read aloud while continuing to use touch; another person may need both speech input and spoken guidance to use the flow without pressing controls. The switches shown here are the actual settings in the running application, with all three enabled.",
      "The app did request spoken guidance and process commands, but these images do not establish physical-microphone accuracy, audible playback quality, or suitability for every blind user. The next screens show the resulting navigation actions in the actual UI."
    ]
  },
  "live-voice-navigation": {
    "paragraphs": [
      "The phrase “Open navigation” has reached LIVE's command controller and opened the navigation choices over the requester’s map. The panel reports the completed action, presents named destinations, and numbers the available choices. A person can refer to a destination by name or work through the choices with commands such as “next option” and “select”.",
      "This is the hands-free path through the same application, rather than a different screen pretending to represent blindness. The current incident stays visible while the voice interaction is acknowledged. Numbered controls and a focus outline also provide visible feedback for people who combine speech with limited vision or other ways of using the interface.",
      "The application interpreted that result and opened the navigation panel itself; the action was not triggered by clicking the destination. This checks the command-to-interface flow while leaving actual microphone and speech-recognition performance untested."
    ]
  },
  "live-voice-tracking": {
    "paragraphs": [
      "The requester then uses “Open tracking”. LIVE recognises the phrase, finds the active request, and moves from the home view to that request's tracking route. The listening panel shows the recognised phrase, while the map, location, current status, and response information are visible underneath it.",
      "This illustrates why voice navigation needs to connect to the real application state. Opening an arbitrary map would not be enough: the command needs the active request's identifier and the response assigned to it. Here the handler navigated to that specific request without a click on the tracking control."
    ]
  },
  "live-phone-requester-map": {
    "paragraphs": [
      "The requester’s phone view keeps the active request attached to a map showing both the requester and assigned responder. The response route and arrival information remain available in the narrow layout, with the main destinations arranged as a bottom navigation bar for touch use.",
      "This is the browser application at a phone-sized viewport, not a scaled image of its desktop dashboard."
    ]
  },
  "live-phone-requester-tracking": {
    "paragraphs": [
      "After selecting Open tracking, the requester gets a closer view of the active response. The map marks their location and the responder, with the route between them. The lower panel keeps the assigned responder and arrival state visible while the user follows progress.",
      "The phone layout devotes most of its space to the map rather than keeping the full desktop information column beside it. This helps the requester follow the response on a small screen."
    ]
  },
  "live-phone-responder-mission": {
    "paragraphs": [
      "The responder sees the other side of that incident on their phone. Their mission view shows the route toward the requester alongside the operational controls for the current assignment. Opening tracking and calling the requester are available from the same context, so the team does not need to leave the mission to find those actions.",
      "The roles have different jobs even though they share the same incident. The requester follows the response; the responder travels to the request and progresses their assignment as each operational step occurs."
    ]
  },
  "live-phone-responder-tracking": {
    "paragraphs": [
      "The responder’s tracking control opens an immersive map on the phone. Their position is labelled “You”, the destination is marked as the request location, and a route connects the two. A compact arrival-state label and a return control sit above the map, while Call requester remains available at the bottom.",
      "This view prioritises the journey toward the person requesting help. It differs from the requester’s tracking view, which focuses on the approaching response."
    ]
  },
  "live-mobile-requester": {
    "paragraphs": [
      "The requester experience adapts to a narrow phone viewport. The navigation and incident information are arranged for touch, while the user can still reach tracking and the assistant from the same application.",
      "The responsive browser interface makes the same workflow available on a phone. A scheduled test session can expose a running app through a temporary HTTPS link so a visitor can try that experience on their own device."
    ]
  },
  "helplift-giver-dashboard": {
    "paragraphs": [
      "The giver’s dashboard brings their interests, saved needs, completed support, and gift offerings into one place. It helps someone return to a contribution they have already started rather than browsing the entire platform again.",
      "HelpLift connects the person offering help with an organisation describing a need. The dashboard represents that ongoing relationship, while the browse screen provides the starting point for discovering another opportunity to contribute."
    ]
  },
  "helplift-giver-browse-needs": {
    "paragraphs": [
      "The browse view lets a giver discover community needs before deciding where they can help. Descriptions give context to each opportunity so the choice can be based on the kind of support the giver can actually offer.",
      "This connects discovery to the giver dashboard: an organisation publishes a need, a giver reviews it, and their interest becomes part of the giving workflow."
    ]
  },
  "helplift-organization-dashboard": {
    "paragraphs": [
      "The organisation dashboard provides the other side of the giving workflow. Staff can review their published needs and coordinate the interest those needs receive, keeping the organisation’s work in its own role-specific space.",
      "Separating organisations from givers is useful because their actions differ. One describes and manages requests for support; the other discovers opportunities and offers a contribution. The shared platform connects the two."
    ]
  },
  "helplift-organization-needs": {
    "paragraphs": [
      "An organisation uses the needs view to manage what it is asking the community to provide. Keeping those requests in a dedicated list makes it easier to return to an existing need and understand which items still require attention.",
      "Those records become the opportunities a giver sees when browsing."
    ]
  },
  "helplift-admin-dashboard": {
    "paragraphs": [
      "The administrator oversees organisations, needs, and gift approvals across HelpLift. That broader view supports the platform’s review responsibilities while organisations and givers continue working in their own dashboards.",
      "The administration workflow is part of making a giving platform understandable and accountable. It gives a reviewer a place to check material submitted to the service before it becomes part of the community experience."
    ]
  },
  "helplift-admin-approvals": {
    "paragraphs": [
      "The approval screen concentrates on organisation review. An administrator can inspect the entries waiting for attention and follow a consistent review workflow instead of handling verification through an unrelated communication channel.",
      "Organisation verification supports the relationship between a giver and the group requesting help."
    ]
  },
  "helplift-login": {
    "paragraphs": [
      "Sign-in gives a returning user access to the appropriate HelpLift workspace. Givers, organisations, and administrators share the platform but need different views once their identity and role are known.",
      "The rest of this walkthrough follows those authenticated views. It shows how the same service connects giving, publishing needs, and reviewing platform activity through separate responsibilities."
    ]
  },
  "helplift-home": {
    "paragraphs": [
      "The public page introduces HelpLift before a visitor creates or opens an account. It explains the relationship between community organisations and people offering help, including open needs and the Gift Library.",
      "This public entry point matters because the visitor first needs to understand how they can participate. The authenticated dashboards then turn that introduction into a practical workflow for each role."
    ]
  },
  "phishing-training-metrics": {
    "paragraphs": [
      "The training chart tracks accuracy, precision, recall, F1, ROC-AUC, and loss. These measurements describe different aspects of the email classifier: a useful phishing detector needs more context than a single percentage labelled accuracy.",
      "The project uses text features, including word trigrams and email-structure signals, to distinguish phishing from legitimate messages. This figure is a saved evaluation artifact from the repository, so it documents a recorded experiment rather than a model run started from this portfolio."
    ]
  },
  "phishing-confusion-matrix": {
    "paragraphs": [
      "The confusion matrix shows where the classifier’s decisions were correct and where it confused the two classes. It makes false alarms and missed phishing messages visible as separate outcomes rather than hiding them inside a combined score.",
      "That distinction matters for an email review tool: a legitimate message incorrectly flagged as phishing creates a different problem from a phishing message allowed through. This saved figure presents the held-out evaluation included with the project."
    ]
  },
  "phishing-roc-pr": {
    "paragraphs": [
      "The ROC and precision-recall curves explore how classification behavior changes with the decision threshold. They help describe the relationship between identifying more phishing messages and the cost of raising additional false alarms.",
      "These plots complement the confusion matrix and training metrics. Together they show how the model was evaluated before its predictions are exposed through the API or reviewed in the desktop interface."
    ]
  },
  "ncuva-home": {
    "paragraphs": [
      "Ncuva starts with a choice between playing the AI, sharing a two-player match, and opening developer mode. The entry screen gives an ordinary player a direct route into a game while keeping the learning tools available for closer inspection.",
      "The project brings a traditional seed-board strategy game together with a learning agent. The walkthrough follows both sides: the playable board and the developer tools that expose the agent’s reward and Q-value updates."
    ]
  },
  "ncuva-game-board": {
    "paragraphs": [
      "The board lays out each player’s pits and seeds before play. A player chooses a move on their side, and the resulting distribution changes the state the next player or AI agent must respond to.",
      "The visual state is also the context for the learning workflow. Developer mode makes the agent’s decisions more inspectable while preserving the same game the user is playing."
    ]
  },
  "ncuva-developer-mode-select": {
    "paragraphs": [
      "Developer mode lets the user choose how to observe training. A computer-controlled match can demonstrate self-play, while a player-versus-computer session exposes learning activity alongside human input.",
      "This is a useful boundary in the application: the normal game remains approachable, and the technical controls are available to a person who wants to understand what the AI is doing during play."
    ]
  },
  "ncuva-ai-training-setup": {
    "paragraphs": [
      "The setup screen chooses the board size and timer difficulty before self-play begins. These controls establish the environment the two computer-controlled sides will play in, rather than changing the session halfway through a move.",
      "Starting the session moves from configuration to the running board. The following screens show an actual local self-play move and the reward and Q-value update generated during that session."
    ]
  },
  "ncuva-ai-self-training": {
    "paragraphs": [
      "During self-play, the application updates the board while exposing the agent’s current learning activity. Scores, turn state, and the last reward let the observer connect a move in the game to the feedback the agent receives.",
      "The learned state and reward shown on the screen were generated while the computer-controlled match was running."
    ]
  },
  "ncuva-ai-learning-dashboard": {
    "paragraphs": [
      "The learning dashboard shows a state-action pair, its previous and updated Q-value, and the training log. This makes a learning step concrete: the observer can see which action was updated and the feedback associated with it.",
      "The performance and reward charts give the same session a view over experience."
    ]
  },
  "student-records-student-dashboard": {
    "paragraphs": [
      "A student starts with their module progress and current academic marks. The dashboard brings the records relevant to that student together so they can understand their position before opening the detailed results view.",
      "The project separates authentication, records, student information, logging, and API routing into services. The student-facing page is one way those backend responsibilities become a single usable product."
    ]
  },
  "student-records-student-results": {
    "paragraphs": [
      "The results page breaks a module outcome down into assessment, exam, and final marks, with a pass status beside each record. This lets a student understand the components of a result rather than seeing only a total.",
      "It illustrates how the portal presents a student’s results while keeping the explanation separate from any claim about a real academic transcript."
    ]
  },
  "student-records-admin-dashboard": {
    "paragraphs": [
      "The administrator sees the academic system across students, modules, and recent activity. Their starting point is the operation of the records service rather than the personal module summary shown to a student.",
      "That division follows the project’s roles: a student reviews their own record, while the administrator manages the information and activity supporting many students."
    ]
  },
  "student-records-admin-students": {
    "paragraphs": [
      "Student management gives the administrator a list of students with study year, module counts, and academic status. The table is designed for comparing records and locating the person whose academic information needs attention.",
      "The interface sits above services with separate responsibilities, routed through an API gateway. This screen explains the administrative use of that data, rather than exposing backend services directly to the person managing records."
    ]
  },
  "student-records-admin-marks": {
    "paragraphs": [
      "The marks view presents academic outcomes by module and makes status filters available for review. An administrator can inspect the underlying records in a broader context than the individual student results page.",
      "This is a different responsibility from a student checking progress. Presenting each role with the appropriate view is part of how the application joins the web interface to its authentication and academic-record services."
    ]
  },
  "student-records-admin-activity": {
    "paragraphs": [
      "The activity log records successful operations, failures, and warnings in one reviewable history. It gives an administrator context when checking what happened in the academic portal and whether an operation needs further investigation.",
      "Logging is one of the backend responsibilities separated in this project. Bringing those events into the administrator interface makes that service useful to a person operating the application, not only to a developer inspecting server output."
    ]
  },
  "student-records-entry": {
    "paragraphs": [
      "The sign-in page is the common entry to the academic portal. After authentication, the application directs students and administrators into different views of academic records.",
      "Student and administrator views present the same academic workflow at different levels. Authentication, student information, academic records, logging, and API routing are separated in the backend and connected through the portal."
    ]
  },
  "unilift-student-dashboard": {
    "paragraphs": [
      "A student can see the current campus ride alongside their travel history. The active journey has a different purpose from completed trips, so the dashboard makes the immediate travel state visible before the student starts another request.",
      "UniLift connects student requests with driver and administrator tools."
    ]
  },
  "unilift-student-request": {
    "paragraphs": [
      "The ride request form collects a pickup and destination for a campus journey. This turns an intention to travel into a structured request that the transport workflow can manage.",
      "The next step happens on the staff side, where drivers and administrators organise journeys and vehicles. Pickup and destination details give that team the context for the requested trip, while the student can return to the dashboard to follow its status."
    ]
  },
  "unilift-driver-dashboard": {
    "paragraphs": [
      "The driver’s workspace brings assigned rides, vehicle information, and the day’s activity together. It presents the operational work of completing journeys rather than the student’s view of waiting for a pickup.",
      "A shared ride record needs to be useful to both roles. Students need status and arrival information, while drivers need a clear picture of the work assigned to them. This screen demonstrates that second responsibility."
    ]
  },
  "unilift-driver-reports": {
    "paragraphs": [
      "Trip reports let a driver review completed work and performance information after a journey. This gives transport activity a history, rather than losing it when the active ride leaves the main dashboard.",
      "The view complements the live work queue by presenting past trips for review."
    ]
  },
  "unilift-admin-dashboard": {
    "paragraphs": [
      "Transport administration summarises system use and ride activity across the service. A campus operator can look beyond one request to understand how the transport system is being used.",
      "This project separates the student, driver, and administrator experiences around a shared journey workflow."
    ]
  },
  "unilift-admin-vehicles": {
    "paragraphs": [
      "Fleet management gives the administrator a place to review the campus vehicles supporting rides. Keeping fleet information in the transport application connects available capacity to the journeys being organised.",
      "Vehicle administration and a driver’s assigned ride are related but distinct tasks."
    ]
  },
  "unilift-login": {
    "paragraphs": [
      "The transport sign-in page opens access to the student service. Authentication lets the application associate a ride request and travel history with the person using the portal.",
      "The rest of the walkthrough shows what happens after entry, including student ride requests, driver operations, and fleet administration. The application therefore has a fuller workflow than a public landing page alone can show."
    ]
  },
  "unilift-home": {
    "paragraphs": [
      "The public transport portal introduces the entry points for students, drivers, and campus administrators. It helps a visitor recognise which part of the service matches their responsibility before they sign in.",
      "Those entry points lead into different views of the same transport process. The screenshots in this walkthrough follow that process from a student requesting travel through to driver and fleet operations."
    ]
  },
  "reshelp-student-dashboard": {
    "paragraphs": [
      "A student uses ResHelp to follow residence maintenance issues after reporting them. The dashboard distinguishes open work from completed issues, helping the student see whether their request is still moving through the support process.",
      "The project connects a student’s report to staff and manager workflows."
    ]
  },
  "reshelp-staff-dashboard": {
    "paragraphs": [
      "Support staff start with the work assigned to them and the maintenance requests still waiting for attention. Their dashboard turns student reports into an operational queue rather than presenting every user with the same overview.",
      "Progress on this side is the information the student later follows on their issue. The shared workflow is the main product idea: a report should remain traceable as responsibility passes from the resident to the support team."
    ]
  },
  "reshelp-staff-issues": {
    "paragraphs": [
      "The staff issue list makes status and priority visible across maintenance requests. It gives the team a view for reviewing and progressing work, with enough context to distinguish an urgent item from routine maintenance.",
      "This screen builds on the staff dashboard by presenting the individual records behind its totals."
    ]
  },
  "reshelp-manager-dashboard": {
    "paragraphs": [
      "The residence manager reviews response measurements and trends across the support service. Their view describes how the operation is performing, while staff focus on individual jobs and students follow their own reports.",
      "The role separation supports the whole maintenance process. It lets each person see information appropriate to their responsibility without requiring them to work from a single overloaded dashboard."
    ]
  },
  "reshelp-manager-analytics": {
    "paragraphs": [
      "Detailed analytics group maintenance work into categories and response measurements. A manager can use that view to identify where the support service deserves closer attention and then return to the underlying issues for context.",
      "The shared maintenance request connects the student reporting an issue with staff progressing the work and a manager reviewing the service. Status and history keep the report traceable as responsibility changes."
    ]
  },
  "reshelp-sign-in": {
    "paragraphs": [
      "The role-based entry screen introduces the student, support staff, and residence manager experiences. Each role is responsible for a different stage of the same maintenance request.",
      "After entry, the walkthrough follows those stages: reporting and tracking from the student side, working through issues as staff, and reviewing the service as a manager."
    ]
  }
}

export function getScreenStory(src: string) {
  const name = src.split("/").pop()!.replace(/\.png$/, "")
  return accomScreenStories[name] ?? screenStories[name] ?? screenStories[name.replace(/-detail$/, "")]
}

Object.assign(screenStories, {
  "rvas-soc-overview": {
    paragraphs: [
      "The SOC console brings security monitoring into the residence access workflow. Events from the application services are collected in one place, detection rules evaluate those events, and the resulting alerts identify activity that deserves an operator's attention. The summary shows the record totals, the available rules, and the current storage source.",
      "This view connects the operational application to its backend architecture. The services produce the records, the SOC service applies the detection logic, and Neo4j stores the relationships used later in an investigation. An operator can move from the overview into an alert or ask a question without leaving the console."
    ]
  },
  "rvas-soc-alerts": {
    paragraphs: [
      "The alert list turns repeated security events into a queue for investigation. Each row names the rule that fired and shows its severity, affected service, status, and recommended response. Here, repeated failed logins and denied access attempts have produced alerts through the running detection engine.",
      "The failed-login rule groups attempts within its time window, rather than treating every rejected password as a separate incident. The operator can inspect the alert and use its identifier in a question to retrieve the linked events. An alert signals a condition to investigate; its severity alone does not establish that an account was compromised."
    ]
  },
  "rvas-detection-rules": {
    paragraphs: [
      "The rule catalogue makes the detection logic visible to the person reviewing an alert. It describes the event types each rule observes, the condition that triggers it, the resulting severity, and a recommended response. The operator can check the reason behind an alert before deciding what action is appropriate.",
      "RVAS exposes eleven rules through the SOC service. They cover different patterns across authentication, permissions, visitor activity, and application operations. Keeping the catalogue beside the alerts helps connect a human-readable warning to the backend conditions that produced it."
    ]
  },
  "rvas-graph-dependencies": {
    paragraphs: [
      "The service dependency query follows relationships outward from the API gateway. Its results include direct paths to the user, visitor, and access services, together with an indirect path through the access service to the visitor service. These are returned graph paths, rather than a diagram assembled separately for the interface.",
      "An operator can use those paths to reason about the reach of a service problem and decide which health checks to inspect next. A dependency explains a possible route of impact; it does not prove that a service is currently unavailable. The same query also supplies the assistant when a question asks about gateway failure or downstream impact."
    ]
  },
  "rvas-ai-alert-investigation": {
    paragraphs: [
      "The investigation begins with a specific question: why was this alert created, and what should be checked next? Including the alert identifier lets the retrieval step target its linked records. The assistant receives that evidence from Neo4j before the local model constructs its explanation.",
      "The panel keeps the question, generated answer, and retrieval details together. An operator can read the summary and then inspect the records behind it, following the path from an alert to its source events. This makes the assistant part of the investigation workflow rather than a separate chat window with no connection to the application."
    ]
  },
  "rvas-ai-alert-answer": {
    paragraphs: [
      "This focused view makes the generated explanation readable. The question targets the multiple failed-login alert, and the answer describes the repeated attempts associated with that alert before suggesting follow-up checks. The model receives the retrieved alert and event records as the basis for its response.",
      "The useful next step is to compare that interpretation with the evidence: the rule, timestamps, account, address, and number of attempts. Repeated failures can justify an investigation, but the explanation is not a finding that a breach occurred. The surrounding panel exposes the retrieval so the operator can check the model's reasoning against the records."
    ]
  },
  "rvas-ai-retrieval-evidence": {
    paragraphs: [
      "Retrieval details show how RVAS selected the information used in the answer. The panel identifies the query, its target, and the retrieval method, connecting the natural-language question to a particular graph operation. For an alert question, that target is the alert identifier and the records linked to it.",
      "This matters when the operator changes the question. A request for mitigation controls should retrieve control and threat relationships, while a service-impact question should retrieve dependency paths. Showing the selected query makes that change visible and helps the operator judge whether the answer used the relevant part of the graph."
    ]
  },
  "rvas-ai-graph-nodes": {
    paragraphs: [
      "The graph evidence identifies the entities returned for the investigation and the relationships between them. Depending on the selected query, these can include an alert, its source events, affected services, and linked threats or controls. The view gives the operator a structured way to inspect what the assistant was given.",
      "These entities come from the retrieved query rows. They provide context for the explanation without asking the operator to trust the wording of the answer alone. Following the relationships helps connect the security warning to the services and records that produced it."
    ]
  },
  "rvas-ai-evidence-rows": {
    paragraphs: [
      "The evidence table exposes the returned graph records in their structured form. Expanding the rows lets an operator inspect the actual field values used in the answer, including identifiers and event details where the selected query returns them. It is the most direct link between the generated explanation and its source information.",
      "The operator can compare a claim in the answer with these rows before acting on it. If a detail is missing or the model's interpretation goes beyond the available records, the investigation needs another query or an additional check. Keeping the rows accessible supports that review within the same panel."
    ]
  },
  "rvas-ai-mitigation-controls": {
    paragraphs: [
      "Changing the question to mitigation controls changes the retrieval. RVAS queries the relationships between threats and controls, then passes those results to the local model to explain the available protections. This answer is based on a different graph query from the alert-specific investigation.",
      "The explanation helps the operator identify controls worth reviewing alongside the current alerts. A relationship in the graph does not establish that a control is enabled or effective in the running system. The linked nodes and evidence rows remain available so the operator can check the mapping and confirm the application's configuration before taking action."
    ]
  },
  "rvas-ai-service-impact": {
    paragraphs: [
      "This question asks what would be affected if the API gateway failed. RVAS selects the service dependency query and retrieves four paths, including direct connections from the gateway and an indirect connection through the access service. The model uses those paths to explain the possible reach of the failure.",
      "The answer supports a conditional investigation: which services should be checked, and how could a problem propagate through the recorded dependencies? It does not report an observed outage. Comparing the explanation with the returned paths and current service health keeps the topology, the generated interpretation, and the actual operating state distinct."
    ]
  }
})

Object.assign(screenStories, expandedScreenStories)
