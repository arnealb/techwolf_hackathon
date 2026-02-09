export interface Skill {
  id: string;
  name: string;
  category: SkillCategory;
}

export type SkillCategory =
  | "Languages"
  | "Frontend"
  | "Backend & Frameworks"
  | "Cloud & DevOps"
  | "Data & AI"
  | "Security"
  | "Tools & Platforms"
  | "Soft Skills";

export const SKILL_CATEGORIES: SkillCategory[] = [
  "Languages",
  "Frontend",
  "Backend & Frameworks",
  "Cloud & DevOps",
  "Data & AI",
  "Security",
  "Tools & Platforms",
  "Soft Skills",
];

export const SKILLS: Skill[] = [
  // Languages
  { id: "typescript", name: "TypeScript", category: "Languages" },
  { id: "javascript", name: "JavaScript", category: "Languages" },
  { id: "python", name: "Python", category: "Languages" },
  { id: "java", name: "Java", category: "Languages" },
  { id: "csharp", name: "C#", category: "Languages" },
  { id: "cpp", name: "C++", category: "Languages" },
  { id: "go", name: "Go", category: "Languages" },
  { id: "rust", name: "Rust", category: "Languages" },
  { id: "ruby", name: "Ruby", category: "Languages" },
  { id: "php", name: "PHP", category: "Languages" },
  { id: "swift", name: "Swift", category: "Languages" },
  { id: "kotlin", name: "Kotlin", category: "Languages" },
  { id: "scala", name: "Scala", category: "Languages" },
  { id: "r-lang", name: "R", category: "Languages" },
  { id: "sql", name: "SQL", category: "Languages" },
  { id: "bash", name: "Bash / Shell Scripting", category: "Languages" },

  // Frontend
  { id: "react", name: "React", category: "Frontend" },
  { id: "nextjs", name: "Next.js", category: "Frontend" },
  { id: "vue", name: "Vue.js", category: "Frontend" },
  { id: "angular", name: "Angular", category: "Frontend" },
  { id: "svelte", name: "Svelte", category: "Frontend" },
  { id: "tailwindcss", name: "Tailwind CSS", category: "Frontend" },
  { id: "css", name: "CSS / SCSS", category: "Frontend" },
  { id: "html", name: "HTML5", category: "Frontend" },
  { id: "react-native", name: "React Native", category: "Frontend" },
  { id: "flutter", name: "Flutter", category: "Frontend" },
  { id: "storybook", name: "Storybook", category: "Frontend" },
  { id: "accessibility", name: "Web Accessibility (WCAG)", category: "Frontend" },
  { id: "figma", name: "Figma", category: "Frontend" },
  { id: "responsive-design", name: "Responsive Design", category: "Frontend" },

  // Backend & Frameworks
  { id: "nodejs", name: "Node.js", category: "Backend & Frameworks" },
  { id: "express", name: "Express.js", category: "Backend & Frameworks" },
  { id: "django", name: "Django", category: "Backend & Frameworks" },
  { id: "flask", name: "Flask", category: "Backend & Frameworks" },
  { id: "fastapi", name: "FastAPI", category: "Backend & Frameworks" },
  { id: "spring-boot", name: "Spring Boot", category: "Backend & Frameworks" },
  { id: "dotnet", name: ".NET / ASP.NET", category: "Backend & Frameworks" },
  { id: "rails", name: "Ruby on Rails", category: "Backend & Frameworks" },
  { id: "graphql", name: "GraphQL", category: "Backend & Frameworks" },
  { id: "rest-api", name: "REST API Design", category: "Backend & Frameworks" },
  { id: "grpc", name: "gRPC", category: "Backend & Frameworks" },
  { id: "microservices", name: "Microservices Architecture", category: "Backend & Frameworks" },
  { id: "postgresql", name: "PostgreSQL", category: "Backend & Frameworks" },
  { id: "mongodb", name: "MongoDB", category: "Backend & Frameworks" },
  { id: "redis", name: "Redis", category: "Backend & Frameworks" },
  { id: "elasticsearch", name: "Elasticsearch", category: "Backend & Frameworks" },
  { id: "rabbitmq", name: "RabbitMQ / Message Queues", category: "Backend & Frameworks" },
  { id: "kafka", name: "Apache Kafka", category: "Backend & Frameworks" },

  // Cloud & DevOps
  { id: "aws", name: "AWS", category: "Cloud & DevOps" },
  { id: "azure", name: "Microsoft Azure", category: "Cloud & DevOps" },
  { id: "gcp", name: "Google Cloud Platform", category: "Cloud & DevOps" },
  { id: "docker", name: "Docker", category: "Cloud & DevOps" },
  { id: "kubernetes", name: "Kubernetes", category: "Cloud & DevOps" },
  { id: "terraform", name: "Terraform", category: "Cloud & DevOps" },
  { id: "ansible", name: "Ansible", category: "Cloud & DevOps" },
  { id: "cicd", name: "CI/CD Pipelines", category: "Cloud & DevOps" },
  { id: "github-actions", name: "GitHub Actions", category: "Cloud & DevOps" },
  { id: "linux", name: "Linux Administration", category: "Cloud & DevOps" },
  { id: "networking", name: "Networking (TCP/IP, DNS)", category: "Cloud & DevOps" },
  { id: "monitoring", name: "Monitoring (Prometheus, Grafana)", category: "Cloud & DevOps" },
  { id: "serverless", name: "Serverless Architecture", category: "Cloud & DevOps" },

  // Data & AI
  { id: "machine-learning", name: "Machine Learning", category: "Data & AI" },
  { id: "deep-learning", name: "Deep Learning", category: "Data & AI" },
  { id: "nlp", name: "Natural Language Processing", category: "Data & AI" },
  { id: "computer-vision", name: "Computer Vision", category: "Data & AI" },
  { id: "tensorflow", name: "TensorFlow", category: "Data & AI" },
  { id: "pytorch", name: "PyTorch", category: "Data & AI" },
  { id: "pandas", name: "Pandas / NumPy", category: "Data & AI" },
  { id: "data-engineering", name: "Data Engineering", category: "Data & AI" },
  { id: "spark", name: "Apache Spark", category: "Data & AI" },
  { id: "data-visualization", name: "Data Visualization", category: "Data & AI" },
  { id: "llm", name: "LLM / Prompt Engineering", category: "Data & AI" },
  { id: "mlops", name: "MLOps", category: "Data & AI" },
  { id: "statistics", name: "Statistics & Probability", category: "Data & AI" },

  // Security
  { id: "appsec", name: "Application Security (OWASP)", category: "Security" },
  { id: "penetration-testing", name: "Penetration Testing", category: "Security" },
  { id: "soc", name: "SOC / Incident Response", category: "Security" },
  { id: "iam", name: "Identity & Access Management", category: "Security" },
  { id: "encryption", name: "Encryption & Cryptography", category: "Security" },
  { id: "compliance", name: "Compliance (GDPR, SOC 2)", category: "Security" },
  { id: "cloud-security", name: "Cloud Security", category: "Security" },
  { id: "network-security", name: "Network Security", category: "Security" },

  // Tools & Platforms
  { id: "git", name: "Git", category: "Tools & Platforms" },
  { id: "github", name: "GitHub", category: "Tools & Platforms" },
  { id: "jira", name: "Jira / Project Management", category: "Tools & Platforms" },
  { id: "vscode", name: "VS Code", category: "Tools & Platforms" },
  { id: "postman", name: "Postman / API Testing", category: "Tools & Platforms" },
  { id: "webpack", name: "Webpack / Vite", category: "Tools & Platforms" },
  { id: "jest", name: "Jest / Testing Frameworks", category: "Tools & Platforms" },
  { id: "cypress", name: "Cypress / E2E Testing", category: "Tools & Platforms" },
  { id: "playwright", name: "Playwright", category: "Tools & Platforms" },
  { id: "datadog", name: "Datadog / New Relic", category: "Tools & Platforms" },
  { id: "confluence", name: "Confluence / Documentation", category: "Tools & Platforms" },
  { id: "sentry", name: "Sentry / Error Tracking", category: "Tools & Platforms" },

  // Soft Skills
  { id: "agile", name: "Agile / Scrum", category: "Soft Skills" },
  { id: "leadership", name: "Technical Leadership", category: "Soft Skills" },
  { id: "communication", name: "Communication", category: "Soft Skills" },
  { id: "mentoring", name: "Mentoring & Coaching", category: "Soft Skills" },
  { id: "problem-solving", name: "Problem Solving", category: "Soft Skills" },
  { id: "system-design", name: "System Design", category: "Soft Skills" },
  { id: "code-review", name: "Code Review", category: "Soft Skills" },
  { id: "cross-functional", name: "Cross-functional Collaboration", category: "Soft Skills" },
];
