from pathlib import Path
from pptx import Presentation

ROOT = Path(__file__).resolve().parent.parent
OUTPUT = ROOT / "docs" / "Gruve-Observability-Overview.pptx"
OUTPUT.parent.mkdir(parents=True, exist_ok=True)

prs = Presentation()

slide = prs.slides.add_slide(prs.slide_layouts[0])
slide.shapes.title.text = "Gruve Observability Platform"
slide.placeholders[1].text = "AI-guided onboarding | Real-time cost controls | OTEL-native stack"

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Step 0: Access & Launch"
body = slide.shapes.placeholders[1].text_frame
body.text = "VPN: Cisco AnyConnect -> New Jersey profile -> ping 10.7.254.20"
for line in [
    "Home Service (30080) - admin/admin for JWT + catalog",
    "Smart Observe (30081) - reuse JWT for metrics onboarding",
    "MCP Query (30082) - MCP tools, PromQL workbench",
    "Grafana (30083) - admin/admin, pre-wired dashboards",
    "System Diagram - http://10.7.254.20:30080/system-diagram",
]:
    p = body.add_paragraph()
    p.text = line
    p.level = 1

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Fast Start Checklist"
body = slide.shapes.placeholders[1].text_frame
steps = [
    "Clone -> git clone https://github.com/ag9ggaurav/observer-simple.git",
    "kubectl context -> ensure cluster access",
    "cd platform-service-v2/k8s",
    "kubectl apply -f namespace.yaml && kubectl apply -f .",
    "kubectl wait --for=condition=ready pod -n platform-services --all",
    "Open NodePort URLs from launch table",
]
body.text = steps[0]
for step in steps[1:]:
    p = body.add_paragraph()
    p.text = step
    p.level = 1

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Platform Surfaces"
body = slide.shapes.placeholders[1].text_frame
surfaces = [
    "Home Service - Go + React UI for auth, service catalog, topology",
    "Smart Observe - Go + React + Postgres for onboarding, cost & lifecycle",
    "MCP Query - FastAPI + React for MCP tools, anomalies, PromQL",
]
body.text = surfaces[0]
for s in surfaces[1:]:
    p = body.add_paragraph()
    p.text = s
    p.level = 1

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Feature Highlights"
body = slide.shapes.placeholders[1].text_frame
body.text = "Metrics lifecycle: naming guardrails, approvals, auto cost math"
for line in [
    "AI + automation: Isolation Forest, Prophet, Z-Score, alert helpers",
    "Ops-grade: JWT auth, Grafana bundles, RBAC, sane requests/limits",
    "GPU aware: NVIDIA DCGM integration via OTEL pipeline",
]:
    p = body.add_paragraph()
    p.text = line
    p.level = 1

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Reference Architecture"
body = slide.shapes.placeholders[1].text_frame
body.text = "Browser -> Home Service (React+Go) -> Platform API"
for line in [
    "Branches to Smart Observe + MCP Query services",
    "OTEL Agent (DaemonSet) -> OTEL Gateway -> Prometheus -> Grafana",
    "NVIDIA DCGM exporter feeds GPU metrics into the same pipeline",
]:
    p = body.add_paragraph()
    p.text = line
    p.level = 1

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Deploy & Operate"
body = slide.shapes.placeholders[1].text_frame
body.text = "Helm full stack: helm install custom-metrics ./helm --set deployPrometheus=true --set deployGrafana=true"
for line in [
    "Use existing monitoring by toggling deployPrometheus/deployGrafana false",
    "Scripts: rebuild-all-services.sh, cleanup-and-restart.sh, test-services.sh",
    "HPAs cover OTEL gateway + platform API; scale via kubectl scale when needed",
]:
    p = body.add_paragraph()
    p.text = line
    p.level = 1

slide = prs.slides.add_slide(prs.slide_layouts[1])
slide.shapes.title.text = "Developer & API Shortcuts"
body = slide.shapes.placeholders[1].text_frame
body.text = "Backend dev: go run ./platform-service-v2/svcs/home-service/backend"
for line in [
    "Frontend dev: npm start inside platform-service-v2/svcs/home-service/frontend",
    "Docker Compose: platform-service-v2/docker-compose up --build",
    "Auth curl: POST /api/v1/auth/login (admin/admin) -> reuse JWT",
    "MCP curl: POST /api/v1/mcp with tools/call -> query_metrics",
]:
    p = body.add_paragraph()
    p.text = line
    p.level = 1

prs.save(OUTPUT)
print(f"Slide deck saved to {OUTPUT}")
