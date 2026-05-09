import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { projectAPI, numberTypeAPI, metadataAPI } from '../services';
import type { Project, NumberType, SubsystemRequest, TechClassRequest } from '../services';
import { Layout } from '../components/Layout';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Input } from '../components/ui/input';
import { formatBeijingTime } from '@/utils/timezone';

export function ReviewPage() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'projects' | 'numberTypes' | 'subsystems' | 'techClasses'>('projects');
  const [pendingProjects, setPendingProjects] = useState<Project[]>([]);
  const [pendingNumberTypes, setPendingNumberTypes] = useState<NumberType[]>([]);
  const [pendingSubsystems, setPendingSubsystems] = useState<SubsystemRequest[]>([]);
  const [pendingTechClasses, setPendingTechClasses] = useState<TechClassRequest[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState<number | null>(null);

  useEffect(() => {
    const isAdmin = localStorage.getItem('isAdmin') === 'true';
    if (!isAdmin) {
      navigate('/admin/login');
      return;
    }
    loadData();
  }, [navigate]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [projectsRes, numberTypesRes, subsystemsRes, techClassesRes] = await Promise.all([
        projectAPI.getPending(),
        numberTypeAPI.getPending(),
        metadataAPI.getPendingSubsystems(),
        metadataAPI.getPendingTechClasses(),
      ]);
      setPendingProjects((projectsRes as { data: Project[] }).data || []);
      setPendingNumberTypes((numberTypesRes as { data: NumberType[] }).data || []);
      setPendingSubsystems((subsystemsRes as { data: SubsystemRequest[] }).data || []);
      setPendingTechClasses((techClassesRes as { data: TechClassRequest[] }).data || []);
    } catch (err) {
      console.error('加载数据失败', err);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = async (id: number, type: 'project' | 'numberType' | 'subsystem' | 'techClass', status: 'approved' | 'rejected') => {
    setProcessing(id);
    try {
      if (type === 'project') {
        await projectAPI.review(id, { status, reviewer_note: reviewNotes[id] || '' });
      } else if (type === 'numberType') {
        await numberTypeAPI.review(id, { status, reviewer_note: reviewNotes[id] || '' });
      } else if (type === 'subsystem') {
        await metadataAPI.reviewSubsystem(id, { status, reviewer_note: reviewNotes[id] || '' });
      } else if (type === 'techClass') {
        await metadataAPI.reviewTechClass(id, { status, reviewer_note: reviewNotes[id] || '' });
      }
      
      setReviewNotes(prev => {
        const next = { ...prev };
        delete next[id];
        return next;
      });
      loadData();
    } catch (err) {
      console.error('审核失败', err);
    } finally {
      setProcessing(null);
    }
  };

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">加载中...</div>;
  }

  return (
    <Layout>
      <div className="max-w-7xl mx-auto p-6">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">审核管理</h2>
        {/* Tab 切换 */}
        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
          <Button
            variant={activeTab === 'projects' ? 'default' : 'outline'}
            onClick={() => setActiveTab('projects')}
            className="whitespace-nowrap"
          >
            项目代号审核
            {pendingProjects.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingProjects.length}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === 'numberTypes' ? 'default' : 'outline'}
            onClick={() => setActiveTab('numberTypes')}
            className="whitespace-nowrap"
          >
            编号类型审核
            {pendingNumberTypes.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingNumberTypes.length}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === 'subsystems' ? 'default' : 'outline'}
            onClick={() => setActiveTab('subsystems')}
            className="whitespace-nowrap"
          >
            子系统审核
            {pendingSubsystems.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingSubsystems.length}</Badge>
            )}
          </Button>
          <Button
            variant={activeTab === 'techClasses' ? 'default' : 'outline'}
            onClick={() => setActiveTab('techClasses')}
            className="whitespace-nowrap"
          >
            技术类别审核
            {pendingTechClasses.length > 0 && (
              <Badge variant="destructive" className="ml-2">{pendingTechClasses.length}</Badge>
            )}
          </Button>
        </div>

        {/* 项目代号审核列表 */}
        {activeTab === 'projects' && (
          <Card>
            <CardHeader>
              <CardTitle>待审核项目代号申请</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingProjects.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">暂无待审核的项目申请</div>
              ) : (
                <div className="space-y-4">
                  {pendingProjects.map((project) => (
                    <div key={project.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">项目代号: <Badge>{project.project_code}</Badge></div>
                          <div className="text-sm text-muted-foreground mt-1">项目名称: {project.project_name}</div>
                          <div className="text-sm text-muted-foreground">申请人: {project.user_id}</div>
                          <div className="text-sm text-muted-foreground">申请时间: {formatBeijingTime(project.created_at)}</div>
                        </div>
                        <Badge variant="default">待审核</Badge>
                      </div>
                      
                      <div className="space-y-2">
                        <Input
                          placeholder="审核备注 (可选)"
                          value={reviewNotes[project.id] || ''}
                          onChange={(e) => setReviewNotes(prev => ({ ...prev, [project.id]: e.target.value }))}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleReview(project.id, 'project', 'approved')}
                            loading={processing === project.id}
                          >
                            ✓ 通过
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleReview(project.id, 'project', 'rejected')}
                            loading={processing === project.id}
                          >
                            ✗ 拒绝
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 编号类型审核列表 */}
        {activeTab === 'numberTypes' && (
          <Card>
            <CardHeader>
              <CardTitle>待审核编号类型申请</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingNumberTypes.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">暂无待审核的编号类型申请</div>
              ) : (
                <div className="space-y-4">
                  {pendingNumberTypes.map((nt) => (
                    <div key={nt.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">类型代码: <Badge>{nt.type_code}</Badge></div>
                          <div className="text-sm text-muted-foreground mt-1">类型名称: {nt.type_name}</div>
                          {nt.description && <div className="text-sm text-muted-foreground">描述: {nt.description}</div>}
                          <div className="text-sm text-muted-foreground">申请人: {nt.user_id}</div>
                          <div className="text-sm text-muted-foreground">申请时间: {formatBeijingTime(nt.created_at)}</div>
                        </div>
                        <Badge variant="default">待审核</Badge>
                      </div>
                      
                      <div className="space-y-2">
                        <Input
                          placeholder="审核备注 (可选)"
                          value={reviewNotes[nt.id] || ''}
                          onChange={(e) => setReviewNotes(prev => ({ ...prev, [nt.id]: e.target.value }))}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleReview(nt.id, 'numberType', 'approved')}
                            loading={processing === nt.id}
                          >
                            ✓ 通过
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleReview(nt.id, 'numberType', 'rejected')}
                            loading={processing === nt.id}
                          >
                            ✗ 拒绝
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 子系统审核列表 */}
        {activeTab === 'subsystems' && (
          <Card>
            <CardHeader>
              <CardTitle>待审核子系统申请</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingSubsystems.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">暂无待审核的子系统申请</div>
              ) : (
                <div className="space-y-4">
                  {pendingSubsystems.map((sub) => (
                    <div key={sub.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">子系统代码: <Badge>{sub.code}</Badge></div>
                          <div className="text-sm text-muted-foreground mt-1">描述: {sub.description}</div>
                          <div className="text-sm text-muted-foreground">申请人: {sub.user_id}</div>
                          <div className="text-sm text-muted-foreground">申请时间: {formatBeijingTime(sub.created_at)}</div>
                        </div>
                        <Badge variant="default">待审核</Badge>
                      </div>
                      
                      <div className="space-y-2">
                        <Input
                          placeholder="审核备注 (可选)"
                          value={reviewNotes[sub.id] || ''}
                          onChange={(e) => setReviewNotes(prev => ({ ...prev, [sub.id]: e.target.value }))}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleReview(sub.id, 'subsystem', 'approved')}
                            loading={processing === sub.id}
                          >
                            ✓ 通过
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleReview(sub.id, 'subsystem', 'rejected')}
                            loading={processing === sub.id}
                          >
                            ✗ 拒绝
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* 技术类别审核列表 */}
        {activeTab === 'techClasses' && (
          <Card>
            <CardHeader>
              <CardTitle>待审核技术类别申请</CardTitle>
            </CardHeader>
            <CardContent>
              {pendingTechClasses.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">暂无待审核的技术类别申请</div>
              ) : (
                <div className="space-y-4">
                  {pendingTechClasses.map((tc) => (
                    <div key={tc.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <div>
                          <div className="font-medium">
                            代码: <Badge>{tc.code}</Badge> 
                            <Badge variant="outline" className="ml-2">{tc.category}</Badge>
                          </div>
                          <div className="text-sm text-muted-foreground mt-1">名称: {tc.name}</div>
                          <div className="text-sm text-muted-foreground">申请人: {tc.user_id}</div>
                          <div className="text-sm text-muted-foreground">申请时间: {formatBeijingTime(tc.created_at)}</div>
                        </div>
                        <Badge variant="default">待审核</Badge>
                      </div>
                      
                      <div className="space-y-2">
                        <Input
                          placeholder="审核备注 (可选)"
                          value={reviewNotes[tc.id] || ''}
                          onChange={(e) => setReviewNotes(prev => ({ ...prev, [tc.id]: e.target.value }))}
                        />
                        <div className="flex gap-2">
                          <Button
                            variant="default"
                            size="sm"
                            onClick={() => handleReview(tc.id, 'techClass', 'approved')}
                            loading={processing === tc.id}
                          >
                            ✓ 通过
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleReview(tc.id, 'techClass', 'rejected')}
                            loading={processing === tc.id}
                          >
                            ✗ 拒绝
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  );
}
