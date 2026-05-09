# Project Renaming Design: RegGenHub-2026

## 1. Overview
The project currently known as `RegGenHub-2026` will be renamed to `RegGenHub-2026`. This change reflects its focus on regulatory numbering for DHF (Design History File) and DMR (Device Master Record) documents while maintaining a functional and minimalist brand identity.

## 2. Renaming Scope
The rename will be applied comprehensively to ensure consistency across the codebase, documentation, and deployment configurations.

### 2.1 Repository & Documentation
- Update repository naming convention.
- Update `README.md`, `DEPLOY.md`, and `IMPLEMENTATION_SUMMARY.md`.
- Update all documentation files in `docs/`.

### 2.2 Project Metadata & Configuration
- Update `package.json` names in root, `backend/`, and `frontend/`.
- Update `docker-compose.yml` and `docker-compose.prod.yml` service names and configurations.
- Update `Dockerfile` metadata.
- Update GitHub Actions workflow configurations in `.github/workflows/`.

### 2.3 Internal References
- Systematic search-and-replace of the string `RegGenHub-2026` with `RegGenHub-2026` across all files.

## 3. Implementation Steps
1. **Prepare:** Ensure the workspace is clean.
2. **Execute:**
   - Rename project metadata in all `package.json` files.
   - Perform global search-and-replace for the old string.
   - Update Docker and CI/CD configurations.
   - Update all markdown documentation files.
3. **Verify:**
   - Run tests to ensure the renaming did not break any functionality.
   - Verify build and linting processes still pass.

## 4. Risks & Mitigations
- **Broken References:** Global search-and-replace carries a risk of breaking references. The verification phase (running tests, build checks) will be the primary mitigation.
- **External Dependencies:** Ensure any CI/CD variables (e.g., Docker registry names) that were tied to the old name are evaluated for impact.

## 5. Review
- User to review this design before implementation commences.
