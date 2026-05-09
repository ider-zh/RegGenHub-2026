import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { metadataAPI } from '../services';
import type { Subsystem } from '../services';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';

export function SubsystemsPage() {
  const navigate = useNavigate();
  const [subsystems, setSubsystems] = useState<Subsystem[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newSubsystem, setNewSubsystem] = useState({ code: '', description: '' });
  const [processing, setProcessing] = useState<number | null>(null);
  const [editSubsystem, setEditSubsystem] = useState<Subsystem | null>(null);
  const [editForm, setEditForm] = useState({ code: '', description: '' });
  const [editError, setEditError] = useState('');

  useEffect(() => {
    if (localStorage.getItem('isAdmin') !== 'true') {
      navigate('/admin/login');
      return;
    }
    loadSubsystems();
  }, [navigate]);

  const loadSubsystems = async () => {
    setLoading(true);
    try {
      const res = await metadataAPI.getSubsystems();
      setSubsystems((res as { data: Subsystem[] }).data || []);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newSubsystem.code.trim()) return;
    setProcessing(0);
    try {
      await metadataAPI.addSubsystem(newSubsystem);
      setNewSubsystem({ code: '', description: '' });
      setShowCreateForm(false);
      loadSubsystems();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '创建失败');
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此子系统吗?')) return;
    setProcessing(id);
    try {
      await metadataAPI.deleteSubsystem(id);
      loadSubsystems();
    } catch (err) {
      console.error('删除失败', err);
    } finally {
      setProcessing(null);
    }
  };

  const handleEditClick = (subsystem: Subsystem) => {
    setEditSubsystem(subsystem);
    setEditForm({ code: subsystem.code, description: subsystem.description || '' });
    setEditError('');
  };

  const handleEditSave = async () => {
    if (!editSubsystem || !editForm.code.trim()) return;
    setProcessing(editSubsystem.id);
    setEditError('');
    try {
      await metadataAPI.updateSubsystem(editSubsystem.id, {
        code: editForm.code,
        description: editForm.description,
      });
      setEditSubsystem(null);
      loadSubsystems();
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : '更新失败');
    } finally {
      setProcessing(null);
    }
  };

  const handleEditCancel = () => {
    setEditSubsystem(null);
    setEditForm({ code: '', description: '' });
    setEditError('');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">子系统管理</h2>
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>子系统列表</CardTitle>
              <Button onClick={() => setShowCreateForm(!showCreateForm)}>
                {showCreateForm ? '取消' : '新建子系统'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {showCreateForm && (
              <div className="border rounded-lg p-4 mb-4 space-y-3 bg-blue-50">
                <div className="grid grid-cols-2 gap-3">
                  <Input
                    placeholder="子系统代码 *"
                    value={newSubsystem.code}
                    onChange={(e) => setNewSubsystem(prev => ({ ...prev, code: e.target.value }))}
                    required
                  />
                  <Input
                    placeholder="描述 (可选)"
                    value={newSubsystem.description}
                    onChange={(e) => setNewSubsystem(prev => ({ ...prev, description: e.target.value }))}
                  />
                </div>
                <Button onClick={handleCreate} loading={processing === 0}>
                  创建
                </Button>
              </div>
            )}

            {editSubsystem && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
                  <h2 className="text-xl font-semibold mb-4">编辑子系统</h2>
                  <div className="space-y-3">
                    <Input
                      placeholder="子系统代码 *"
                      value={editForm.code}
                      onChange={(e) => setEditForm(prev => ({ ...prev, code: e.target.value }))}
                      required
                    />
                    <Input
                      placeholder="描述"
                      value={editForm.description}
                      onChange={(e) => setEditForm(prev => ({ ...prev, description: e.target.value }))}
                    />
                    {editError && <div className="text-red-600 text-sm">{editError}</div>}
                  </div>
                  <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={handleEditCancel}>
                      取消
                    </Button>
                    <Button onClick={handleEditSave} loading={processing === editSubsystem.id}>
                      保存
                    </Button>
                  </div>
                </div>
              </div>
            )}

            <div className="overflow-x-auto rounded-md border">
              <table className="w-full">
                <thead className="bg-muted">
                  <tr>
                    <th className="h-12 px-4 text-left font-medium whitespace-nowrap">代码</th>
                    <th className="h-12 px-4 text-left font-medium whitespace-nowrap">描述</th>
                    <th className="h-12 px-4 text-left font-medium whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {subsystems.map(subsystem => (
                    <tr key={subsystem.id} className="border-b hover:bg-muted/50">
                      <td className="p-4 whitespace-nowrap"><Badge>{subsystem.code}</Badge></td>
                      <td className="p-4 whitespace-nowrap">{subsystem.description || '-'}</td>
                      <td className="p-4 whitespace-nowrap">
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(subsystem)}
                          >
                            编辑
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(subsystem.id)}
                            loading={processing === subsystem.id}
                          >
                            删除
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  );
}
