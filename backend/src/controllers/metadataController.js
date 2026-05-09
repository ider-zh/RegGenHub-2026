const { getDatabase } = require('../db/connection');
const { successResponse, errorResponse } = require('../middlewares/response');

/**
 * 获取子系统列表
 */
function getSubsystems(req, res) {
  try {
    const db = getDatabase();
    const subsystems = db.prepare('SELECT * FROM subsystems ORDER BY code ASC').all();
    return successResponse(res, subsystems);
  } catch (error) {
    console.error('Get subsystems error:', error);
    return errorResponse(res, 500, '获取子系统列表失败');
  }
}

/**
 * 添加子系统 (管理员)
 */
function addSubsystem(req, res) {
  try {
    const { code, description } = req.body;

    if (!code) {
      return errorResponse(res, 400, '子系统代码不能为空');
    }

    const db = getDatabase();
    const result = db.prepare(
      'INSERT INTO subsystems (code, description) VALUES (?, ?)'
    ).run(code, description || '');

    const subsystem = db.prepare('SELECT * FROM subsystems WHERE id = ?').get(result.lastInsertRowid);
    return successResponse(res, subsystem, '子系统添加成功');
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return errorResponse(res, 409, '子系统代码已存在');
    }
    console.error('Add subsystem error:', error);
    return errorResponse(res, 500, '添加子系统失败');
  }
}

/**
 * 删除子系统 (管理员)
 */
function deleteSubsystem(req, res) {
  try {
    const { id } = req.params;
    const db = getDatabase();

    const result = db.prepare('DELETE FROM subsystems WHERE id = ?').run(id);

    if (result.changes === 0) {
      return errorResponse(res, 404, '子系统不存在');
    }

    return successResponse(res, null, '子系统删除成功');
  } catch (error) {
    console.error('Delete subsystem error:', error);
    return errorResponse(res, 500, '删除子系统失败');
  }
}

/**
 * 获取技术类别列表
 */
function getTechClasses(req, res) {
  try {
    const { category } = req.query;
    const db = getDatabase();

    let query = 'SELECT * FROM tech_classes';
    const params = [];

    if (category) {
      query += ' WHERE category = ? OR category = \'ALL\'';
      params.push(category);
    }

    query += ' ORDER BY category ASC, code ASC';

    const techClasses = db.prepare(query).all(...params);
    return successResponse(res, techClasses);
  } catch (error) {
    console.error('Get tech classes error:', error);
    return errorResponse(res, 500, '获取技术类别列表失败');
  }
}

/**
 * 添加技术类别 (管理员)
 */
function addTechClass(req, res) {
  try {
    const { code, name, category } = req.body;

    if (!code) {
      return errorResponse(res, 400, '技术类别代码不能为空');
    }

    if (category && !['DMR', 'CTD', 'ALL'].includes(category)) {
      return errorResponse(res, 400, '无效的类别 (必须是 DMR, CTD 或 ALL)');
    }

    const db = getDatabase();
    const result = db.prepare(
      'INSERT INTO tech_classes (code, name, category) VALUES (?, ?, ?)'
    ).run(code, name || '', category || 'DMR');

    const techClass = db.prepare('SELECT * FROM tech_classes WHERE id = ?').get(result.lastInsertRowid);
    return successResponse(res, techClass, '技术类别添加成功');
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return errorResponse(res, 409, '技术类别代码已存在');
    }
    console.error('Add tech class error:', error);
    return errorResponse(res, 500, '添加技术类别失败');
  }
}

/**
 * 删除技术类别 (管理员)
 */
function deleteTechClass(req, res) {
  try {
    const { id } = req.params;
    const db = getDatabase();

    const result = db.prepare('DELETE FROM tech_classes WHERE id = ?').run(id);

    if (result.changes === 0) {
      return errorResponse(res, 404, '技术类别不存在');
    }

    return successResponse(res, null, '技术类别删除成功');
  } catch (error) {
    console.error('Delete tech class error:', error);
    return errorResponse(res, 500, '删除技术类别失败');
  }
}

/**
 * 更新子系统 (管理员)
 */
function updateSubsystem(req, res) {
  try {
    const { id } = req.params;
    const { code, description } = req.body;

    const db = getDatabase();
    const subsystem = db.prepare('SELECT * FROM subsystems WHERE id = ?').get(id);

    if (!subsystem) {
      return errorResponse(res, 404, '子系统不存在');
    }

    const updateCode = code !== undefined ? code : subsystem.code;
    const updateDesc = description !== undefined ? description : subsystem.description;

    db.prepare(
      'UPDATE subsystems SET code = ?, description = ? WHERE id = ?'
    ).run(updateCode, updateDesc, id);

    const updatedSubsystem = db.prepare('SELECT * FROM subsystems WHERE id = ?').get(id);
    return successResponse(res, updatedSubsystem, '子系统更新成功');
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return errorResponse(res, 409, '子系统代码已存在');
    }
    console.error('Update subsystem error:', error);
    return errorResponse(res, 500, '更新子系统失败');
  }
}

