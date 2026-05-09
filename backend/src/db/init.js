const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

// 确保数据目录存在
const dbDir = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(dbDir)) {
  fs.mkdirSync(dbDir, { recursive: true });
}

const dbPath = process.env.DB_PATH || path.join(dbDir, 'app.db');
const db = new Database(dbPath);

// 配置 WAL 模式
db.pragma('journal_mode = WAL');
db.pragma('synchronous = NORMAL');
db.pragma('busy_timeout = 5000');

// 创建项目代号表
db.exec(`
  CREATE TABLE IF NOT EXISTS projects (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT DEFAULT '',
    status TEXT DEFAULT 'approved' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME
  );
`);

// 创建编号类型表
db.exec(`
  CREATE TABLE IF NOT EXISTS number_types (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type_code TEXT UNIQUE NOT NULL,
    type_name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'approved' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_by TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    approved_at DATETIME
  );
`);

// 创建子系统表
db.exec(`
  CREATE TABLE IF NOT EXISTS subsystems (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    description TEXT
  );
`);

// 创建技术类别表
db.exec(`
  CREATE TABLE IF NOT EXISTS tech_classes (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    code TEXT UNIQUE NOT NULL,
    name TEXT,
    category TEXT CHECK(category IN ('DMR', 'CTD', 'ALL'))
  );
`);

// 迁移: 移除 number_types.type_name 的 NOT NULL 约束
// SQLite 不支持直接 DROP CONSTRAINT, 需要重建表
function migrateNumberTypes() {
  try {
    // 检查是否已经迁移过: 如果旧表存在且新表不存在, 需要迁移
    const tableInfo = db.prepare(`
      SELECT sql FROM sqlite_master WHERE type='table' AND name='number_types'
    `).get();

    if (!tableInfo) return; // 表不存在, 等待 CREATE TABLE IF NOT EXISTS 处理

    // 如果表已经迁移过 (type_name 没有 NOT NULL), 跳过
    if (!tableInfo.sql.includes('type_name TEXT NOT NULL')) {
      console.log('number_types table already migrated, skipping');
      return;
    }

    console.log('Migrating number_types table to remove NOT NULL constraint on type_name...');

    // 开始迁移: 重命名旧表
    db.exec(`ALTER TABLE number_types RENAME TO number_types_old`);

    // 创建新表 (移除 NOT NULL)
    db.exec(`
      CREATE TABLE number_types (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        type_code TEXT UNIQUE NOT NULL,
        type_name TEXT DEFAULT '',
        description TEXT,
        status TEXT DEFAULT 'approved' CHECK(status IN ('approved', 'pending', 'rejected')),
        created_by TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        approved_at DATETIME
      )
    `);

    // 复制数据
    db.exec(`
      INSERT INTO number_types (id, type_code, type_name, description, status, created_by, created_at, approved_at)
      SELECT id, type_code, COALESCE(type_name, ''), description, status, created_by, created_at, approved_at
      FROM number_types_old
    `);

    // 删除旧表
    db.exec(`DROP TABLE number_types_old`);

    console.log('number_types table migration completed');
  } catch (err) {
    console.error('Migration error:', err.message);
    // 如果迁移失败 (例如表已经不存在), 尝试恢复
    try {
      db.exec(`DROP TABLE IF EXISTS number_types_old`);
    } catch (e) {
      // 忽略清理错误
    }
  }
}

migrateNumberTypes();

// 迁移: 为 applications 表添加元数据列
function migrateApplications() {
  const columns = db.prepare("PRAGMA table_info(applications)").all();
  const columnNames = columns.map(c => c.name);

  const newColumns = [
    { name: 'category', type: 'TEXT' },
    { name: 'tech_class', type: 'TEXT' },
    { name: 'keyword', type: 'TEXT' },
    { name: 'dev_phase', type: 'TEXT' },
    { name: 'subsystem', type: 'TEXT' },
    { name: 'secondary_serial', type: 'INTEGER' }
  ];

  for (const col of newColumns) {
    if (!columnNames.includes(col.name)) {
      console.log(`Adding column ${col.name} to applications table...`);
      db.exec(`ALTER TABLE applications ADD COLUMN ${col.name} ${col.type}`);
    }
  }
}

// 创建申请记录表
db.exec(`
  CREATE TABLE IF NOT EXISTS applications (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    applicant_name TEXT NOT NULL,
    applicant_type TEXT,
    project_code TEXT NOT NULL,
    number_type TEXT NOT NULL,
    category TEXT,
    tech_class TEXT,
    keyword TEXT,
    dev_phase TEXT,
    subsystem TEXT,
    serial_number INTEGER NOT NULL,
    secondary_serial INTEGER,
    full_number TEXT NOT NULL,
    ip_address TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

migrateApplications();

// 创建用户项目代号申请表
db.exec(`
  CREATE TABLE IF NOT EXISTS project_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    project_code TEXT NOT NULL,
    project_name TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    reviewer_note TEXT
  );
