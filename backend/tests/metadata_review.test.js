const { setupTestEnv, generateAdminToken, createAdminInDb, closeTestDb, request } = require('./testHelper');

describe('Metadata Review API Tests', () => {
  let app, db, adminToken;

  beforeEach(async () => {
    const env = setupTestEnv();
    app = env.app;
    db = env.db;
    await createAdminInDb(db);
    adminToken = generateAdminToken();
    
    // Seed pending requests
    db.prepare("INSERT INTO subsystem_requests (user_id, code, description, status) VALUES ('user1', 'PEND_SUB', 'Pending Subsystem', 'pending')").run();
    db.prepare("INSERT INTO tech_class_requests (user_id, code, name, category, status) VALUES ('user2', 'PEND_TECH', 'Pending Tech', 'DMR', 'pending')").run();
  });

  afterEach(() => {
    closeTestDb(db);
  });

  describe('Pending Subsystems (Admin)', () => {
    test('should fetch all pending subsystem requests', async () => {
      const res = await request(app)
        .get('/api/metadata/subsystems/pending')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(res.status).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].code).toBe('PEND_SUB');
    });

    test('should return 401 if not authorized', async () => {
      const res = await request(app)
        .get('/api/metadata/subsystems/pending');
      
      expect(res.status).toBe(401);
    });
  });

  describe('Review Subsystem (Admin)', () => {
    test('should approve a subsystem request', async () => {
      const req = db.prepare("SELECT id FROM subsystem_requests WHERE code = 'PEND_SUB'").get();
      
      const res = await request(app)
        .post(`/api/metadata/subsystems/review/${req.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'approved', reviewer_note: 'Looks good' });
      
      expect(res.status).toBe(200);
      
      // Check request status
      const updatedReq = db.prepare("SELECT * FROM subsystem_requests WHERE id = ?").get(req.id);
      expect(updatedReq.status).toBe('approved');
      expect(updatedReq.reviewer_note).toBe('Looks good');
      expect(updatedReq.reviewed_at).toBeDefined();
      
      // Check insertion into subsystems table
      const subsystem = db.prepare("SELECT * FROM subsystems WHERE code = 'PEND_SUB'").get();
      expect(subsystem).toBeDefined();
      expect(subsystem.description).toBe('Pending Subsystem');
    });

    test('should reject a subsystem request', async () => {
      const req = db.prepare("SELECT id FROM subsystem_requests WHERE code = 'PEND_SUB'").get();
      
      const res = await request(app)
        .post(`/api/metadata/subsystems/review/${req.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'rejected', reviewer_note: 'Bad code' });
      
      expect(res.status).toBe(200);
      
      const updatedReq = db.prepare("SELECT * FROM subsystem_requests WHERE id = ?").get(req.id);
      expect(updatedReq.status).toBe('rejected');
      
      const subsystem = db.prepare("SELECT * FROM subsystems WHERE code = 'PEND_SUB'").get();
      expect(subsystem).toBeUndefined();
    });

    test('should return 400 for invalid status', async () => {
      const req = db.prepare("SELECT id FROM subsystem_requests WHERE code = 'PEND_SUB'").get();
      
      const res = await request(app)
        .post(`/api/metadata/subsystems/review/${req.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'invalid' });
      
      expect(res.status).toBe(400);
    });
  });

  describe('Pending Tech Classes (Admin)', () => {
    test('should fetch all pending tech class requests', async () => {
      const res = await request(app)
        .get('/api/metadata/tech-classes/pending')
        .set('Authorization', `Bearer ${adminToken}`);
      
      expect(res.status).toBe(200);
      expect(res.body.data.length).toBe(1);
      expect(res.body.data[0].code).toBe('PEND_TECH');
    });
  });

  describe('Review Tech Class (Admin)', () => {
    test('should approve a tech class request', async () => {
      const req = db.prepare("SELECT id FROM tech_class_requests WHERE code = 'PEND_TECH'").get();
      
      const res = await request(app)
        .post(`/api/metadata/tech-classes/review/${req.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ status: 'approved' });
      
      expect(res.status).toBe(200);
      
      const updatedReq = db.prepare("SELECT * FROM tech_class_requests WHERE id = ?").get(req.id);
      expect(updatedReq.status).toBe('approved');
      
      const techClass = db.prepare("SELECT * FROM tech_classes WHERE code = 'PEND_TECH'").get();
      expect(techClass).toBeDefined();
      expect(techClass.name).toBe('Pending Tech');
      expect(techClass.category).toBe('DMR');
    });
  });
});
