"""Build the four English one-page resumes (full-stack, frontend, backend, AI) with a local Chromium installation."""

from html import escape
from pathlib import Path
from shutil import copyfile, which
from subprocess import run
from sys import argv
from tempfile import TemporaryDirectory


STYLE = """
@page { size: A4; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; padding: 0; }
body { color: #202020; font: 9.6pt/1.2 "Liberation Serif", "Times New Roman", serif; }
.page { width: 210mm; padding: 11mm 12mm 9mm; }
header { text-align: center; }
h1 { margin: 0; font-size: 20pt; line-height: 1.05; }
.headline { margin: 1mm 0 0; font-size: 10.5pt; font-weight: bold; }
.contacts { margin: 1.2mm 0 0; font-size: 9.6pt; }
a { color: #174a8b; text-decoration: none; }
section { margin-top: 2.6mm; }
h2 { margin: 0 0 1mm; border-bottom: .45pt solid #555; font-size: 10.9pt; line-height: 1.2; }
p { margin: 0; }
.job { margin-top: 1.7mm; }
.job-top { display: flex; justify-content: space-between; gap: 4mm; }
.job-top strong { font-size: 10.2pt; }
.job-context { font-style: italic; }
ul { margin: .5mm 0 0; padding-left: 5mm; }
li { margin: 0 0 .5mm; padding-left: .2mm; }
"""


# Every fact is written once here; each resume picks what it needs and in which order.
# The insurer client's name never goes in.
CYPHERLAB = {
    "console": "Built a <b>React/TypeScript operator console</b> and contributed to a <b>Go BFF organized by business domain</b> over HTTP and gRPC.",
    "cache": "Cached market data with TanStack Query and applied live WebSocket updates, with event-order checks to block stale values.",
    "controls": "Built market-closure and odds-change controls with <b>second-person approval, idempotency and audit trails</b>.",
    "split": "Separated API serving, ClickHouse ingestion and settlement processing into <b>independent Go binaries on Kubernetes</b>, so slow background work does not hold up API traffic.",
    "fe_console": "Built a <b>React/TypeScript operator console</b> for live betting: closing a market or changing odds takes a second person.",
    "fe_cache": "Cached market data with <b>TanStack Query</b>, applied live <b>WebSocket</b> updates and refetched when markets were added or removed.",
    "fe_order": "Split WebSocket handling by feature and checked event order, so an old price never replaces a newer one.",
    "be_bff": "Contributed to a <b>Go BFF organized by business domain</b>, calling downstream services over HTTP and gRPC.",
    "be_stream": "Built the live path from <b>NATS JetStream</b> through in-memory projections to WebSocket, with per-match sequence checks so an old update never replaces a newer one.",
    "be_gate": "Built one command gate for market closure and odds changes: <b>idempotency, second-person approval, audit trail</b>.",
    "agents": "Worked in a team that builds with AI agents: tasks are handed over in <b>Linear</b>, and <b>hooks</b> stop a wrong move before it happens.",
}
MEDICONCEN = {
    "workflows": "<b>Owned clinic and insurer workflows end to end</b>: eligibility checks, copayment calculation, claims and insurer APIs, from clarifying requirements to production support.",
    "pipeline": "Built core stages of a <b>production LLM pipeline</b> (Vertex AI / Gemini, NestJS microservices) for a Hong Kong insurer\u2019s claims: splitting mixed PDFs into sub-claims, extracting receipt items and amounts, and mapping them to benefit codes.",
    "guard": "<b>Kept wrong data out of claims</b>: doctor fields stay empty until verified, and receipts already paid by another insurer are flagged.",
    "schema": "Worked in a pipeline with <b>strict JSON schemas</b>, all arithmetic done in code, and rules that send doubtful claims to a person.",
    "replay": "Built an <b>internal case-replay tool</b> that reruns claims through the full pipeline in Docker and shows which LLM step failed; used it to <b>diagnose and fix 21 production cases</b>, tracked against field-level accuracy.",
    "split": "Split a legacy PHP application into a <b>React frontend and NestJS APIs</b>, and moved production from <b>AWS ECS to Kubernetes</b>.",
    "fe_hooks": "Moved a legacy <b>React</b> codebase from class components to Hooks, and a PHP application to React and NestJS.",
    "fe_lists": "Built <b>infinite scrolling and list virtualization</b> for large tables, loading pages on demand and rendering only the visible rows.",
    "fe_partners": "Took on new clinic and insurer partners from requirements and task breakdown through development, release and support.",
    "fe_pipeline": "Built core stages of a production LLM pipeline that reads claim documents for a Hong Kong insurer (Vertex AI / Gemini, NestJS).",
    "be_split": "Split a legacy PHP application into a frontend and <b>NestJS APIs</b> with ORM data access, DTO validation and <b>Redis caching</b>.",
    "be_k8s": "Moved production from <b>AWS ECS to Kubernetes</b>, with one shared release configuration instead of a script per service.",
}
LEAD = "Led frontend work on <b>Nuxt SSR</b> platforms, from SEO to deployment, and built a <b>custom CMS</b> for non-technical teams."
OPENCV = "Built image-processing features in <b>C++/OpenCV</b> and gave legacy desktop applications a web-based interface."