`);

// 创建用户编号类型申请表
db.exec(`
  CREATE TABLE IF NOT EXISTS number_type_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    type_code TEXT NOT NULL,
    type_name TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    reviewer_note TEXT
  );
`);

// 创建用户子系统申请表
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
`);

// 创建用户技术类别申请表
db.exec(`
  CREATE TABLE IF NOT EXISTS tech_class_requests (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id TEXT NOT NULL,
    code TEXT NOT NULL,
    name TEXT,
    category TEXT CHECK(category IN ('DMR', 'CTD', 'ALL')),
    status TEXT DEFAULT 'pending' CHECK(status IN ('approved', 'pending', 'rejected')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    reviewed_at DATETIME,
    reviewer_note TEXT
  );
`);

// 创建管理员表
db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 创建 cap.js 人机验证挑战表
db.exec(`
  CREATE TABLE IF NOT EXISTS cap_challenges (
    token TEXT PRIMARY KEY,
    data TEXT NOT NULL,
    expires INTEGER NOT NULL
  );
`);

// 创建 cap.js 人机验证令牌表
db.exec(`
  CREATE TABLE IF NOT EXISTS cap_tokens (
    key TEXT PRIMARY KEY,
    expires INTEGER NOT NULL
  );
`);

// 创建系统设置表（功能开关）
db.exec(`
  CREATE TABLE IF NOT EXISTS system_settings (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    setting_key TEXT UNIQUE NOT NULL,
    setting_value TEXT NOT NULL,
    description TEXT,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

// 插入预设数据
const insertProject = db.prepare(`
  INSERT OR IGNORE INTO projects (code, name, status, approved_at)
  VALUES (?, ?, 'approved', CURRENT_TIMESTAMP)
`);

const insertNumberType = db.prepare(`
  INSERT OR IGNORE INTO number_types (type_code, type_name, description, status, approved_at)
  VALUES (?, ?, '', 'approved', CURRENT_TIMESTAMP)
`);

const insertSubsystem = db.prepare(`
  INSERT OR IGNORE INTO subsystems (code, description)
  VALUES (?, ?)
`);

const insertTechClass = db.prepare(`
  INSERT OR IGNORE INTO tech_classes (code, name, category)
  VALUES (?, ?, ?)
`);

// 事务插入预设数据
const insertPresets = db.transaction(() => {
  insertProject.run('ALPHA01', 'Alpha Project 01');
  insertProject.run('BETA88', 'Beta Project 88');
  insertProject.run('NOVA02', 'Nova Project 02');

  insertNumberType.run('CR', 'Change Request');
  insertNumberType.run('DCP', 'Design Change Proposal');
  insertNumberType.run('CN', 'Change Notice');
  insertNumberType.run('TD', 'Technical Document');

  // 插入子系统
  insertSubsystem.run('STRU', 'Structural');
  insertSubsystem.run('ELEC', 'Electrical');
  insertSubsystem.run('SOFT', 'Software');
  insertSubsystem.run('MECH', 'Mechanical');

  // 插入技术类别
  insertTechClass.run('File', '随机文件', 'DMR');
  insertTechClass.run('BOM', '清单类', 'DMR');
  insertTechClass.run('DRW', '图纸类', 'DMR');
  insertTechClass.run('Tech', '生产规程类', 'DMR');
  insertTechClass.run('CTD', 'CTD文件', 'CTD');

  // 插入默认功能开关（默认关闭）
  const insertSetting = db.prepare(`
    INSERT OR IGNORE INTO system_settings (setting_key, setting_value, description)
    VALUES (?, ?, ?)
  `);
  insertSetting.run('allow_request_project', 'false', '允许用户申请新项目代号');
  insertSetting.run('allow_request_number_type', 'false', '允许用户申请新编号类型');
  insertSetting.run('allow_request_subsystem', 'false', '允许用户申请新子系统');
  insertSetting.run('allow_request_tech_class', 'false', '允许用户申请新技术类别');
});

insertPresets();

console.log('Database initialized successfully with WAL mode');
console.log('Tables created: projects, number_types, subsystems, tech_classes, applications, project_requests, number_type_requests, subsystem_requests, tech_class_requests, admins, cap_challenges, cap_tokens, system_settings');
console.log('Preset data inserted: 3 projects, 3 number types, 4 subsystems, 5 tech classes, 4 feature toggles');

module.exports = db;
