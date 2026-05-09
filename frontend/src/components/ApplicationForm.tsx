import React, { useState, useEffect, useCallback } from 'react';
import { projectAPI, applicationAPI, settingsAPI, metadataAPI } from '../services';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { FilterableProjectSelector } from './FilterableProjectSelector';
import { CapVerification } from './CapVerification';
import { Copy, Check } from 'lucide-react';

interface ProjectItem {
  id: number;
  code: string;
  name: string;
  status: string;
  created_at: string;
}

interface SubsystemItem {
  id: number;
  code: string;
  description?: string;
}

interface TechClassItem {
  id: number;
  code: string;
  name: string;
  category: string;
}

interface FeatureToggles {
  allow_request_project: boolean;
  allow_request_number_type: boolean;
  allow_request_subsystem: boolean;
  allow_request_tech_class: boolean;
}

interface ApplicationFormProps {
  onApplicationSubmitted?: () => void;
}

const DEV_PHASES = ['M0', 'M1', 'M2', 'M3', 'M4', 'M5'];

export function ApplicationForm({ onApplicationSubmitted }: ApplicationFormProps) {
  const [formData, setFormData] = useState({
    applicant_name: '',
    project_code: '',
    number_type: '',
    category: 'DMR',
    tech_class: '',
    keyword: '',
    dev_phase: '',
    subsystem: '',
    secondary_serial: '',
  });

  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [subsystems, setSubsystems] = useState<SubsystemItem[]>([]);
  const [techClasses, setTechClasses] = useState<TechClassItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [showProjectRequest, setShowProjectRequest] = useState(false);
  const [newProject, setNewProject] = useState({ project_code: '', project_name: '' });
  
  const [showSubsystemRequest, setShowSubsystemRequest] = useState(false);
  const [newSubsystem, setNewSubsystem] = useState({ code: '', description: '' });
  
  const [showTechClassRequest, setShowTechClassRequest] = useState(false);
  const [newTechClass, setNewTechClass] = useState({ code: '', name: '' });
  
  const [requestLoading, setRequestLoading] = useState(false);

  // 功能开关状态
  const [featureToggles, setFeatureToggles] = useState<FeatureToggles>({
    allow_request_project: false,
    allow_request_number_type: false,
    allow_request_subsystem: false,
    allow_request_tech_class: false
  });
  
  // 检查是否是管理员
  const isAdmin = localStorage.getItem('isAdmin') === 'true';

  // 冷却时间状态
  const [cooldownSeconds, setCooldownSeconds] = useState(0);
  const [isCoolingDown, setIsCoolingDown] = useState(false);
  
  // 冷却时间配置（从API获取）
  const [cooldownConfig, setCooldownConfig] = useState(10);

  // 复制状态
  const [copiedNumber, setCopiedNumber] = useState<string | null>(null);

  const getPreviewNumber = useCallback(() => {
    const { category, project_code, tech_class, keyword, dev_phase, subsystem, secondary_serial } = formData;
    let base = '';
    let serial = '';

    if (category === 'DMR') {
      base = `${tech_class || 'CLASS'}-${keyword || 'KEYWORD'}-${project_code || 'PROJ'}`;
      serial = '01';
    } else if (category === 'DHF') {
      base = `DHF-${project_code || 'PROJ'}-${dev_phase || 'PHASE'}-${subsystem || 'SUBSYS'}`;
      serial = '0001';
    } else if (category === 'CTD') {
      base = `${tech_class || 'CLASS'}-${keyword || 'KEYWORD'}`;
      serial = '01';
    }

    let result = `${base}-${serial}`;
    if (secondary_serial) {
      result += `-${secondary_serial.padStart(2, '0')}`;
    }
    return result;
  }, [formData]);
  
  // 验证码组件的 key，用于强制重新渲染以重置状态
  const [captchaKey, setCaptchaKey] = useState(0);

  // 人机验证 token
  const [capToken, setCapToken] = useState<string | null>(null);
  
  // 处理验证码重置
  const handleCaptchaReset = useCallback(() => {
    setCapToken(null);
  }, []);

  // 加载功能开关状态
  const loadFeatureToggles = useCallback(async () => {
    try {
      // 每次都从API获取最新状态，确保刷新后立即生效
      const [togglesRes, cooldownRes] = await Promise.all([
        settingsAPI.getFeatureToggles(),
        settingsAPI.getCooldown(),
      ]);

      const toggles = (togglesRes as { data: FeatureToggles }).data;
      if (toggles) {
        setFeatureToggles(toggles);
      }

      const cooldown = (cooldownRes as { data: { cooldown_seconds: number } }).data?.cooldown_seconds;
      if (cooldown) {
        setCooldownConfig(cooldown);
      }
    } catch {
      console.error('加载功能开关失败');
    }
  }, []);

  // 加载项目和编号类型（包括 pending 状态）
  useEffect(() => {
    const loadData = async () => {
      try {
        const [projectsRes, subsystemsRes, techClassesRes] = await Promise.all([
          projectAPI.getAll('approved,pending'),
          metadataAPI.getSubsystems(),
          metadataAPI.getTechClasses(formData.category),
        ]);
        setProjects((projectsRes as { data: ProjectItem[] }).data || []);
        setSubsystems((subsystemsRes as { data: SubsystemItem[] }).data || []);
        setTechClasses((techClassesRes as { data: TechClassItem[] }).data || []);
      } catch {
        setError('加载数据失败');
      }
    };
    loadData();
    loadFeatureToggles();
  }, [loadFeatureToggles, formData.category]);

  // 从 localStorage 加载缓存
  useEffect(() => {
    const cachedUser = localStorage.getItem('userInfo');
    if (cachedUser) {
      const userInfo = JSON.parse(cachedUser);
      setFormData(prev => ({
        ...prev,
        applicant_name: userInfo.name || '',
      }));
    }
  }, []);

  const handleProjectRequest = async () => {
    if (!newProject.project_code.trim()) {
      setError('请填写项目代号');
      return;
    }
    setRequestLoading(true);
    try {
      await projectAPI.request({
        project_code: newProject.project_code,
        project_name: newProject.project_name,
        applicant_name: formData.applicant_name || '匿名用户',
      });
      setNewProject({ project_code: '', project_name: '' });
      setShowProjectRequest(false);
      setError(null);
      // 刷新项目列表（包括 pending）
      const res = await projectAPI.getAll('approved,pending');
      setProjects((res as { data: ProjectItem[] }).data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '申请失败');
    } finally {
      setRequestLoading(false);
    }
  };

  const handleSubsystemRequest = async () => {
    if (!newSubsystem.code.trim()) {
      setError('请填写子系统代号');
      return;
    }
    setRequestLoading(true);
    try {
      await metadataAPI.requestSubsystem({
        code: newSubsystem.code,
        description: newSubsystem.description,
        user_id: formData.applicant_name || '匿名用户',
      });
      setNewSubsystem({ code: '', description: '' });
      setShowSubsystemRequest(false);
      setError(null);
      // 刷新子系统列表
      const res = await metadataAPI.getSubsystems();
      setSubsystems((res as { data: SubsystemItem[] }).data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '申请失败');
    } finally {
      setRequestLoading(false);
    }
  };

  const handleTechClassRequest = async () => {
    if (!newTechClass.code.trim()) {
      setError('请填写技术类别代号');
      return;
    }
    setRequestLoading(true);
    try {
      await metadataAPI.requestTechClass({
        category: formData.category,
        code: newTechClass.code,
        name: newTechClass.name,
        user_id: formData.applicant_name || '匿名用户',
      });
      setNewTechClass({ code: '', name: '' });
      setShowTechClassRequest(false);
      setError(null);
      // 刷新技术类别列表
      const res = await metadataAPI.getTechClasses(formData.category);
      setTechClasses((res as { data: TechClassItem[] }).data || []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : '申请失败');
    } finally {
      setRequestLoading(false);
    }
  };

  // 复制编号到剪贴板
  const copyToClipboard = useCallback(async (number: string) => {
    try {
      await navigator.clipboard.writeText(number);
      setCopiedNumber(number);
      setTimeout(() => setCopiedNumber(null), 2000);
    } catch {
      // 降级方案
      const textarea = document.createElement('textarea');
      textarea.value = number;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopiedNumber(number);
      setTimeout(() => setCopiedNumber(null), 2000);
    }
  }, []);

  // 倒计时逻辑
  const startCooldown = useCallback((seconds?: number) => {
    const cooldownTime = seconds || cooldownConfig;
    setIsCoolingDown(true);
    setCooldownSeconds(cooldownTime);
    const interval = setInterval(() => {
      setCooldownSeconds((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setIsCoolingDown(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
  }, [cooldownConfig]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const { applicant_name, category, project_code, tech_class, keyword, dev_phase, subsystem } = formData;

    if (!applicant_name) {
      setError('请填写申请人姓名');
      return;
    }

    if (category === 'DMR') {
      if (!project_code || !tech_class || !keyword) {
        setError('请填写 DMR 必填字段 (项目、技术类别、关键字)');
        return;
      }
    } else if (category === 'DHF') {
      if (!project_code || !dev_phase || !subsystem) {
        setError('请填写 DHF 必填字段 (项目、开发阶段、子系统)');
        return;
      }
    } else if (category === 'CTD') {
      if (!tech_class || !keyword) {
        setError('请填写 CTD 必填字段 (技术类别、关键字)');
        return;
      }
    }

    if (!capToken) {
      setError('请完成人机验证');
      return;
    }

    // 倒计时检查
    if (isCoolingDown) {
      setError(`请等待 ${cooldownSeconds} 秒后可再次取号`);
      return;
    }

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      // 保存到 localStorage
      localStorage.setItem('userInfo', JSON.stringify({
        name: formData.applicant_name,
      }));

      const response = await applicationAPI.create({ ...formData, capToken } as any);
      const fullNumber = (response as { data: { full_number: string } }).data?.full_number || '申请成功';
      setResult(fullNumber);

      // 通知父组件刷新列表
      if (onApplicationSubmitted) {
        onApplicationSubmitted();
      }

      // 启动倒计时
      startCooldown();

      // 清空表单和验证token (保留姓名和类别)
      setFormData(prev => ({
        ...prev,
        project_code: '',
        keyword: '',
        secondary_serial: '',
      }));
      setCapToken(null);
      setCaptchaKey(prev => prev + 1); // 强制重置验证码组件
    } catch (err: unknown) {
      const error = err as { response?: { status: number; data?: { retryAfter?: number } }; message?: string };
      if (error.response?.status === 429) {
        const retryAfter = error.response?.data?.retryAfter || cooldownConfig;
        setError(`请求过于频繁，请等待 ${retryAfter} 秒后再次取号`);
        startCooldown(retryAfter);
      } else {
        setError(error.message || '提交申请失败');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="max-w-2xl mx-auto relative overflow-hidden border-2 border-primary/30 shadow-2xl shadow-primary/20">
      {/* 渐变背景装饰 */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-blue-500/5 pointer-events-none" />
      {/* 顶部装饰条 */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-blue-500 to-primary animate-pulse" />
      
      <CardHeader className="relative bg-gradient-to-r from-primary/10 via-blue-500/10 to-primary/10 border-b border-primary/20">
        <div className="flex items-center gap-3">
          <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/20 border-2 border-primary/40 animate-pulse">
            <span className="text-2xl">📝</span>
          </div>
          <div>
            <CardTitle className="text-2xl font-bold bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
              编号申请
            </CardTitle>
            <p className="text-sm text-muted-foreground mt-1">快速生成您的专属编号</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="relative pt-6 space-y-6">
        {error && (
          <div className="bg-gradient-to-r from-red-50 to-orange-50 border-2 border-destructive/40 text-destructive px-5 py-4 rounded-lg mb-4 shadow-md animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-start gap-2">
              <span className="text-xl">⚠️</span>
              <div className="flex-1 font-medium">{error}</div>
            </div>
          </div>
        )}
        {result && (
          <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-400/60 text-green-700 px-5 py-5 rounded-lg mb-4 shadow-lg animate-in fade-in slide-in-from-top-2 duration-300">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-2xl">✅</span>
                <div>
                  <div className="text-sm font-semibold text-green-800">✓ 生成的编号</div>
                  <div className="font-bold text-xl text-green-900 mt-1 font-mono tracking-wide">{result}</div>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-10 w-10 p-0 shrink-0 border-green-400 hover:bg-green-100 hover:border-green-500 transition-all"
                onClick={() => copyToClipboard(result)}
                title="点击复制"
              >
                {copiedNumber === result ? (
                  <Check className="h-5 w-5 text-green-600" />
                ) : (
                  <Copy className="h-5 w-5 text-green-600" />
                )}
              </Button>
            </div>
            {copiedNumber === result && (
              <div className="text-xs text-green-700 mt-2 font-medium bg-green-100/50 px-2 py-1 rounded inline-block">
                ✓ 已复制到剪贴板
              </div>
            )}
          </div>
        )}
        
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="space-y-2 p-4 bg-gradient-to-r from-blue-50/50 to-indigo-50/50 rounded-lg border border-blue-200/50">
            <label className="text-sm font-semibold leading-none flex items-center gap-2">
              <span className="text-lg">👤</span>
              <span>申请人姓名</span>
              <span className="text-destructive">*</span>
            </label>
            <Input
              value={formData.applicant_name}
              onChange={(e) => setFormData(prev => ({ ...prev, applicant_name: e.target.value }))}
              placeholder="请输入申请人姓名"
              required
              className="border-2 focus:border-primary focus:ring-2 focus:ring-primary/20 transition-all duration-200 bg-white"
            />
          </div>

          <div className="space-y-2 p-4 bg-gradient-to-r from-cyan-50/50 to-blue-50/50 rounded-lg border border-cyan-200/50">
            <label className="text-sm font-semibold leading-none flex items-center gap-2">
              <span className="text-lg">📁</span>
              <span>分类 (Category)</span>
              <span className="text-destructive">*</span>
            </label>
            <Select
              value={formData.category}
              onValueChange={(value) => setFormData(prev => ({ ...prev, category: value, tech_class: '', dev_phase: '', subsystem: '' }))}
            >
              <SelectTrigger className="border-2 focus:border-cyan-400 transition-all bg-white">
                <SelectValue placeholder="请选择分类" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DMR">DMR (Device Master Record)</SelectItem>
                <SelectItem value="DHF">DHF (Design History File)</SelectItem>
                <SelectItem value="CTD">CTD (Common Technical Document)</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* DMR Specific Fields */}
          {formData.category === 'DMR' && (
            <>
              <div className="space-y-2 p-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 rounded-lg border border-purple-200/50">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold leading-none flex items-center gap-2">
                    <span className="text-lg">🏷️</span>
                    <span>技术类别 (Tech Class)</span>
                    <span className="text-destructive">*</span>
                  </label>
                  {(featureToggles.allow_request_tech_class || isAdmin) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto px-3 py-1 text-xs border-purple-300 hover:bg-purple-100 hover:border-purple-400 transition-all"
                      onClick={() => setShowTechClassRequest(!showTechClassRequest)}
                    >
                      {showTechClassRequest ? '✕ 取消' : '+ 申请新类别'}
                    </Button>
                  )}
                </div>
                {showTechClassRequest ? (
                  <div className="space-y-3 p-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-md shadow-inner">
                    <Input
                      placeholder="类别代号 (如: MEC, ELE) *"
                      value={newTechClass.code}
                      onChange={(e) => setNewTechClass(prev => ({ ...prev, code: e.target.value }))}
                      className="border-2 focus:border-purple-400"
                    />
                    <Input
                      placeholder="类别名称 (如: Mechanical, Electrical)"
                      value={newTechClass.name}
                      onChange={(e) => setNewTechClass(prev => ({ ...prev, name: e.target.value }))}
                      className="border-2 focus:border-purple-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-md"
                      loading={requestLoading}
                      onClick={() => handleTechClassRequest()}
                    >
                      提交申请
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={formData.tech_class}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, tech_class: value }))}
                  >
                    <SelectTrigger className="border-2 focus:border-purple-400 transition-all bg-white">
                      <SelectValue placeholder="请选择技术类别" />
                    </SelectTrigger>
                    <SelectContent>
                      {techClasses.filter(tc => tc.category === formData.category || tc.category === 'ALL').map(tc => (
                        <SelectItem key={tc.id} value={tc.code}>
                          {tc.code} - {tc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2 p-4 bg-gradient-to-r from-orange-50/50 to-amber-50/50 rounded-lg border border-orange-200/50">
                <label className="text-sm font-semibold leading-none flex items-center gap-2">
                  <span className="text-lg">🔑</span>
                  <span>关键字 (Keyword)</span>
                  <span className="text-destructive">*</span>
                </label>
                <Input
                  value={formData.keyword}
                  onChange={(e) => setFormData(prev => ({ ...prev, keyword: e.target.value }))}
                  placeholder="请输入关键字 (如: ASM, DWG)"
                  className="border-2 focus:border-orange-400 bg-white"
                />
              </div>

              <div className="space-y-2 p-4 bg-gradient-to-r from-indigo-50/50 to-blue-50/50 rounded-lg border border-indigo-200/50">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold leading-none flex items-center gap-2">
                    <span className="text-lg">🏗️</span>
                    <span>项目代号 (Project)</span>
                    <span className="text-destructive">*</span>
                  </label>
                  {(featureToggles.allow_request_project || isAdmin) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto px-3 py-1 text-xs border-indigo-300 hover:bg-indigo-100 hover:border-indigo-400 transition-all"
                      onClick={() => setShowProjectRequest(!showProjectRequest)}
                    >
                      {showProjectRequest ? '✕ 取消' : '+ 申请新项目'}
                    </Button>
                  )}
                </div>
                {showProjectRequest ? (
                  <div className="space-y-3 p-4 bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-300 rounded-md shadow-inner">
                    <Input
                      placeholder="项目代号 *"
                      value={newProject.project_code}
                      onChange={(e) => setNewProject(prev => ({ ...prev, project_code: e.target.value }))}
                      className="border-2 focus:border-orange-400"
                    />
                    <Input
                      placeholder="项目名称 (可选)"
                      value={newProject.project_name}
                      onChange={(e) => setNewProject(prev => ({ ...prev, project_name: e.target.value }))}
                      className="border-2 focus:border-orange-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 border-0 shadow-md"
                      loading={requestLoading}
                      onClick={() => handleProjectRequest()}
                    >
                      提交申请
                    </Button>
                  </div>
                ) : (
                  <FilterableProjectSelector
                    projects={projects}
                    value={formData.project_code}
                    onChange={(code) => setFormData(prev => ({ ...prev, project_code: code }))}
                    placeholder="请选择项目"
                  />
                )}
              </div>
            </>
          )}

          {/* DHF Specific Fields */}
          {formData.category === 'DHF' && (
            <>
              <div className="space-y-2 p-4 bg-gradient-to-r from-indigo-50/50 to-blue-50/50 rounded-lg border border-indigo-200/50">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold leading-none flex items-center gap-2">
                    <span className="text-lg">🏗️</span>
                    <span>项目代号 (Project)</span>
                    <span className="text-destructive">*</span>
                  </label>
                  {(featureToggles.allow_request_project || isAdmin) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto px-3 py-1 text-xs border-indigo-300 hover:bg-indigo-100 hover:border-indigo-400 transition-all"
                      onClick={() => setShowProjectRequest(!showProjectRequest)}
                    >
                      {showProjectRequest ? '✕ 取消' : '+ 申请新项目'}
                    </Button>
                  )}
                </div>
                {showProjectRequest ? (
                  <div className="space-y-3 p-4 bg-gradient-to-r from-orange-50 to-amber-50 border-2 border-orange-300 rounded-md shadow-inner">
                    <Input
                      placeholder="项目代号 *"
                      value={newProject.project_code}
                      onChange={(e) => setNewProject(prev => ({ ...prev, project_code: e.target.value }))}
                      className="border-2 focus:border-orange-400"
                    />
                    <Input
                      placeholder="项目名称 (可选)"
                      value={newProject.project_name}
                      onChange={(e) => setNewProject(prev => ({ ...prev, project_name: e.target.value }))}
                      className="border-2 focus:border-orange-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="w-full bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 border-0 shadow-md"
                      loading={requestLoading}
                      onClick={() => handleProjectRequest()}
                    >
                      提交申请
                    </Button>
                  </div>
                ) : (
                  <FilterableProjectSelector
                    projects={projects}
                    value={formData.project_code}
                    onChange={(code) => setFormData(prev => ({ ...prev, project_code: code }))}
                    placeholder="请选择项目"
                  />
                )}
              </div>

              <div className="space-y-2 p-4 bg-gradient-to-r from-emerald-50/50 to-teal-50/50 rounded-lg border border-emerald-200/50">
                <label className="text-sm font-semibold leading-none flex items-center gap-2">
                  <span className="text-lg">📅</span>
                  <span>开发阶段 (Phase)</span>
                  <span className="text-destructive">*</span>
                </label>
                <Select
                  value={formData.dev_phase}
                  onValueChange={(value) => setFormData(prev => ({ ...prev, dev_phase: value }))}
                >
                  <SelectTrigger className="border-2 focus:border-emerald-400 transition-all bg-white">
                    <SelectValue placeholder="请选择开发阶段" />
                  </SelectTrigger>
                  <SelectContent>
                    {DEV_PHASES.map(phase => (
                      <SelectItem key={phase} value={phase}>{phase}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2 p-4 bg-gradient-to-r from-teal-50/50 to-cyan-50/50 rounded-lg border border-teal-200/50">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold leading-none flex items-center gap-2">
                    <span className="text-lg">⚙️</span>
                    <span>子系统 (Subsystem)</span>
                    <span className="text-destructive">*</span>
                  </label>
                  {(featureToggles.allow_request_subsystem || isAdmin) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto px-3 py-1 text-xs border-teal-300 hover:bg-teal-100 hover:border-teal-400 transition-all"
                      onClick={() => setShowSubsystemRequest(!showSubsystemRequest)}
                    >
                      {showSubsystemRequest ? '✕ 取消' : '+ 申请新子系统'}
                    </Button>
                  )}
                </div>
                {showSubsystemRequest ? (
                  <div className="space-y-3 p-4 bg-gradient-to-r from-teal-50 to-cyan-50 border-2 border-teal-300 rounded-md shadow-inner">
                    <Input
                      placeholder="子系统代号 (如: SYS, POW) *"
                      value={newSubsystem.code}
                      onChange={(e) => setNewSubsystem(prev => ({ ...prev, code: e.target.value }))}
                      className="border-2 focus:border-teal-400"
                    />
                    <Input
                      placeholder="子系统说明 (如: System, Power Unit)"
                      value={newSubsystem.description}
                      onChange={(e) => setNewSubsystem(prev => ({ ...prev, description: e.target.value }))}
                      className="border-2 focus:border-teal-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="w-full bg-gradient-to-r from-teal-500 to-cyan-500 hover:from-teal-600 hover:to-cyan-600 border-0 shadow-md"
                      loading={requestLoading}
                      onClick={() => handleSubsystemRequest()}
                    >
                      提交申请
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={formData.subsystem}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, subsystem: value }))}
                  >
                    <SelectTrigger className="border-2 focus:border-teal-400 transition-all bg-white">
                      <SelectValue placeholder="请选择子系统" />
                    </SelectTrigger>
                    <SelectContent>
                      {subsystems.map(sub => (
                        <SelectItem key={sub.id} value={sub.code}>
                          {sub.code} {sub.description ? `- ${sub.description}` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>
            </>
          )}

          {/* CTD Specific Fields */}
          {formData.category === 'CTD' && (
            <>
              <div className="space-y-2 p-4 bg-gradient-to-r from-purple-50/50 to-pink-50/50 rounded-lg border border-purple-200/50">
                <div className="flex justify-between items-center">
                  <label className="text-sm font-semibold leading-none flex items-center gap-2">
                    <span className="text-lg">🏷️</span>
                    <span>技术类别 (Tech Class)</span>
                    <span className="text-destructive">*</span>
                  </label>
                  {(featureToggles.allow_request_tech_class || isAdmin) && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto px-3 py-1 text-xs border-purple-300 hover:bg-purple-100 hover:border-purple-400 transition-all"
                      onClick={() => setShowTechClassRequest(!showTechClassRequest)}
                    >
                      {showTechClassRequest ? '✕ 取消' : '+ 申请新类别'}
                    </Button>
                  )}
                </div>
                {showTechClassRequest ? (
                  <div className="space-y-3 p-4 bg-gradient-to-r from-purple-50 to-pink-50 border-2 border-purple-300 rounded-md shadow-inner">
                    <Input
                      placeholder="类别代号 (如: MEC, ELE) *"
                      value={newTechClass.code}
                      onChange={(e) => setNewTechClass(prev => ({ ...prev, code: e.target.value }))}
                      className="border-2 focus:border-purple-400"
                    />
                    <Input
                      placeholder="类别名称 (如: Mechanical, Electrical)"
                      value={newTechClass.name}
                      onChange={(e) => setNewTechClass(prev => ({ ...prev, name: e.target.value }))}
                      className="border-2 focus:border-purple-400"
                    />
                    <Button
                      type="button"
                      size="sm"
                      className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 border-0 shadow-md"
                      loading={requestLoading}
                      onClick={() => handleTechClassRequest()}
                    >
                      提交申请
                    </Button>
                  </div>
                ) : (
                  <Select
                    value={formData.tech_class}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, tech_class: value }))}
                  >
                    <SelectTrigger className="border-2 focus:border-purple-400 transition-all bg-white">
                      <SelectValue placeholder="请选择技术类别" />
                    </SelectTrigger>
                    <SelectContent>
                      {techClasses.filter(tc => tc.category === formData.category || tc.category === 'ALL').map(tc => (
                        <SelectItem key={tc.id} value={tc.code}>
                          {tc.code} - {tc.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              </div>

              <div className="space-y-2 p-4 bg-gradient-to-r from-orange-50/50 to-amber-50/50 rounded-lg border border-orange-200/50">
                <label className="text-sm font-semibold leading-none flex items-center gap-2">
                  <span className="text-lg">🔑</span>
                  <span>关键字 (Keyword)</span>
                  <span className="text-destructive">*</span>
                </label>
                <Input
                  value={formData.keyword}
                  onChange={(e) => setFormData(prev => ({ ...prev, keyword: e.target.value }))}
                  placeholder="请输入关键字"
                  className="border-2 focus:border-orange-400 bg-white"
                />
              </div>
            </>
          )}

          {/* Optional Secondary Serial */}
          <div className="space-y-2 p-4 bg-gradient-to-r from-gray-50/50 to-slate-50/50 rounded-lg border border-gray-200/50">
            <label className="text-sm font-semibold leading-none flex items-center gap-2">
              <span className="text-lg">🔢</span>
              <span>次级流水号 (Secondary Serial)</span>
              <span className="text-muted-foreground font-normal ml-1">(可选)</span>
            </label>
            <Input
              type="number"
              value={formData.secondary_serial}
              onChange={(e) => setFormData(prev => ({ ...prev, secondary_serial: e.target.value }))}
              placeholder="请输入次级流水号"
              className="border-2 focus:border-gray-400 bg-white"
            />
          </div>

          {/* Real-time Preview */}
          <div className="p-4 bg-primary/5 rounded-lg border-2 border-dashed border-primary/30">
            <div className="text-sm font-semibold text-primary mb-2 flex items-center gap-2">
              <span>✨</span> 实时预览 (Live Preview)
            </div>
            <div className="font-mono text-lg font-bold text-center py-2 bg-white rounded border border-primary/20 shadow-inner">
              {getPreviewNumber()}
            </div>
            <p className="text-[10px] text-muted-foreground mt-2 text-center">
              * 最后的 {formData.category === 'DHF' ? 'XXXX' : 'XX'} 代表系统自动生成的流水号
            </p>
          </div>

          {/* 人机验证 */}
          <div className="space-y-2 p-4 bg-gradient-to-r from-yellow-50/50 to-amber-50/50 rounded-lg border border-yellow-200/50">
            <label className="text-sm font-semibold flex items-center gap-2">
              <span className="text-lg">🔒</span>
              <span>人机验证</span>
              <span className="text-destructive">*</span>
            </label>
            <CapVerification
              key={captchaKey}
              endpoint="/cap/"
              onSolve={(token) => {
                setCapToken(token);
                setError(null);
              }}
              onReset={handleCaptchaReset}
              onError={(msg) => {
                setCapToken(null);
                setError(msg);
              }}
            />
          </div>

          <Button 
            type="submit" 
            loading={loading} 
            size="lg" 
            className="w-full h-14 text-lg font-bold bg-gradient-to-r from-primary via-blue-600 to-primary hover:from-primary/90 hover:via-blue-700 hover:to-primary/90 shadow-xl hover:shadow-2xl transform hover:-translate-y-0.5 transition-all duration-200 border-2 border-primary/50 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none disabled:shadow-none" 
            disabled={isCoolingDown || loading || !capToken}
          >
            {isCoolingDown ? (
              <span className="flex items-center gap-2">
                <span className="animate-pulse">⏱️</span>
                <span>请等待 {cooldownSeconds}s 后可再次取号</span>
              </span>
            ) : (
              <span className="flex items-center gap-2">
                <span className="text-xl">✨</span>
                <span>提交申请</span>
                <span className="text-xl">✨</span>
              </span>
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
