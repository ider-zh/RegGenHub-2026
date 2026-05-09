const { setupTestEnv, closeTestDb, request } = require('./testHelper');
const applicationController = require('../src/controllers/applicationController');

describe('Numbering Rules Tests', () => {
  let app, db;

  beforeEach(async () => {
    const env = setupTestEnv();
    app = env.app;
    db = env.db;

    // Set cooldown to 0 for tests
    applicationController.setCooldownSeconds(0);

    // Seed data
    db.prepare("INSERT INTO projects (code, name) VALUES ('PROJ01', 'Project 01')").run();
    db.prepare("INSERT INTO projects (code, name) VALUES ('PROJ02', 'Project 02')").run();
    db.prepare("INSERT INTO number_types (type_code, type_name) VALUES ('TD', 'Technical Document')").run();
    db.prepare("INSERT INTO tech_classes (code, name, category) VALUES ('BOM', 'Bill of Materials', 'DMR')").run();
    db.prepare("INSERT INTO tech_classes (code, name, category) VALUES ('CTD', 'CTD Document', 'CTD')").run();
  });

  afterEach(() => {
    closeTestDb(db);
  });

  test('DMR numbering rule: {tech_class}-{keyword}-{project_code}-{2-digit-serial}', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({
        applicant_name: 'User 1',
        project_code: 'PROJ01',
        number_type: 'TD',
        category: 'DMR',
        tech_class: 'BOM',
        keyword: 'KWD1'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.full_number).toBe('BOM-KWD1-PROJ01-01');
    expect(res.body.data.serial_number).toBe(1);
  });

  test('DMR serial increments within scope (tech_class, keyword, project_code)', async () => {
    // First application
    await request(app).post('/api/applications').send({
      applicant_name: 'User 1',
      project_code: 'PROJ01',
      number_type: 'TD',
      category: 'DMR',
      tech_class: 'BOM',
      keyword: 'KWD1'
    });

    // Second application in same scope
    const res2 = await request(app).post('/api/applications').send({
      applicant_name: 'User 1',
      project_code: 'PROJ01',
      number_type: 'TD',
      category: 'DMR',
      tech_class: 'BOM',
      keyword: 'KWD1'
    });

    expect(res2.body.data.full_number).toBe('BOM-KWD1-PROJ01-02');
    expect(res2.body.data.serial_number).toBe(2);

    // Application in different scope (different keyword)
    const res3 = await request(app).post('/api/applications').send({
      applicant_name: 'User 1',
      project_code: 'PROJ01',
      number_type: 'TD',
      category: 'DMR',
      tech_class: 'BOM',
      keyword: 'KWD2'
    });
    expect(res3.body.data.full_number).toBe('BOM-KWD2-PROJ01-01');
  });

  test('DHF numbering rule: DHF-{project_code}-{dev_phase}-{subsystem}-{4-digit-serial}', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({
        applicant_name: 'User 1',
        project_code: 'PROJ01',
        number_type: 'TD',
        category: 'DHF',
        dev_phase: 'P1',
        subsystem: 'SYS1'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.full_number).toBe('DHF-PROJ01-P1-SYS1-0001');
  });

  test('DHF serial increments within scope (project_code)', async () => {
    await request(app).post('/api/applications').send({
      applicant_name: 'User 1',
      project_code: 'PROJ01',
      number_type: 'TD',
      category: 'DHF',
      dev_phase: 'P1',
      subsystem: 'SYS1'
    });

    const res2 = await request(app).post('/api/applications').send({
      applicant_name: 'User 1',
      project_code: 'PROJ01',
      number_type: 'TD',
      category: 'DHF',
      dev_phase: 'P2', // Different phase, but scope is project_code
      subsystem: 'SYS2'  // Different subsystem
    });

    expect(res2.body.data.full_number).toBe('DHF-PROJ01-P2-SYS2-0002');
  });

  test('CTD numbering rule: {tech_class}-{keyword}-{2-digit-serial}', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({
        applicant_name: 'User 1',
        project_code: 'PROJ01', // project_code is provided but not in CTD format
        number_type: 'TD',
        category: 'CTD',
        tech_class: 'CTD',
        keyword: 'KWD1'
      });

    expect(res.status).toBe(200);
    expect(res.body.data.full_number).toBe('CTD-KWD1-01');
  });

  test('Secondary serial is appended if provided', async () => {
    const res = await request(app)
      .post('/api/applications')
      .send({
        applicant_name: 'User 1',
        project_code: 'PROJ01',
        number_type: 'TD',
        category: 'DMR',
        tech_class: 'BOM',
        keyword: 'KWD1',
        secondary_serial: 5
      });

    expect(res.body.data.full_number).toBe('BOM-KWD1-PROJ01-01-05');
  });
});
