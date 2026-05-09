const { setupTestEnv, generateAdminToken, createAdminInDb, closeTestDb, request } = require('./testHelper');

describe('Metadata Extensions API Tests', () => {
  let app, db, adminToken;

  beforeEach(async () => {
    const env = setupTestEnv();
    app = env.app;
    db = env.db;
    await createAdminInDb(db);
    adminToken = generateAdminToken();
    
    // Seed initial metadata
    db.prepare("INSERT INTO subsystems (code, description) VALUES ('TEST_SUB', 'Test Subsystem')").run();
    db.prepare("INSERT INTO tech_classes (code, name, category) VALUES ('TEST_TECH', 'Test Tech', 'DMR')").run();
  });

  afterEach(() => {
    closeTestDb(db);
  });

  describe('Subsystem Update (Admin)', () => {
    test('should update an existing subsystem', async () => {
      const subsystem = db.prepare("SELECT id FROM subsystems WHERE code = 'TEST_SUB'").get();
      
      const res = await request(app)
        .put(`/api/metadata/subsystems/${subsystem.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'Updated Description' });
      
      expect(res.status).toBe(200);
      expect(res.body.data.description).toBe('Updated Description');
      
      const updated = db.prepare("SELECT description FROM subsystems WHERE id = ?").get(subsystem.id);
      expect(updated.description).toBe('Updated Description');
    });

    test('should return 404 for non-existent subsystem', async () => {
      const res = await request(app)
        .put('/api/metadata/subsystems/999')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ description: 'Updated Description' });
      
      expect(res.status).toBe(404);
    });
  });

  describe('Tech Class Update (Admin)', () => {
    test('should update an existing tech class', async () => {
      const techClass = db.prepare("SELECT id FROM tech_classes WHERE code = 'TEST_TECH'").get();
      
      const res = await request(app)
        .put(`/api/metadata/tech-classes/${techClass.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Updated Name', category: 'CTD' });
      
      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe('Updated Name');
      expect(res.body.data.category).toBe('CTD');
    });
  });

  describe('Subsystem Request (User)', () => {
    test('should return 403 if allow_request_subsystem is false', async () => {
      db.prepare("UPDATE system_settings SET setting_value = 'false' WHERE setting_key = 'allow_request_subsystem'").run();
      
      const res = await request(app)
        .post('/api/metadata/subsystems/request')
        .send({ code: 'NEW_SUB', description: 'New Subsystem' });
      
      expect(res.status).toBe(403);
    });

    test('should succeed if allow_request_subsystem is true', async () => {
      db.prepare("UPDATE system_settings SET setting_value = 'true' WHERE setting_key = 'allow_request_subsystem'").run();
      
      const res = await request(app)
        .post('/api/metadata/subsystems/request')
        .send({ code: 'NEW_SUB', description: 'New Subsystem', applicant_name: 'test_user' });
      
      expect(res.status).toBe(200);
      expect(res.body.data.code).toBe('NEW_SUB');
      
      const req = db.prepare("SELECT * FROM subsystem_requests WHERE code = 'NEW_SUB'").get();
      expect(req).toBeDefined();
      expect(req.user_id).toBe('test_user');
    });

    test('should return 409 if subsystem code already exists in subsystems table', async () => {
      db.prepare("UPDATE system_settings SET setting_value = 'true' WHERE setting_key = 'allow_request_subsystem'").run();
      
      const res = await request(app)
        .post('/api/metadata/subsystems/request')
        .send({ code: 'TEST_SUB', description: 'Already Exists' });
      
      expect(res.status).toBe(409);
    });
  });

  describe('Tech Class Request (User)', () => {
    test('should succeed if allow_request_tech_class is true', async () => {
      db.prepare("UPDATE system_settings SET setting_value = 'true' WHERE setting_key = 'allow_request_tech_class'").run();
      
      const res = await request(app)
        .post('/api/metadata/tech-classes/request')
        .send({ code: 'NEW_TECH', name: 'New Tech', category: 'DMR' });
      
      expect(res.status).toBe(200);
      
      const req = db.prepare("SELECT * FROM tech_class_requests WHERE code = 'NEW_TECH'").get();
      expect(req).toBeDefined();
    });
  });
});
