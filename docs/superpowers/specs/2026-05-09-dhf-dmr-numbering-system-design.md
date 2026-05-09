# Design Spec: DHF/DMR/CTD Numbering System Upgrade

**Date:** 2026-05-09
**Status:** Draft
**Topic:** Upgrading the existing numbering system to support DHF, DMR, and CTD categories with specific formatting rules and administrative metadata management.

## 1. Goal
The system needs to transition from a generic "Number Type" system to a structured, category-based system that handles three distinct document types (DMR, DHF, CTD) with their own metadata and numbering formats.

## 2. Requirements
- **Document Categories:** DMR, DHF, CTD.
- **DMR Rules:** `{TechClass}-{Keyword}-{ProjectCode}-{Serial}-{SecondarySerial}`
    - TechClass: File, BOM, DRW, Tech, etc.
    - Serial: 2-digit.
- **DHF Rules:** `DHF-{ProjectCode}-{Phase}-{Subsystem}-{Serial}-{SecondarySerial}`
    - Phase: M0, M1, M2, M3, M4, M5.
    - Serial: 4-digit.
- **CTD Rules:** `{TechClass}-{Keyword}-{Serial}-{SecondarySerial}`
    - TechClass: CTD, etc.
    - Serial: 2-digit.
    - *Note: Project Code is not included in CTD numbers.*
- **Applicant:** Name must be captured.
- **Admin Interface:**
    - Export application lists.
    - Maintain metadata (Tech Classes, Subsystem Codes, Projects).

## 3. Architecture

### 3.1 Data Model Extensions
The `applications` table will be extended with the following columns:
- `category`: TEXT (DMR, DHF, CTD)
- `tech_class`: TEXT
- `keyword`: TEXT
- `dev_phase`: TEXT
- `subsystem`: TEXT
- `secondary_serial`: INTEGER (nullable)

New configuration tables for metadata:
- `subsystems`: To store pre-defined subsystem codes (STRU, ELEC, etc.).
- `tech_classes`: To store document classes (File, BOM, DRW, CTD, Tech, etc.).

### 3.2 Backend Logic
- **Serial Generation:**
    - Serial numbers will be scoped by `category`, `project_code` (for DMR/DHF), `tech_class`, and `keyword`.
    - DMR and CTD use 2-digit serials (`01`, `02`).
    - DHF uses 4-digit serials (`0001`, `0002`).
- **Validation:**
    - Ensure all required fields for the specific category are present before generating the number.

### 3.3 Frontend Interface
- **Dynamic Form:**
    1. Select `category`.
    2. Category-specific fields appear.
    3. Project selection is required for DMR/DHF, hidden for CTD.
- **Real-time Preview:** Show the generated number format as the user fills the form.
- **Admin Dashboard:**
    - Update tables to display new metadata.
    - Export CSV to include all metadata columns.

## 4. Implementation Details

### 4.1 Number Formatting Logic
- **DMR:** `[tech_class]-[keyword]-[project_code]-[serial]` (Optionally add `-[secondary_serial]`)
- **DHF:** `DHF-[project_code]-[phase]-[subsystem]-[serial]` (Optionally add `-[secondary_serial]`)
- **CTD:** `[tech_class]-[keyword]-[serial]` (Optionally add `-[secondary_serial]`)

### 4.2 Security & Constraints
- Retain existing CAPTCHA verification.
- Retain IP-based rate limiting.

## 5. Success Criteria
- Users can successfully apply for numbers under all three categories.
- Generated numbers follow the exact requested formats.
- Admins can export the full dataset with all metadata.
- Admins can add/remove Tech Classes and Subsystem Codes.