/**
 * 更新技术类别 (管理员)
 */
function updateTechClass(req, res) {
  try {
    const { id } = req.params;
    const { code, name, category } = req.body;

    const db = getDatabase();
    const techClass = db.prepare('SELECT * FROM tech_classes WHERE id = ?').get(id);

    if (!techClass) {
      return errorResponse(res, 404, '技术类别不存在');
    }

    const updateCode = code !== undefined ? code : techClass.code;
    const updateName = name !== undefined ? name : techClass.name;
    const updateCategory = category !== undefined ? category : techClass.category;

    if (updateCategory && !['DMR', 'CTD', 'ALL'].includes(updateCategory)) {
      return errorResponse(res, 400, '无效的类别 (必须是 DMR, CTD 或 ALL)');
    }

    db.prepare(
      'UPDATE tech_classes SET code = ?, name = ?, category = ? WHERE id = ?'
    ).run(updateCode, updateName, updateCategory, id);

    const updatedTechClass = db.prepare('SELECT * FROM tech_classes WHERE id = ?').get(id);
    return successResponse(res, updatedTechClass, '技术类别更新成功');
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return errorResponse(res, 409, '技术类别代码已存在');
    }
    console.error('Update tech class error:', error);
    return errorResponse(res, 500, '更新技术类别失败');
  }
}

/**
 * 用户申请新子系统
 */
async function requestSubsystem(req, res) {
  try {
    const { code, description, capToken } = req.body;
    const userId = req.body.applicant_name || req.body.user_id || 'anonymous';

    if (!code) {
      return errorResponse(res, 400, '子系统代码不能为空');
    }

    const db = getDatabase();

    // 检查开关
    const setting = db.prepare("SELECT setting_value FROM system_settings WHERE setting_key = 'allow_request_subsystem'").get();
    if (!setting || setting.setting_value !== 'true') {
      return errorResponse(res, 403, '当前不允许申请新子系统');
    }

    // 人机验证（如果提供了 capToken）
    if (capToken) {
      const cap = require('../cap');
      const { success } = await cap.validateToken(capToken, { keepToken: false });
      if (!success) {
        return errorResponse(res, 400, '人机验证失败，请重新验证');
      }
    }

    // 检查是否已存在
    const existing = db.prepare('SELECT id FROM subsystems WHERE code = ?').get(code);
    if (existing) {
      return errorResponse(res, 409, '子系统代码已存在');
    }

    const result = db.prepare(
      'INSERT INTO subsystem_requests (user_id, code, description) VALUES (?, ?, ?)'
    ).run(userId, code, description || '');

    const request = db.prepare('SELECT * FROM subsystem_requests WHERE id = ?').get(result.lastInsertRowid);
    return successResponse(res, request, '子系统申请已提交,等待管理员审核');
  } catch (error) {
    console.error('Request subsystem error:', error);
    return errorResponse(res, 500, '申请子系统失败');
  }
}

/**
 * 用户申请新技术类别
 */
async function requestTechClass(req, res) {
  try {
    const { code, name, category, capToken } = req.body;
    const userId = req.body.applicant_name || req.body.user_id || 'anonymous';

    if (!code) {
      return errorResponse(res, 400, '技术类别代码不能为空');
    }

    const db = getDatabase();

    // 检查开关
    const setting = db.prepare("SELECT setting_value FROM system_settings WHERE setting_key = 'allow_request_tech_class'").get();
    if (!setting || setting.setting_value !== 'true') {
      return errorResponse(res, 403, '当前不允许申请新技术类别');
    }

    // 人机验证（如果提供了 capToken）
    if (capToken) {
      const cap = require('../cap');
      const { success } = await cap.validateToken(capToken, { keepToken: false });
      if (!success) {
        return errorResponse(res, 400, '人机验证失败，请重新验证');
      }
    }

    if (category && !['DMR', 'CTD', 'ALL'].includes(category)) {
      return errorResponse(res, 400, '无效的类别 (必须是 DMR, CTD 或 ALL)');
    }

    // 检查是否已存在
    const existing = db.prepare('SELECT id FROM tech_classes WHERE code = ?').get(code);
    if (existing) {
      return errorResponse(res, 409, '技术类别代码已存在');
    }

    const result = db.prepare(
      'INSERT INTO tech_class_requests (user_id, code, name, category) VALUES (?, ?, ?, ?)'
    ).run(userId, code, name || '', category || 'DMR');

    const request = db.prepare('SELECT * FROM tech_class_requests WHERE id = ?').get(result.lastInsertRowid);
    return successResponse(res, request, '技术类别申请已提交,等待管理员审核');
  } catch (error) {
    console.error('Request tech class error:', error);
    return errorResponse(res, 500, '申请技术类别失败');
  }
}