PROJECTS = {
    "3ccash": ("Electronics buyback store", "https://3ccash.com", "built the site, the admin console and a LINE bot that asks about the item before the owner makes an offer. Nuxt, Cloudflare Workers, D1."),
    "vote": ("Taiwan local elections in 3D", "https://vote.outsider987.workers.dev/", "a map of the 2022 and 2026 results, the program that collects the counts, and an MCP server that lets Claude answer questions about them. TypeScript, three.js, Cloudflare Workers."),
    "xiyou": ("Journey to the West slot game", "https://xiyou-demo.outsider987.workers.dev/", "made the art, math and server. TypeScript, Go, PostgreSQL."),
}

AGENTS = [
    "<b>Claude Code hooks</b> keep passwords away from the agent and enforce code style; a required skill keeps new APIs consistent.",
    "People and agents swap tasks and information in <b>Linear</b>. A second AI model reviews the code, then end-to-end tests must pass.",
]
AGENTS_FULL = [
    "<b>Hooks:</b> keep passwords away from the agent, and enforce code style, modular structure and plainly worded documents.",
    "<b>Skills and MCP:</b> a required skill runs whenever an API is created, so endpoints stay consistent; MCP connects Figma and Linear.",
    "<b>Linear:</b> where people and agents swap tasks and information.",
    "<b>Model selection:</b> the model fits the size of the task and each task gets its own context, so tokens are not wasted on simple work.",
    "<b>Review and testing:</b> a second AI model reviews the code first, then end-to-end tests must pass before it is accepted.",
]

FRONTEND = "React, TypeScript, TanStack Query, Next.js, Vue, Nuxt, SSR, SEO, WebSocket"
BACKEND = "Node.js, NestJS, Express, Go, gRPC, REST APIs, NATS JetStream"
AI = "Claude Code (hooks, skills), MCP servers, Codex, Cursor, Vertex AI (Gemini), structured outputs, prompt evaluation"
DATA = "PostgreSQL, MySQL, Redis, ClickHouse, MongoDB"
CLOUD = "AWS, GCP, Docker, Kubernetes, microservices, event-driven architecture, CI/CD, Linux, Nginx"


def jobs(cypherlab, cypherlab_stack, mediconcen, mediconcen_stack):
    return [
        {"company": "CypherLab Sdn. Bhd.", "role": "Senior Full-Stack Engineer", "date": "Feb 2026 \u2013 Aug 2026",
         "context": "Back office for live sports and e-sports betting", "stack": cypherlab_stack,
         "bullets": [CYPHERLAB[key] for key in cypherlab]},
        {"company": "Mediconcen", "role": "Senior Full-Stack Engineer", "date": "Feb 2022 \u2013 Jan 2026",
         "context": "Hong Kong InsurTech: digital health insurance claims", "stack": mediconcen_stack,
         "bullets": [MEDICONCEN[key] for key in mediconcen]},
        {"company": "Paradromix", "role": "Frontend Engineer", "date": "Jul 2021 \u2013 Feb 2022",
         "context": "Crypto asset management system and company websites", "stack": "TypeScript, Vue, Nuxt (SSR), AWS, Nginx, Docker",
         "bullets": [LEAD]},
        {"company": "ULIC TEK", "role": "Software Engineer", "date": "Jan 2018 \u2013 Jul 2021",
         "context": "Image processing and industrial desktop software", "stack": "C++, OpenCV, MFC, Vue, Angular, TypeScript",
         "bullets": [OPENCV]},
    ]


