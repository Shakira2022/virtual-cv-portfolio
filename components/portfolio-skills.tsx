const workAreas = [
  { title: "Backend development", description: "Designing APIs, modelling application data, and connecting the services behind a product. I work on the request flow from validation and business logic through to database access and responses." },
  { title: "Containers & microservices", description: "Separating an application into focused services, connecting them through an API gateway, and running them together with Docker Compose. RVAS separates accounts, visitors, access decisions, and security monitoring this way." },
  { title: "Middleware & security", description: "Handling authentication, permissions, input validation, errors, and activity logging at the right point in a request. I use these checks to support the different responsibilities of students, staff, administrators, and other application roles." },
  { title: "Web interfaces", description: "Building responsive screens that make the backend workflow understandable. That includes forms, role-specific dashboards, maps, and clear feedback while a request or conversation is being processed." },
  { title: "Applied AI & machine learning", description: "Working with image and text classification, learning agents, and model evaluation. I also integrate conversational features and retrieval so an assistant can use the information available in an application." },
]

const technologies = [
  { name: "Docker & Docker Compose", description: "Packaging services with their dependencies and defining how they start, communicate, and report their health. I use Compose to bring application services, databases, and monitoring into a repeatable local setup.", context: "RVAS · containerised service architecture" },
  { name: "Node.js & Express", description: "Writing API endpoints, application logic, and middleware. In the microservice projects, each service has its own responsibility, while the gateway provides a consistent entry point for the web application.", context: "RVAS, HelpLift, Student Records" },
  { name: "Python & FastAPI", description: "Preparing data, developing machine-learning workflows, and exposing predictions through an API that a user interface can call. FastAPI connects the model code to the application using defined inputs and responses.", context: "Plant Disease Detection · Phishing Detection" },
  { name: "PostgreSQL, Supabase & Firebase", description: "Storing application records and connecting account and data services to the product. I work with structured records, queries, permissions, and the updates that keep different users looking at the same workflow.", context: "LIVE, RVAS, HelpLift, ResHelp" },
  { name: "Neo4j & Cypher", description: "Representing connected information as nodes and relationships, then retrieving it with graph queries. RVAS uses this to connect events, alerts, services, threats, and controls before constructing an explanation.", context: "RVAS · graph retrieval and security investigations" },
  { name: "React, Next.js & TypeScript", description: "Building the web interface, managing its state, and connecting it to APIs. TypeScript helps make those connections clearer as the application grows across different roles and screens.", context: "Portfolio and application interfaces" },
  { name: "PyTorch & scikit-learn", description: "Developing and comparing models, running inference, and reviewing results using loss, accuracy, precision, recall, and other task-appropriate measurements. I use the evaluation to explain model behaviour alongside its predictions.", context: "Computer vision · email classification" },
  { name: "Leaflet, Prometheus & Git", description: "Adding maps where location matters, monitoring service metrics, and keeping changes traceable through version control. These tools support how the application operates and how I develop it, alongside the main API and interface code.", context: "LIVE maps · RVAS monitoring · project development" },
]

export function PortfolioSkills() {
  return <>
    <div className="skills-section">
      <div className="section-heading"><p className="eyebrow">Skills</p><h2>What I work with.</h2></div>
      <div className="skills-list">{workAreas.map((area) => <div className="skill-row" key={area.title}><h3>{area.title}</h3><p>{area.description}</p></div>)}</div>
    </div>
    <section className="technologies-section" aria-labelledby="technologies-heading">
      <div className="section-heading"><p className="eyebrow">Tools in practice</p><h2 id="technologies-heading">Technologies I use.</h2><p>How the tools fit into the work, from running services to delivering the interface.</p></div>
      <dl className="technology-list">{technologies.map((technology) => <div className="technology-row" key={technology.name}><dt>{technology.name}</dt><dd><p>{technology.description}</p><p className="technology-context">{technology.context}</p></dd></div>)}</dl>
    </section>
  </>
}
