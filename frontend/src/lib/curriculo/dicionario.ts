/**
 * Dicionário de habilidades reconhecidas pela triagem.
 *
 * COMO ESTENDER: adicione uma linha em `SKILLS` com `d(id, nome, categoria, [aliases], trilha?)`.
 * - `id`: identificador único e estável (minúsculas, sem espaço).
 * - `nome`: como aparece para a estudante. Já conta como alias.
 * - `aliases`: outras grafias que recrutadores usam (acentos e maiúsculas não importam).
 * - `trilha`: só preencha quando o vínculo for óbvio; precisa ser um slug que exista em /trilhas do site.
 * Cuidado com siglas curtas e palavras comuns ("go", "r", "c", "ia"): prefira "golang", "linguagem r"...
 */
import { normalizar } from "./normalizar";
import type { Categoria, Skill, Trilha, TrilhaSlug } from "./tipos";

export const TRILHAS: Record<TrilhaSlug, string> = {
  "fundamentos-de-tecnologia": "Fundamentos de Tecnologia",
  "git-e-github": "Git & GitHub",
  python: "Python",
  "desenvolvimento-web": "Desenvolvimento Web",
  "data-science": "Data Science",
  "inteligencia-artificial": "Inteligência Artificial",
  "ciencia-e-pesquisa": "Ciência e Pesquisa",
};

export function trilhaPorSlug(slug: TrilhaSlug): Trilha {
  return { slug, titulo: TRILHAS[slug], href: `/trilhas/${slug}` };
}

function d(id: string, nome: string, categoria: Categoria, aliases: string[] = [], trilha?: TrilhaSlug): Skill {
  return { id, nome, categoria, trilha, aliases: [...new Set([nome, ...aliases].map(normalizar))] };
}

/** Como `d`, mas o nome NÃO vira alias: para nomes ambíguos ("C", "R", "Go", "Spring", "Express", "Organização"). */
function dx(id: string, nome: string, categoria: Categoria, aliases: string[], trilha?: TrilhaSlug): Skill {
  return { id, nome, categoria, trilha, aliases: [...new Set(aliases.map(normalizar))] };
}