RESUMES = {
    "Victor_Chang_FullStack.pdf": {
        "headline": "SENIOR FULL-STACK ENGINEER | TYPESCRIPT · REACT · NESTJS · GO · AWS",
        "profile": "Senior full-stack engineer, 8+ years, in TypeScript/React, NestJS and Go. Four years on health insurance claims in Hong Kong, including an LLM pipeline that reads the documents.",
        "jobs": jobs(
            ["console", "cache", "controls", "split"],
            "TypeScript, React, TanStack Query, Go, gRPC, NATS JetStream, WebSocket, PostgreSQL, Redis, ClickHouse, Kubernetes",
            ["workflows", "pipeline", "guard", "replay", "split"],
            "TypeScript, React, NestJS, Go, Google Vertex AI (Gemini), GCP, PostgreSQL, MySQL, Redis, AWS, Docker, Kubernetes"),
        "projects": ["3ccash", "vote", "xiyou"],
        "agents": AGENTS,
        "skills": [("Frontend", FRONTEND), ("Backend", BACKEND), ("AI", AI), ("Data", DATA), ("Cloud and Architecture", CLOUD)],
    },
    "Victor_Chang_Frontend.pdf": {
        "headline": "SENIOR FRONTEND ENGINEER | REACT · TYPESCRIPT · VUE · REAL-TIME INTERFACES",
        "profile": "Engineer with 8+ years of experience, focused on React/TypeScript and Vue/Nuxt. Recent work: a live betting console fed by WebSocket, and four years on the claims platform that Hong Kong clinics and insurers use.",
        "jobs": jobs(
            ["fe_console", "fe_cache", "fe_order"],
            "React, TypeScript, TanStack Query, WebSocket, Go",
            ["fe_hooks", "fe_lists", "workflows", "fe_partners", "fe_pipeline"],
            "TypeScript, React, NestJS, Google Vertex AI (Gemini), PostgreSQL, Redis, AWS, Docker, Kubernetes"),
        "projects": ["vote", "3ccash", "xiyou"],
        "agents": AGENTS,
        "skills": [("Frontend", "React, TypeScript, JavaScript, TanStack Query, Next.js, Vue, Nuxt, HTML, CSS, three.js"),
                   ("Frontend engineering", "SSR, SEO, WebSocket, REST APIs, list virtualization, component architecture"),
                   ("Backend and Data", "Node.js, NestJS, Go, PostgreSQL, Redis"), ("AI", AI),
                   ("Cloud and Tools", "AWS, GCP, Docker, Kubernetes, CI/CD, Linux, Nginx, Git")],
    },
    "Victor_Chang_Backend.pdf": {
        "headline": "SENIOR BACKEND ENGINEER | GO · NODE.JS/NESTJS · POSTGRESQL · KUBERNETES",
        "profile": "Engineer with 8+ years of experience, focused on Go and Node.js/NestJS. Recent work: Go services for a live betting back office, and four years connecting Hong Kong clinics and insurers for eligibility checks, copayments and claims.",
        "jobs": jobs(
            ["be_bff", "be_stream", "be_gate", "split"],
            "Go, gRPC, NATS JetStream, WebSocket, PostgreSQL, Redis, ClickHouse, Docker, Kubernetes",
            ["workflows", "be_split", "be_k8s", "pipeline", "replay"],
            "TypeScript, NestJS, Go, PostgreSQL, MySQL, Redis, Google Vertex AI (Gemini), AWS, GCP, Docker, Kubernetes"),
        "projects": ["xiyou", "vote", "3ccash"],
        "agents": AGENTS,
        "skills": [("Backend", "Go, Node.js, NestJS, Express, gRPC, REST APIs, WebSocket, NATS JetStream"), ("Data", DATA),
                   ("Cloud and Architecture", CLOUD), ("AI", AI), ("Frontend", "React, TypeScript, Vue, Next.js, Nuxt")],
    },
    "Victor_Chang_AI.pdf": {
        "headline": "SENIOR SOFTWARE ENGINEER, AI | LLM PIPELINES · AI AGENTS · TYPESCRIPT · GO",
        "profile": "Engineer with 8+ years of experience who ships LLM features and builds with AI agents every day. Built core stages of the pipeline that reads claim documents for a Hong Kong insurer, and the tool that shows which step got a claim wrong.",
        "jobs": jobs(
            ["agents", "console", "split"],
            "TypeScript, React, Go, gRPC, NATS JetStream, WebSocket, PostgreSQL, Redis, ClickHouse, Claude Code, Linear",
            ["pipeline", "guard", "schema", "replay", "workflows", "split"],
            "Google Vertex AI (Gemini), TypeScript, NestJS, React, Go, GCP, PostgreSQL, MySQL, Redis, AWS, Docker, Kubernetes"),
        "projects": ["vote", "3ccash", "xiyou"],
        "agents": AGENTS_FULL, "agents_first": True,
        "skills": [("AI", AI), ("Backend", BACKEND), ("Frontend", FRONTEND), ("Data", DATA), ("Cloud and Architecture", CLOUD)],
    },
}


