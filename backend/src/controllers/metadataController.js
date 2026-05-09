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

module.exports = {
  getSubsystems,
  addSubsystem,
  deleteSubsystem,
  getTechClasses,
  addTechClass,
  deleteTechClass,
};