export const SKILLS: Skill[] = [
  // Linguagens
  d("python", "Python", "linguagem", [], "python"),
  d("javascript", "JavaScript", "linguagem", ["js", "ecmascript", "es6"], "desenvolvimento-web"),
  d("typescript", "TypeScript", "linguagem", ["ts"], "desenvolvimento-web"),
  d("java", "Java", "linguagem"),
  d("csharp", "C#", "linguagem", ["csharp", "c sharp"]),
  d("cpp", "C++", "linguagem", ["cpp"]),
  dx("c", "C", "linguagem", ["linguagem c", "programacao em c"], "fundamentos-de-tecnologia"),
  d("php", "PHP", "linguagem"),
  dx("go", "Go", "linguagem", ["golang", "linguagem go"]),
  d("kotlin", "Kotlin", "linguagem"),
  d("swift", "Swift", "linguagem"),
  d("dart", "Dart", "linguagem"),
  d("ruby", "Ruby", "linguagem"),
  d("rust", "Rust", "linguagem"),
  dx("r", "R", "linguagem", ["linguagem r", "rstudio"], "data-science"),
  d("html", "HTML", "linguagem", ["html5"], "desenvolvimento-web"),
  d("css", "CSS", "linguagem", ["css3"], "desenvolvimento-web"),
  d("bash", "Shell/Bash", "linguagem", ["bash", "shell", "shell script", "shell scripting"]),
  d("logica", "Lógica de programação", "linguagem", ["algoritmos", "estruturas de dados", "raciocinio logico"], "fundamentos-de-tecnologia"),
  d("poo", "Orientação a objetos", "linguagem", ["poo", "programacao orientada a objetos", "orientado a objetos"], "fundamentos-de-tecnologia"),

  // Frameworks e bibliotecas
  d("react", "React", "framework", ["react.js", "reactjs"], "desenvolvimento-web"),
  d("nextjs", "Next.js", "framework", ["nextjs"], "desenvolvimento-web"),
  d("vue", "Vue", "framework", ["vue.js", "vuejs"], "desenvolvimento-web"),
  d("angular", "Angular", "framework", ["angularjs"], "desenvolvimento-web"),
  d("node", "Node.js", "framework", ["nodejs", "node"], "desenvolvimento-web"),
  dx("express", "Express", "framework", ["express.js", "expressjs", "express js"]),
  d("django", "Django", "framework", [], "python"),
  d("flask", "Flask", "framework", [], "python"),
  d("fastapi", "FastAPI", "framework", [], "python"),
  dx("spring", "Spring", "framework", ["spring boot", "springboot", "spring framework"]),
  d("laravel", "Laravel", "framework"),
  d("dotnet", ".NET", "framework", ["dotnet", "asp.net", "net core"]),
  d("flutter", "Flutter", "framework"),
  d("react-native", "React Native", "framework"),
  d("tailwind", "Tailwind CSS", "framework", ["tailwind", "tailwindcss"], "desenvolvimento-web"),
  d("bootstrap", "Bootstrap", "framework", [], "desenvolvimento-web"),
  d("android", "Android", "framework", ["android studio"]),
  d("ios", "iOS", "framework"),
  d("wordpress", "WordPress", "framework"),

  // Dados e IA
  d("sql", "SQL", "dados", ["t-sql", "consultas sql"], "data-science"),
  d("postgresql", "PostgreSQL", "dados", ["postgres"], "data-science"),
  d("mysql", "MySQL", "dados", [], "data-science"),
  d("mongodb", "MongoDB", "dados"),
  d("nosql", "NoSQL", "dados"),
  d("banco-de-dados", "Banco de dados", "dados", ["bancos de dados", "sgbd", "modelagem de dados"], "data-science"),
  d("excel", "Excel", "dados", ["microsoft excel", "planilhas", "planilhas eletronicas", "google sheets", "tabela dinamica", "tabelas dinamicas", "procv"]),
  d("power-bi", "Power BI", "dados", ["powerbi", "power-bi"], "data-science"),
  d("tableau", "Tableau", "dados"),
  d("looker", "Looker Studio", "dados", ["data studio", "looker"]),
  d("bi", "Business Intelligence", "dados", [], "data-science"),
  d("dashboards", "Dashboards", "dados", ["dashboard", "visualizacao de dados", "data visualization"], "data-science"),
  d("analise-de-dados", "Análise de dados", "dados", ["data analysis", "analytics"], "data-science"),
  d("data-science", "Ciência de dados", "dados", ["data science"], "data-science"),
  d("pandas", "Pandas", "dados", [], "data-science"),
  d("numpy", "NumPy", "dados", [], "data-science"),
  d("etl", "ETL", "dados", ["pipelines de dados"], "data-science"),
  d("estatistica", "Estatística", "dados", [], "data-science"),
  d("machine-learning", "Machine Learning", "dados", ["aprendizado de maquina", "ml"], "inteligencia-artificial"),
  d("deep-learning", "Deep Learning", "dados", ["redes neurais"], "inteligencia-artificial"),
  d("nlp", "Processamento de linguagem natural", "dados", ["nlp"], "inteligencia-artificial"),
  d("ia", "Inteligência artificial", "dados", ["inteligencia artificial", "ia generativa", "llm", "llms", "chatgpt", "prompt engineering"], "inteligencia-artificial"),

  // Nuvem, infraestrutura e DevOps
  d("docker", "Docker", "nuvem-devops", ["containers", "conteineres"]),
  d("kubernetes", "Kubernetes", "nuvem-devops", ["k8s"]),
  d("aws", "AWS", "nuvem-devops", ["amazon web services"]),
  d("azure", "Azure", "nuvem-devops", ["microsoft azure"]),
  d("gcp", "Google Cloud", "nuvem-devops", ["gcp", "google cloud platform"]),
  d("cicd", "CI/CD", "nuvem-devops", ["cicd", "integracao continua", "github actions", "pipeline de deploy"], "git-e-github"),
  d("terraform", "Terraform", "nuvem-devops"),
  d("linux", "Linux", "nuvem-devops", ["ubuntu"], "fundamentos-de-tecnologia"),
  d("redes", "Redes de computadores", "nuvem-devops", ["tcp/ip", "infraestrutura de redes"], "fundamentos-de-tecnologia"),
  d("seguranca", "Segurança da informação", "nuvem-devops", ["seguranca digital", "ciberseguranca", "seguranca cibernetica", "lgpd"], "fundamentos-de-tecnologia"),
  d("suporte", "Suporte técnico", "nuvem-devops", ["help desk", "service desk", "suporte ao usuario", "atendimento ao usuario"], "fundamentos-de-tecnologia"),

  // Ferramentas e práticas
  d("git", "Git/GitHub", "ferramenta", ["git", "github", "gitlab", "controle de versao", "versionamento"], "git-e-github"),
  d("api", "APIs REST", "ferramenta", ["api", "api rest", "rest", "restful", "web services"], "desenvolvimento-web"),
  d("postman", "Postman", "ferramenta", ["insomnia"]),
  d("figma", "Figma", "ferramenta"),
  d("ux", "UX/UI", "ferramenta", ["ux", "ui/ux", "ux/ui", "ui design", "design de interface", "experiencia do usuario"]),
  d("jira", "Jira", "ferramenta", ["trello"]),
  d("testes", "Testes de software", "ferramenta", ["teste de software", "testes automatizados", "testes unitarios", "jest", "pytest", "cypress", "qa", "garantia de qualidade"]),
  d("documentacao", "Documentação técnica", "ferramenta", ["documentacao", "documentar"]),

  // Metodologias
  d("agil", "Metodologias ágeis", "metodologia", ["agil", "ageis", "scrum", "kanban", "agile"]),
  d("gestao-de-projetos", "Gestão de projetos", "metodologia", ["gerenciamento de projetos", "gerencia de projetos", "pmbok"]),
  d("pesquisa", "Pesquisa científica", "metodologia", ["iniciacao cientifica", "metodologia cientifica", "pesquisa aplicada"], "ciencia-e-pesquisa"),

  // Soft skills
  d("comunicacao", "Comunicação", "soft-skill", ["comunicacao eficaz", "boa comunicacao", "comunicativa", "comunicativo"]),
  d("equipe", "Trabalho em equipe", "soft-skill", ["trabalhar em equipe", "colaboracao", "colaborativa", "colaborativo", "teamwork"]),
  d("proatividade", "Proatividade", "soft-skill", ["proativa", "proativo", "iniciativa"]),
  dx("organizacao", "Organização", "soft-skill", ["organizada", "organizado", "boa organizacao", "capacidade de organizacao", "gestao do tempo", "gerenciamento de tempo"]),
  d("resolucao-de-problemas", "Resolução de problemas", "soft-skill", ["problem solving", "pensamento analitico", "visao analitica"]),
  d("lideranca", "Liderança", "soft-skill", ["liderar", "gestao de pessoas"]),
  d("adaptabilidade", "Adaptabilidade", "soft-skill", ["flexibilidade", "adaptacao", "se adaptar"]),
  d("criatividade", "Criatividade", "soft-skill", ["criativa", "criativo"]),
  d("aprendizado", "Aprendizado contínuo", "soft-skill", ["vontade de aprender", "disposicao para aprender", "aprendizagem continua", "aprender rapidamente", "facilidade de aprendizado", "facilidade para aprender"]),
  d("oratoria", "Oratória", "soft-skill", ["apresentacoes", "falar em publico"]),

  // Idiomas
  d("ingles", "Inglês", "idioma", ["english"]),
  d("espanhol", "Espanhol", "idioma", ["spanish"]),
];

export const SKILLS_POR_ID: Record<string, Skill> = Object.fromEntries(SKILLS.map((s) => [s.id, s]));

/** Habilidades "técnicas": as únicas em que faz sentido cobrar evidência de uso. */
export function ehTecnica(skill: Skill): boolean {
  return skill.categoria !== "soft-skill" && skill.categoria !== "idioma";
}
