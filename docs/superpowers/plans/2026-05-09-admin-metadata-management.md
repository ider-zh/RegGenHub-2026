# Admin Metadata Management & User Proposals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Provide admins with full CRUD for Subsystems and Tech Classes, and enable users to propose new entries for these metadata lists.

**Architecture:** Extend the database with request tables and feature toggles. Implement backend APIs for CRUD, proposal submission, and admin review. Build new admin management pages and integrate proposal modals into the user-facing form.

**Tech Stack:** Node.js (Express), Better-SQLite3, React (TypeScript), Tailwind CSS.

---

### Task 1: Database Schema Migration

**Files:**
- Modify: `backend/src/db/init.js`

- [ ] **Step 1: Create request tables**
Add `subsystem_requests` and `tech_class_requests` tables:
```javascript
db.exec(`
  CREATE TABLE IF NOT EXISTS subsystem_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    code TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    reviewer_note TEXT
  );

  CREATE TABLE IF NOT EXISTS tech_class_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    code TEXT NOT NULL,
    name TEXT NOT NULL,
    category TEXT CHECK(category IN ('DMR', 'CTD', 'ALL')),
    status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    reviewer_note TEXT
  );
`);
```

- [ ] **Step 2: Add feature toggles to `system_settings`**
```javascript
const insertSetting = db.prepare(`
  INSERT OR IGNORE INTO system_settings (setting_key, setting_value, description)
  VALUES (?, ?, ?)
`);
insertSetting.run('allow_request_subsystem', 'false', '允许用户申请新子系统代号');
insertSetting.run('allow_request_tech_class', 'false', '允许用户申请新技术类别');
```

- [ ] **Step 3: Commit changes**
```bash
git add backend/src/db/init.js
git commit -m "db: add metadata request tables and feature toggles"
```

---

### Task 2: Backend - API Extensions (CRUD & Proposals)

**Files:**
- Modify: `backend/src/controllers/metadataController.js`
- Modify: `backend/src/routes/metadata.js`

- [ ] **Step 1: Implement Update (PUT) endpoints**
Add `updateSubsystem` and `updateTechClass` to `metadataController.js`.

- [ ] **Step 2: Implement Proposal (POST) endpoints**
Add `requestSubsystem` and `requestTechClass` to `metadataController.js`. These should check the corresponding `system_settings` before allowing the request.

- [ ] **Step 3: Register routes in `metadata.js`**
```javascript
router.put('/subsystems/:id', authMiddleware, metadataController.updateSubsystem);
router.post('/subsystems/request', metadataController.requestSubsystem);

router.put('/tech-classes/:id', authMiddleware, metadataController.updateTechClass);
router.post('/tech-classes/request', metadataController.requestTechClass);
```

- [ ] **Step 4: Commit changes**
```bash
git add backend/src/controllers/metadataController.js backend/src/routes/metadata.js
git commit -m "feat: extend metadata APIs with updates and proposals"
```

---

### Task 3: Backend - Review APIs & Logic

**Files:**
- Modify: `backend/src/controllers/metadataController.js`
- Modify: `backend/src/routes/metadata.js`

- [ ] **Step 1: Implement Get Pending and Review endpoints**
Add `getPendingSubsystems`, `getPendingTechClasses`, `reviewSubsystem`, and `reviewTechClass` to `metadataController.js`.
Approved requests must be automatically inserted into the master tables.

- [ ] **Step 2: Register routes in `metadata.js`**
```javascript
router.get('/subsystems/pending', authMiddleware, metadataController.getPendingSubsystems);
router.post('/subsystems/review/:id', authMiddleware, metadataController.reviewSubsystem);

router.get('/tech-classes/pending', authMiddleware, metadataController.getPendingTechClasses);
router.post('/tech-classes/review/:id', authMiddleware, metadataController.reviewTechClass);
```

- [ ] **Step 3: Commit changes**
```bash
git add backend/src/controllers/metadataController.js backend/src/routes/metadata.js
git commit -m "feat: add metadata review APIs"
```

---

### Task 4: Frontend - Service & Admin Dashboard Updates

**Files:**
- Modify: `frontend/src/services/metadataService.ts`
- Modify: `frontend/src/pages/AdminDashboard.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Update `metadataService.ts`**
Add methods for update, request, getPending, and review for both Subsystems and Tech Classes.

- [ ] **Step 2: Add navigation links to `AdminDashboard.tsx`**
Add cards/links for "子系统管理" and "技术类别管理".

- [ ] **Step 3: Register new routes in `App.tsx`**
Register `/admin/subsystems` and `/admin/tech-classes`.

- [ ] **Step 4: Commit changes**
```bash
git add frontend/src/services/metadataService.ts frontend/src/pages/AdminDashboard.tsx frontend/src/App.tsx
git commit -m "feat: update frontend services and admin navigation"
```

---

### Task 5: Frontend - Admin Management Pages

**Files:**
- Create: `frontend/src/pages/SubsystemsPage.tsx`
- Create: `frontend/src/pages/TechClassesPage.tsx`

- [ ] **Step 1: Implement `SubsystemsPage.tsx`**
A CRUD page similar to `ProjectsPage.tsx` but for Subsystems.

- [ ] **Step 2: Implement `TechClassesPage.tsx`**
A CRUD page for Technical Classes, including category selection (DMR, CTD, ALL).

- [ ] **Step 3: Commit changes**
```bash
git add frontend/src/pages/SubsystemsPage.tsx frontend/src/pages/TechClassesPage.tsx
git commit -m "feat: add admin management pages for subsystems and tech classes"
```

---

### Task 6: Frontend - Admin Review Page (New Metadata Tabs)

**Files:**
- Modify: `frontend/src/pages/ReviewPage.tsx`

- [ ] **Step 1: Add tabs for Subsystems and Tech Classes**
Update `ReviewPage.tsx` to handle four tabs (Projects, Number Types, Subsystems, Tech Classes).

- [ ] **Step 2: Implement pending lists and review actions**
Display pending metadata requests and implement approve/reject functionality.

- [ ] **Step 3: Commit changes**
```bash
git add frontend/src/pages/ReviewPage.tsx
git commit -m "feat: update review page with metadata proposal support"
```

---

### Task 7: Frontend - User Proposal Modals in ApplicationForm

**Files:**
- Modify: `frontend/src/components/ApplicationForm.tsx`

- [ ] **Step 1: Add "Propose New" buttons**
Add buttons next to Subsystem and Tech Class selectors, visible only if the corresponding `allow_request_*` setting is true.

- [ ] **Step 2: Implement proposal modals**
Create modals/forms to capture the required fields for Subsystem and Tech Class proposals.

- [ ] **Step 3: Commit changes**
```bash
git add frontend/src/components/ApplicationForm.tsx
git commit -m "feat: add metadata proposal modals to application form"
```