/**
 * 获取待审核的子系统申请 (管理员)
 */
function getPendingSubsystems(req, res) {
  try {
    const db = getDatabase();
    const requests = db.prepare(
      "SELECT * FROM subsystem_requests WHERE status = 'pending' ORDER BY created_at DESC"
    ).all();
    return successResponse(res, requests);
  } catch (error) {
    console.error('Get pending subsystems error:', error);
    return errorResponse(res, 500, '获取待审核子系统申请失败');
  }
}

/**
 * 审核子系统申请 (管理员)
 */
function reviewSubsystem(req, res) {
  const { id } = req.params;
  const { status, reviewer_note } = req.body;

  if (!['approved', 'rejected'].includes(status)) {
    return errorResponse(res, 400, '无效的状态 (必须是 approved 或 rejected)');
  }

  const db = getDatabase();

  try {
    const request = db.prepare('SELECT * FROM subsystem_requests WHERE id = ?').get(id);

    if (!request) {
      return errorResponse(res, 404, '子系统申请不存在');
    }

    if (request.status !== 'pending') {
      return errorResponse(res, 400, '该申请已经处理过了');
    }

    const reviewTransaction = db.transaction(() => {
      // 更新申请状态
      db.prepare(
        'UPDATE subsystem_requests SET status = ?, reviewer_note = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(status, reviewer_note || null, id);

      // 如果批准，插入到正式表
      if (status === 'approved') {
        db.prepare(
          'INSERT INTO subsystems (code, description) VALUES (?, ?)'
        ).run(request.code, request.description);
      }
    });

    reviewTransaction();

    return successResponse(res, null, `子系统申请已${status === 'approved' ? '批准' : '驳回'}`);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return errorResponse(res, 409, '子系统代码已存在，无法重复添加');
    }
    console.error('Review subsystem error:', error);
    return errorResponse(res, 500, '审核子系统申请失败');
  }
}

/**
 * 获取待审核的技术类别申请 (管理员)
 */
function getPendingTechClasses(req, res) {
  try {
    const db = getDatabase();
    const requests = db.prepare(
      "SELECT * FROM tech_class_requests WHERE status = 'pending' ORDER BY created_at DESC"
    ).all();
    return successResponse(res, requests);
  } catch (error) {
    console.error('Get pending tech classes error:', error);
    return errorResponse(res, 500, '获取待审核技术类别申请失败');
  }
}

/**
 * 审核技术类别申请 (管理员)
 */
function reviewTechClass(req, res) {
  const { id } = req.params;
  const { status, reviewer_note } = req.body;

  if (!['approved', 'rejected'].includes(status)) {
    return errorResponse(res, 400, '无效的状态 (必须是 approved 或 rejected)');
  }

  const db = getDatabase();

  try {
    const request = db.prepare('SELECT * FROM tech_class_requests WHERE id = ?').get(id);

    if (!request) {
      return errorResponse(res, 404, '技术类别申请不存在');
    }

    if (request.status !== 'pending') {
      return errorResponse(res, 400, '该申请已经处理过了');
    }

    const reviewTransaction = db.transaction(() => {
      // 更新申请状态
      db.prepare(
        'UPDATE tech_class_requests SET status = ?, reviewer_note = ?, reviewed_at = CURRENT_TIMESTAMP WHERE id = ?'
      ).run(status, reviewer_note || null, id);

      // 如果批准，插入到正式表
      if (status === 'approved') {
        db.prepare(
          'INSERT INTO tech_classes (code, name, category) VALUES (?, ?, ?)'
        ).run(request.code, request.name, request.category);
      }
    });

    reviewTransaction();

    return successResponse(res, null, `技术类别申请已${status === 'approved' ? '批准' : '驳回'}`);
  } catch (error) {
    if (error.message && error.message.includes('UNIQUE constraint')) {
      return errorResponse(res, 409, '技术类别代码已存在，无法重复添加');
    }
    console.error('Review tech class error:', error);
    return errorResponse(res, 500, '审核技术类别申请失败');
  }
}

module.exports = {
  getSubsystems,
  addSubsystem,
  deleteSubsystem,
  updateSubsystem,
  getTechClasses,
  addTechClass,
  deleteTechClass,
  updateTechClass,
  requestSubsystem,
  requestTechClass,
  getPendingSubsystems,
  reviewSubsystem,
  getPendingTechClasses,
  reviewTechClass,
};