def bullets(items):
    return "<ul>" + "".join(f"<li>{item}</li>" for item in items) + "</ul>"


def render_job(job):
    return f"""
    <div class="job">
      <div class="job-top"><span><strong>{escape(job['company'])}</strong> | <em>{escape(job['role'])}</em></span><time>{escape(job['date'])}</time></div>
      <p class="job-context">{escape(job['context'])}</p>
      <p><strong>Tech Stack:</strong> {escape(job['stack'])}</p>
      {bullets(job['bullets'])}
    </div>"""


def render_project(name, url, text):
    shown = url.removeprefix("https://").split("/")[0]
    return f"<b>{escape(name)}</b> (<a href=\"{escape(url)}\">{shown}</a>): {escape(text)}"


def render_resume(resume):
    agents = f"<section><h2>AI AGENT WORKFLOW</h2>{bullets(resume['agents'])}</section>"
    experience = f"<section><h2>EXPERIENCE</h2>{''.join(render_job(job) for job in resume['jobs'])}</section>"
    projects = f"<section><h2>LIVE PROJECTS</h2>{bullets(render_project(*PROJECTS[key]) for key in resume['projects'])}</section>"
    order = [agents, experience, projects] if resume.get("agents_first") else [experience, projects, agents]
    skills = "".join(f"<p><strong>{escape(name)}:</strong> {escape(value)}</p>"
                     for name, value in [*resume["skills"], ("Languages", "English (professional, C1), Mandarin (native)")])
    return f"""<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Victor Chang Resume</title>
    <style>{STYLE}</style></head><body><main class="page">
      <header><h1>CHANG YAO HSIEN (VICTOR)</h1><p class="headline">{escape(resume['headline'])}</p>
        <p class="contacts"><a href="mailto:t7902195204@gmail.com">t7902195204@gmail.com</a> |
          <a href="https://linkedin.com/in/yao-hsien-chang">linkedin.com/in/yao-hsien-chang</a> |
          <a href="https://outsider987.github.io/victor-site/">outsider987.github.io/victor-site/</a> |
          Kaohsiung, Taiwan (GMT+8, remote)</p></header>
      <section><h2>PROFILE</h2><p>{escape(resume['profile'])}</p></section>
      {''.join(order)}
      <section><h2>TECHNICAL SKILLS</h2>{skills}</section>
      <section><h2>EDUCATION AND MILITARY SERVICE</h2><p><strong>Bachelor of Chemistry</strong>, Chia Nan University of Pharmacy and Science, graduated 2017</p>
      <p><strong>Taiwan Army, Armor</strong>: military academy graduate and career soldier; tank commander, discharged as Corporal</p></section>
    </main></body></html>"""


def main():
    browser = which("google-chrome") or which("chromium-browser")
    if not browser:
        raise SystemExit("Chromium or Google Chrome is required to print the resumes")
    output_dir = Path(argv[1]) if len(argv) > 1 else Path(__file__).resolve().parents[1] / "public/resume"
    output_dir.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory() as temporary:
        for filename, resume in RESUMES.items():
            html_file = Path(temporary) / filename.replace(".pdf", ".html")
            html_file.write_text(render_resume(resume), encoding="utf-8")
            output_file = output_dir / filename
            run([browser, "--headless", "--disable-gpu", "--no-sandbox", "--no-pdf-header-footer",
                 f"--print-to-pdf={output_file}", html_file.as_uri()], check=True, capture_output=True)
            pages = output_file.read_bytes().count(b"/Type /Page\n")
            if pages != 1:
                raise SystemExit(f"{output_file} has {pages} pages, a resume is one page: shorten it")
            print(output_file)
    # The address the site links to, and that people have saved.
    copyfile(output_dir / "Victor_Chang_FullStack.pdf", output_dir / "Victor_Chang_Resume.pdf")


if __name__ == "__main__":
    main()
