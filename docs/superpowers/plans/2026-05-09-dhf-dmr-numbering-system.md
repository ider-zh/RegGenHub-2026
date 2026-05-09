# DHF/DMR/CTD Numbering System Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Upgrade the numbering system to support DHF, DMR, and CTD categories with specific formatting rules and administrative metadata management.

**Architecture:** Extend the existing SQLite schema with document metadata fields and configuration tables. Implement a dynamic, category-driven frontend form. Refactor backend serial number generation to be category-scoped.

**Tech Stack:** Node.js (Express), Better-SQLite3, React (TypeScript), Tailwind CSS.

---

### Task 1: Database Schema Migration

**Files:**
- Modify: `backend/src/db/init.js`

- [ ] **Step 1: Add metadata columns to `applications` table**
Update `db.exec` for `applications` table to include:
```javascript
db.exec(`
  ALTER TABLE applications ADD COLUMN category TEXT;
  ALTER TABLE applications ADD COLUMN tech_class TEXT;
  ALTER TABLE applications ADD COLUMN keyword TEXT;
  ALTER TABLE applications ADD COLUMN dev_phase TEXT;
  ALTER TABLE applications ADD COLUMN subsystem TEXT;
  ALTER TABLE applications ADD COLUMN secondary_serial INTEGER;
`);
```
*Note: Handle existing rows by setting default 'legacy' or null.*

- [ ] **Step 2: Create `subsystems` and `tech_classes` tables**
```javascript
db.exec(`
  CREATE TABLE IF NOT EXISTS subsystems (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    description TEXT
  );
  CREATE TABLE IF NOT EXISTS tech_classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT,
    category TEXT CHECK(category IN ('DMR', 'CTD', 'ALL'))
  );
`);
```

- [ ] **Step 3: Insert default metadata**
```javascript
const insertSubsystem = db.prepare('INSERT OR IGNORE INTO subsystems (code) VALUES (?)');
['STRU', 'ELEC', 'SOFT', 'MECH'].forEach(code => insertSubsystem.run(code));

const insertTechClass = db.prepare('INSERT OR IGNORE INTO tech_classes (code, name, category) VALUES (?, ?, ?)');
insertTechClass.run('File', '随机文件', 'DMR');
insertTechClass.run('BOM', '清单类', 'DMR');
insertTechClass.run('DRW', '图纸类', 'DMR');
insertTechClass.run('Tech', '生产规程类', 'DMR');
insertTechClass.run('CTD', 'CTD文件', 'CTD');
```

- [ ] **Step 4: Commit changes**
```bash
git add backend/src/db/init.js
git commit -m "db: extend schema for DHF/DMR/CTD metadata"
```

---

### Task 2: Backend - Metadata Management APIs

**Files:**
- Create: `backend/src/controllers/metadataController.js`
- Create: `backend/src/routes/metadata.js`
- Modify: `backend/src/app.js`

- [ ] **Step 1: Implement `metadataController.js`**
Create handlers for GET/POST/DELETE for `subsystems` and `tech_classes`.

- [ ] **Step 2: Register metadata routes in `app.js`**
```javascript
const metadataRouter = require('./routes/metadata');
app.use('/api/metadata', metadataRouter);
```

- [ ] **Step 3: Test APIs**
Run: `curl http://localhost:3000/api/metadata/subsystems`
Expected: List of subsystems.

- [ ] **Step 4: Commit changes**
```bash
git add backend/src/controllers/metadataController.js backend/src/routes/metadata.js backend/src/app.js
git commit -m "feat: add metadata management APIs"
```

---

### Task 3: Backend - New Numbering Logic

**Files:**
- Modify: `backend/src/controllers/applicationController.js`
- Create: `backend/tests/numberingRules.test.js`

- [ ] **Step 1: Write failing tests for numbering rules**
Verify DMR, DHF, CTD format and serial increments.

- [ ] **Step 2: Update `generateSerialNumber`**
Modify logic to scope max serial by `category`, `project_code`, `tech_class`, and `keyword`.

- [ ] **Step 3: Update `createApplication`**
Extract new fields from `req.body` and implement formatters:
```javascript
const formatters = {
  DMR: (data, serial) => `${data.tech_class}-${data.keyword}-${data.project_code}-${String(serial).padStart(2, '0')}${data.secondary_serial ? '-' + String(data.secondary_serial).padStart(2, '0') : ''}`,
  DHF: (data, serial) => `DHF-${data.project_code}-${data.dev_phase}-${data.subsystem}-${String(serial).padStart(4, '0')}${data.secondary_serial ? '-' + String(data.secondary_serial).padStart(2, '0') : ''}`,
  CTD: (data, serial) => `${data.tech_class}-${data.keyword}-${String(serial).padStart(2, '0')}${data.secondary_serial ? '-' + String(data.secondary_serial).padStart(2, '0') : ''}`
};
```

- [ ] **Step 4: Run tests and verify**
`npm test backend/tests/numberingRules.test.js`

- [ ] **Step 5: Commit changes**
```bash
git add backend/src/controllers/applicationController.js backend/tests/numberingRules.test.js
git commit -m "feat: implement DHF/DMR/CTD numbering logic"
```

---

### Task 4: Frontend - Refactor Application Form

**Files:**
- Modify: `frontend/src/components/ApplicationForm.tsx`
- Create: `frontend/src/services/metadataService.ts`

- [ ] **Step 1: Create `metadataService.ts`**
Add methods to fetch tech classes and subsystems.

- [ ] **Step 2: Update `ApplicationForm` state**
Add `category`, `tech_class`, `keyword`, `dev_phase`, `subsystem`, `secondary_serial`.

- [ ] **Step 3: Implement dynamic fields**
Render fields based on `formData.category`.
- DMR: Tech Class, Keyword, Project, Secondary Serial.
- DHF: Project, Phase, Subsystem, Secondary Serial.
- CTD: Tech Class, Keyword, Secondary Serial.

- [ ] **Step 4: Add Real-time Preview**
Show the expected number format as the user types.

- [ ] **Step 5: Commit changes**
```bash
git add frontend/src/components/ApplicationForm.tsx frontend/src/services/metadataService.ts
git commit -m "feat: dynamic category-based application form"
```

---

### Task 5: Frontend - Admin & Export Updates

**Files:**
- Modify: `frontend/src/pages/AdminApplicationsPage.tsx`
- Modify: `backend/src/controllers/applicationController.js` (exportCSV)

- [ ] **Step 1: Update Admin Table**
Add columns for Category, Metadata (Tech Class/Subsystem/etc.), and Full Number.

- [ ] **Step 2: Update CSV Export**
Include all new metadata columns in the CSV output.

- [ ] **Step 3: Verify Export**
Download CSV from admin dashboard and check columns.

- [ ] **Step 4: Commit changes**
```bash
git add frontend/src/pages/AdminApplicationsPage.tsx backend/src/controllers/applicationController.js
git commit -m "feat: update admin view and csv export with metadata"
```
