# Portfolio walkthrough

The landing page shows two rotating project previews. The complete collection is in a full-screen sheet, opened with **View all projects**, the header **Book a test** link, or the contact link.

Selecting a project replaces the collection with its walkthrough. On desktop, the image and explanation each take half of the available width. On phones, the image comes before the explanation. All 250 gallery images have at least two paragraphs explaining the screen. Screens can be selected from the screen list, moved through with Previous/Next, or enlarged for inspection.

The skills section includes containers and microservices alongside backend development, middleware and security, interfaces, and applied AI. A separate technology section explains the tools in context, including Docker Compose, Node.js, Python, databases, Neo4j, interface frameworks, model libraries, mapping, monitoring, and version control.

**Book a test** inside a walkthrough fades the explanation out and slides the request form into that same panel. The current image stays visible. Visitors choose a remembered guest name in a small welcome dialog; a password is created only with their first successful booking. The form uses that name, an available date/time, and what the visitor wants to test. Requested windows are held immediately and disabled for other guests without exposing visitor details. Requests persist in the configured database: Neon Postgres when configured, or local SQLite. The owner confirms a session and starts or stops the selected app in the private owner workspace. Returning visitors can recover their private sessions with their guest name and password; access appears during the confirmed window when the correct project is running. The [local test-session guide](./local-test-sessions.md) explains the guest accounts, private availability, ngrok gateway, and laptop startup.

The **Production-ready projects** filter follows Systems & APIs. It presents LIVE and RVAS under Ready for production, then Accom separately under In development / available to test. Status labels are spans, not additional launch buttons. Readiness labels follow the owner's classification and are not an independent deployment audit.

### Accom additions

Accom's walkthrough includes the student dashboard, accommodation discovery, desktop and phone applications, maintenance, communities, notifications, and public introduction. Dashboard, discovery, and introduction were captured from an isolated copy of the current desktop checkout. Browser API calls were fulfilled with controlled records and external data services were blocked. The development reload socket was allowed so the real interface could mount. Five focused component captures come from the original app's existing browser regression outputs. Its original source and data were not modified. Details are in [accom-capture-evidence.json](./accom-capture-evidence.json) and [capture-provenance.json](./capture-provenance.json).

## Screenshot provenance

### Additional project walkthroughs

The eight projects outside Accom, RVAS, and LIVE were checked in isolated local clones. The galleries now contain 11 CipherLab, 11 LeafLens, 22 HelpLift, 11 Phishing Detection, 20 Ncuva, 13 Student Records, 22 UniLift, and 18 ResHelp screens. Each newly added image is described in [capture-provenance.json](./capture-provenance.json).

- CipherLab screenshots show the running encryption, decryption, file, and guided exercise flows. The current Columnar and Vernam text implementations accept numeric keys despite labels suggesting a word key; the portfolio notes this difference.
- The phishing desktop screenshots use the repository's saved model through its local FastAPI server. The CSV review uses a controlled sample because the original held-out CSV is not in the checkout. Saved evaluation plots remain identified as saved experiment artifacts. API screenshots show a real local sample response.
- Ncuva screenshots follow tutorial, player versus AI, two-player, developer, learning-chart, and self-play states from the running game. Reward and Q-value figures were generated during local play.
- LeafLens includes the initial upload view and the application's 38-class guide and search. Earlier prediction and training screens retain their fixture or saved-run labels.
- Student Records, UniLift, HelpLift, and ResHelp additions show actual registration, account recovery, profile, and administration interfaces. Student Records uses its bundled demonstration identities where a role is needed; those images are marked accordingly. No new registration or recovery request was submitted.
- The latest HelpLift captures follow giver browsing, saved needs, interests, contributions, the Gift Library, and administrator account review using the application's bundled examples. UniLift now follows both student travel directions, profile editing, driver details, requests, directories, and reporting with controlled local transport records. ResHelp follows student reporting, staff issue triage, and manager issue, resident, and staff forms with controlled local records. No form was submitted to an external service. The temporary ResHelp capture identity was restored to the clone's original source afterward.

In the owner workspace, **Stop** pauses the current app route and booking access, then stops only a local web process whose identity can be verified against the selected project directory. If the process cannot be verified, the page reports that public access was paused and asks the owner to close that project's terminal. The portfolio and ngrok process are left running.

The new LIVE settings and assistant captures use the real UI from repository revision `82de6643cdc29eceb1686796c847286ecf66ce09` in a temporary local checkout. A synthetic requester account and intercepted local API responses were used. The clone, temporary authentication changes, dependencies, and local servers were removed after capture.

- Language selection, translated labels, welcome text, and language-support help come from the application's own code.
- English and isiZulu assistant answers are deterministic demonstration text streamed into the real conversation interface, rather than answers from a connected model.
- The focused assistant images are captures of the actual rendered assistant panel.
- The two call detail images are crops of the existing runtime screenshots. Their original fixture notes still apply; a connected appearance does not demonstrate an established audio connection.
- The mobile LIVE image is a 390 × 844 browser viewport capture, rather than a physical-device test.
- Previous screenshots retain their own capture notes in the project metadata. Full notes and the earlier explanations are also preserved in [capture-provenance.json](./capture-provenance.json). Public descriptions explain the application workflows; short scope labels identify simulated outputs or recorded local results where needed.

### Language, accessibility, and phone tracking additions

The additional LIVE captures use an isolated copy of the local `Documents/Projects/LIVE-5` checkout at the same revision. Its original working tree was not modified.

