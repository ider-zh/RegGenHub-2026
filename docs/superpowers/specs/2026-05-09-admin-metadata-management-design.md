# Design Spec: Admin Metadata Management & User Proposals

**Date:** 2026-05-09
**Status:** Draft
**Topic:** Extending the admin interface for full metadata management and enabling users to propose new subsystems and technical classes.

## 1. Goal
Provide admins with full CRUD capabilities for the new numbering metadata (Subsystems, Tech Classes) and allow users to propose new entries for these lists, following the established pattern for Project Codes.

## 2. Requirements
- **Admin CRUD:**
    - List, Add, Update, and Delete **Subsystems**.
    - List, Add, Update, and Delete **Technical Classes**.
- **User Proposals:**
    - Propose new **Subsystems** (code, description).
    - Propose new **Technical Classes** (code, name, category).
- **Review System:**
    - Admins can approve or reject proposals for Subsystems and Technical Classes.
- **Feature Control:**
    - Admins can toggle whether users are allowed to propose new metadata via system settings.

## 3. Architecture

### 3.1 Data Model
New tables for tracking requests:
- **`subsystem_requests`**:
    - `id`, `user_id`, `code`, `description`, `status`, `created_at`, `reviewed_at`, `reviewer_note`.
- **`tech_class_requests`**:
    - `id`, `user_id`, `code`, `name`, `category`, `status`, `created_at`, `reviewed_at`, `reviewer_note`.

### 3.2 Backend APIs
- **Metadata CRUD (Extended):**
    - `PUT /api/metadata/subsystems/:id` - Update subsystem.
    - `PUT /api/metadata/tech-classes/:id` - Update tech class.
- **Proposal APIs:**
    - `POST /api/metadata/subsystems/request` - User proposes a subsystem.
    - `POST /api/metadata/tech-classes/request` - User proposes a tech class.
    - `GET /api/metadata/subsystems/pending` - Admin gets pending proposals.
    - `GET /api/metadata/tech-classes/pending` - Admin gets pending proposals.
- **Review APIs:**
    - `POST /api/metadata/subsystems/review/:id` - Admin reviews subsystem proposal.
    - `POST /api/metadata/tech-classes/review/:id` - Admin reviews tech class proposal.

### 3.3 Frontend Interface
- **Admin Management Pages:**
    - `/admin/subsystems` - Subsystem management.
    - `/admin/tech-classes` - Technical Class management.
- **Admin Review Page:**
    - Add "Subsystem" and "Tech Class" tabs to the existing review interface.
- **User Application Form:**
    - "Propose New" buttons next to Subsystem and Tech Class dropdowns.
    - Modals for submitting proposals.

## 4. Implementation Details

### 4.1 Update Logic
- When a proposal is approved, the data is automatically inserted into the master `subsystems` or `tech_classes` table.

### 4.2 Feature Toggles
New settings in `system_settings`:
- `allow_request_subsystem` (default: false)
- `allow_request_tech_class` (default: false)

## 5. Success Criteria
- Admins can edit existing Subsystems and Tech Classes.
- Users can submit proposals for missing parameters.
- Admins can approve/reject proposals, and approved ones appear in the application form lists.
- System settings correctly control the visibility of proposal buttons.
