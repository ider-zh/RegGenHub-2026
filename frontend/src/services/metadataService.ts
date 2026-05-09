import api from './api';

export interface Subsystem {
  id: number;
  subsystem_code: string;
  subsystem_name: string;
  status: 'active' | 'pending' | 'rejected';
  created_at: string;
}

export interface TechClass {
  id: number;
  category: string;
  class_code: string;
  class_name: string;
  status: 'active' | 'pending' | 'rejected';
  created_at: string;
}

export const metadataAPI = {
  getSubsystems: (status?: string) => {
    const params = status ? { status } : undefined;
    return api.get('/metadata/subsystems', { params });
  },
  getTechClasses: (category?: string, status?: string) => {
    const params: any = {};
    if (category) params.category = category;
    if (status) params.status = status;
    return api.get('/metadata/tech-classes', { params });
  },
  
  // Subsystem management
  updateSubsystem: (id: number, data: Partial<Subsystem>) => 
    api.put(`/metadata/subsystems/${id}`, data),
  requestSubsystem: (data: { subsystem_code: string; subsystem_name: string; applicant_name: string }) =>
    api.post('/metadata/subsystems/request', data),
  getPendingSubsystems: () => 
    api.get('/metadata/subsystems/requests'),
  reviewSubsystem: (id: number, data: { status: string; reviewer_note?: string }) =>
    api.put(`/metadata/subsystems/${id}/review`, data),

  // Tech class management
  updateTechClass: (id: number, data: Partial<TechClass>) =>
    api.put(`/metadata/tech-classes/${id}`, data),
  requestTechClass: (data: { category: string; class_code: string; class_name: string; applicant_name: string }) =>
    api.post('/metadata/tech-classes/request', data),
  getPendingTechClasses: () =>
    api.get('/metadata/tech-classes/requests'),
  reviewTechClass: (id: number, data: { status: string; reviewer_note?: string }) =>
    api.put(`/metadata/tech-classes/${id}/review`, data),
};
