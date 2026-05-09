# RegGenHub-2026 Rename Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rename project from "RegGenHub-2026" to "RegGenHub-2026".

**Architecture:** Systematic search-and-replace of project branding string, metadata, and documentation.

**Tech Stack:** Global text search, package metadata, Docker configs, documentation.

---

### Task 1: Rename Project Metadata

**Files:**
- Modify: `package.json` (root)
- Modify: `frontend/package.json`
- Modify: `backend/package.json`

- [ ] **Step 1: Modify root `package.json`**
Replace `"name": "change-number-system"` with `"name": "reggenhub-2026"`

- [ ] **Step 2: Modify frontend `package.json`**
Replace `"name": "change-number-system-frontend"` (if present) or relevant branding with `reggenhub-2026-frontend`.

- [ ] **Step 3: Modify backend `package.json`**
Replace `"name": "change-number-system-backend"` (if present) or relevant branding with `reggenhub-2026-backend`.

- [ ] **Step 4: Commit**
```bash
git add package.json frontend/package.json backend/package.json
git commit -m "chore: update project names in package.json"
```

### Task 2: Global Search and Replace

**Files:**
- Many files across the repository.

- [ ] **Step 1: Perform Global Search and Replace**
Run the following command to replace all occurrences:
```bash
find . -type f \( -name "*.md" -o -name "*.json" -o -name "*.yml" -o -name "*.js" -o -name "*.ts" -o -name "*.sh" -o -name "Dockerfile" \) -not -path "*/node_modules/*" -not -path "./.git/*" -exec sed -i 's/RegGenHub-2026/RegGenHub-2026/g' {} +
```
*Note: Verify manually if any files were missed or incorrectly replaced.*

- [ ] **Step 2: Verify changes**
Check `README.md` and `DEPLOY.md` to ensure correct replacement.

- [ ] **Step 3: Commit**
```bash
git add .
git commit -m "refactor: rename project to RegGenHub-2026"
```

### Task 3: Update Docker and CI/CD Configs

**Files:**
- Modify: `docker-compose.yml`, `docker-compose.prod.yml`
- Modify: `.github/workflows/docker.yml`

- [ ] **Step 1: Update service names in docker-compose**
Ensure service names and container names reflect `reggenhub-2026`.

- [ ] **Step 2: Update CI/CD env variables**
Update any hardcoded repository names in `.github/workflows/docker.yml` if necessary.

- [ ] **Step 3: Commit**
```bash
git add docker-compose.yml docker-compose.prod.yml .github/workflows/docker.yml
git commit -m "chore: update infrastructure and CI/CD to RegGenHub-2026"
```

### Task 4: Final Validation

- [ ] **Step 1: Verify Build**
Run `npm run build:frontend` and `npm run build:backend` to ensure the rename hasn't broken the build.

- [ ] **Step 2: Run Tests**
Run `npm test` to ensure existing functionality is intact.

- [ ] **Step 3: Final Commit**
```bash
git commit -m "test: verify project rename"
```
