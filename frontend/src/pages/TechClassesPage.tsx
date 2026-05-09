import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { metadataAPI } from '../services';
import type { TechClass } from '../services';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';

const CATEGORIES = ['DMR', 'CTD', 'ALL'] as const;

export function TechClassesPage() {
  const navigate = useNavigate();
  const [techClasses, setTechClasses] = useState<TechClass[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTechClass, setNewTechClass] = useState({ code: '', name: '', category: 'DMR' as TechClass['category'] });
  const [processing, setProcessing] = useState<number | null>(null);
  const [editTechClass, setEditTechClass] = useState<TechClass | null>(null);
  const [editForm, setEditForm] = useState({ code: '', name: '', category: 'DMR' as TechClass['category'] });
  const [editError, setEditError] = useState('');

  useEffect(() => {
    if (localStorage.getItem('isAdmin') !== 'true') {
      navigate('/admin/login');
      return;
    }
    loadTechClasses();
  }, [navigate]);

  const loadTechClasses = async () => {
    setLoading(true);
    try {
      const res = await metadataAPI.getTechClasses();
      setTechClasses((res as { data: TechClass[] }).data || []);
    } catch (err) {
      console.error('加载失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    if (!newTechClass.code.trim()) return;
    setProcessing(0);
    try {
      await metadataAPI.addTechClass(newTechClass);
      setNewTechClass({ code: '', name: '', category: 'DMR' });
      setShowCreateForm(false);
      loadTechClasses();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : '创建失败');
    } finally {
      setProcessing(null);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除此技术类别吗?')) return;
    setProcessing(id);
    try {
      await metadataAPI.deleteTechClass(id);
      loadTechClasses();
    } catch (err) {
      console.error('删除失败', err);
    } finally {
      setProcessing(null);
    }
  };

  const handleEditClick = (tc: TechClass) => {
    setEditTechClass(tc);
    setEditForm({ code: tc.code, name: tc.name || '', category: tc.category });
    setEditError('');
  };

  const handleEditSave = async () => {
    if (!editTechClass || !editForm.code.trim()) return;
    setProcessing(editTechClass.id);
    setEditError('');
    try {
      await metadataAPI.updateTechClass(editTechClass.id, {
        code: editForm.code,
        name: editForm.name,
        category: editForm.category,
      });
      setEditTechClass(null);
      loadTechClasses();
    } catch (err: unknown) {
      setEditError(err instanceof Error ? err.message : '更新失败');
    } finally {
      setProcessing(null);
    }
  };

  const handleEditCancel = () => {
    setEditTechClass(null);
    setEditForm({ code: '', name: '', category: 'DMR' });
    setEditError('');
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">技术类别管理</h2>
        <Card className="mb-6">
          <CardHeader>
            <div className="flex justify-between items-center">
              <CardTitle>技术类别列表</CardTitle>
              <Button onClick={() => setShowCreateForm(!showCreateForm)}>
                {showCreateForm ? '取消' : '新建技术类别'}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {showCreateForm && (
              <div className="border rounded-lg p-4 mb-4 space-y-3 bg-blue-50">
                <div className="grid grid-cols-3 gap-3">
                  <Input
                    placeholder="技术类别代码 *"
                    value={newTechClass.code}
                    onChange={(e) => setNewTechClass(prev => ({ ...prev, code: e.target.value }))}
                    required
                  />
                  <Input
                    placeholder="技术类别名称 (可选)"
                    value={newTechClass.name}
                    onChange={(e) => setNewTechClass(prev => ({ ...prev, name: e.target.value }))}
                  />
                  <Select
                    value={newTechClass.category}
                    onValueChange={(value) => setNewTechClass(prev => ({ ...prev, category: value as TechClass['category'] }))}
                  >
                    <SelectTrigger className="bg-white">
                      <SelectValue placeholder="分类" />
                    </SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map(cat => (
                        <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={handleCreate} loading={processing === 0}>
                  创建
                </Button>
              </div>
            )}

            {editTechClass && (
              <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
                  <h2 className="text-xl font-semibold mb-4">编辑技术类别</h2>
                  <div className="space-y-3">
                    <Input
                      placeholder="技术类别代码 *"
                      value={editForm.code}
                      onChange={(e) => setEditForm(prev => ({ ...prev, code: e.target.value }))}
                      required
                    />
                    <Input
                      placeholder="技术类别名称"
                      value={editForm.name}
                      onChange={(e) => setEditForm(prev => ({ ...prev, name: e.target.value }))}
                    />
                    <div className="space-y-1">
                      <label className="text-sm font-medium">分类</label>
                      <Select
                        value={editForm.category}
                        onValueChange={(value) => setEditForm(prev => ({ ...prev, category: value as TechClass['category'] }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="分类" />
                        </SelectTrigger>
                        <SelectContent>
                          {CATEGORIES.map(cat => (
                            <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    {editError && <div className="text-red-600 text-sm">{editError}</div>}
                  </div>
                  <div className="flex justify-end gap-2 mt-6">
                    <Button variant="outline" onClick={handleEditCancel}>
                      取消
                    </Button>
                    <Button onClick={handleEditSave} loading={processing === editTechClass.id}>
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
                    <th className="h-12 px-4 text-left font-medium whitespace-nowrap">名称</th>
                    <th className="h-12 px-4 text-left font-medium whitespace-nowrap">分类</th>
                    <th className="h-12 px-4 text-left font-medium whitespace-nowrap">操作</th>
                  </tr>
                </thead>
                <tbody>
                  {techClasses.map(tc => (
                    <tr key={tc.id} className="border-b hover:bg-muted/50">
                      <td className="p-4 whitespace-nowrap"><Badge>{tc.code}</Badge></td>
                      <td className="p-4 whitespace-nowrap">{tc.name || '-'}</td>
                      <td className="p-4 whitespace-nowrap">
                        <Badge variant="secondary">{tc.category}</Badge>
                      </td>
                      <td className="p-4 whitespace-nowrap">
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleEditClick(tc)}
                          >
                            编辑
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(tc.id)}
                            loading={processing === tc.id}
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