- `live-system-afrikaans` shows the actual system settings after choosing Afrikaans. The heading, preference labels, navigation, and assistant launcher use the application's translation code.
- `live-assistant-afrikaans` and its focused detail show an Afrikaans question and sample reply. The response is authored demonstration text, streamed through the app's real response renderer. Installed local models were tried but their poor translations were not used in the portfolio.
- `live-blind-voice-settings` and its focused detail show Voice navigation, Voice guidance, and Blind voice guidance enabled through the real switches.
- `live-voice-navigation` shows the actual command controller opening the numbered navigation choices after a synthetic Web Speech result for “Open navigation”.
- `live-voice-tracking` shows the controller navigating to `/app/requester/track/LIVE-DEMO-002` after a synthetic result for “Open tracking”. The runner waited for the real route and map to load. Recognition results were simulated; physical microphone accuracy was not tested.
- Browser speech-output calls were recorded, including their text and language tags. Playback was stubbed, so these captures do not validate audible output or the quality of an installed voice.
- The four `live-phone-*` images show requester home/tracking and responder mission/tracking at 430 × 932. Both tracking routes were opened through the actual Open tracking control. Incident, assignment, coordinates, ETA, and route geometry use fixtures; the map background is rendered by Leaflet.

The command and speech-output observations are in [live-accessibility-capture.json](./live-accessibility-capture.json). Every added screen has its own explanation; detailed capture notes remain in the metadata and provenance document.

### RVAS alerts and graph-grounded answers

Thirteen additional RVAS images show the running SOC console, alerts, detection rules, graph queries, generated answers, and the evidence behind those answers. They use an isolated checkout of RVAS revision `cda1f59803faa3bccd821e8897ea9dc075fb91a5`. The original working tree remained clean.

- Controlled local events were submitted to the original SOC service. Its actual detection engine generated four alerts, including multiple failed logins and repeated unauthorised access. Neo4j stored and returned the records. These are local test events, not production incidents.
- The graph ran in a disposable `neo4j:5.26-community` Docker container. The model ran through a separate local Ollama endpoint using the already installed `qwen3:4b-instruct-2507-q4_K_M` model.
- Three questions exercised three distinct retrieval queries: an alert-specific investigation (one returned row), mitigation controls (seven rows), and gateway dependencies (four paths). All three responses reported `answerSource: local-llm`.
- The browser displayed the exact recorded responses from those real SOC-to-Neo4j-to-Ollama calls for the same questions. It did not run fresh generation for every screenshot. No replacement answer text was authored for these RVAS screens.
- Alerts, rule catalogue, and dependency query results were fetched from the running service during capture. Browser request forwarding supplied CORS headers for the isolated frontend, and a temporary local security-role identity opened the UI. No production login was modified.
- The focused answer images capture the actual rendered answer cards. The wider views show question entry, retrieval metadata, graph entities, and evidence rows. Generated interpretations still require review against those records; a control relationship is not proof that a control is deployed, and a dependency path is not proof of an outage.

The recorded responses, selected queries, source rows, and UI observations are in [rvas-capture-evidence.json](./rvas-capture-evidence.json). Public RVAS screens use the brief label **Recorded local run**. After capture, the temporary checkout and dependencies were removed, the isolated application and model servers were stopped, and the disposable Neo4j container and its newly pulled image were removed. Existing Docker services were left running.

## Browser review

The interaction review covered the absence of the collection on the landing page, collection and category filtering, the full-screen equal split, detailed screen copy, booking in the same panel, the email draft contents, screen navigation, and horizontal overflow at a phone viewport. It reported no browser page errors.

The latest phone review checked 320, 390, and 430-pixel viewports across the landing page, development preview, project collection, walkthrough, booking form, and test sessions. The phone header uses compact controls, explanatory copy is shortened where the screen already supplies the context, and the sheets and screenshot controls fit within the viewport. The 320-pixel time picker stayed inside the screen and its hour wheel moved with the mouse wheel. A 1440-pixel walkthrough and booking check found no horizontal overflow or browser errors. The review used an isolated preview port; it was stopped afterward.

Review images are in [previews](./previews/):

- [Desktop page](./previews/portfolio-desktop.png)
- [Project previews](./previews/project-previews.png)
- [Project collection](./previews/project-collection.png)
- [Detailed walkthrough](./previews/project-walkthrough.png)
- [Booking in the right panel](./previews/booking-panel.png)
- [Focused call walkthrough](./previews/call-walkthrough.png)
- [Phone page](./previews/portfolio-mobile.png)
- [Phone walkthrough](./previews/project-mobile.png)
- [Afrikaans conversation walkthrough](./previews/live-language-walkthrough.png)
- [Enabled voice settings walkthrough](./previews/live-settings-walkthrough.png)
- [Voice command opening tracking](./previews/live-voice-walkthrough.png)
- [Requester phone tracking walkthrough](./previews/live-requester-phone-walkthrough.png)
- [Responder phone tracking walkthrough](./previews/live-responder-phone-walkthrough.png)
- [Technology descriptions on desktop](./previews/technologies-desktop.png)
- [Technology descriptions on phone](./previews/technologies-mobile.png)
- [RVAS alerts walkthrough](./previews/rvas-alert-walkthrough.png)
- [RVAS AI explanation walkthrough](./previews/rvas-ai-walkthrough.png)
- [RVAS mitigation controls walkthrough](./previews/rvas-controls-walkthrough.png)
- [RVAS service dependencies walkthrough](./previews/rvas-service-impact-walkthrough.png)

The focused technology and RVAS browser review is recorded in [technology-rvas-browser-review.json](./technology-rvas-browser-review.json).
