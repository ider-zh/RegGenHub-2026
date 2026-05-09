import api from './api';

export interface Subsystem {
  id: number;
  code: string;
  description: string;
}

export interface SubsystemRequest {
  id: number;
  user_id: string;
  code: string;
  description: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string;
  reviewer_note?: string;
}

export interface TechClass {
  id: number;
  code: string;
  name: string;
  category: 'DMR' | 'CTD' | 'ALL';
}

export interface TechClassRequest {
  id: number;
  user_id: string;
  code: string;
  name: string;
  category: 'DMR' | 'CTD' | 'ALL';
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
  reviewed_at?: string;
  reviewer_note?: string;
}

export const metadataAPI = {
  getSubsystems: () => {
    return api.get('/metadata/subsystems');
  },
  getTechClasses: (category?: string) => {
    const params = category ? { category } : undefined;
    return api.get('/metadata/tech-classes', { params });
  },
  
  // Subsystem management
  addSubsystem: (data: { code: string; description: string }) =>
    api.post('/metadata/subsystems', data),
  updateSubsystem: (id: number, data: Partial<Subsystem>) => 
    api.put(`/metadata/subsystems/${id}`, data),
  deleteSubsystem: (id: number) =>
    api.delete(`/metadata/subsystems/${id}`),
  requestSubsystem: (data: { code: string; description: string; user_id: string }) =>
    api.post('/metadata/subsystems/request', data),
  getPendingSubsystems: () => 
    api.get('/metadata/subsystems/pending'),
  reviewSubsystem: (id: number, data: { status: string; reviewer_note?: string }) =>
    api.post(`/metadata/subsystems/review/${id}`, data),

  // Tech class management
  addTechClass: (data: { category: string; code: string; name: string }) =>
    api.post('/metadata/tech-classes', data),
  updateTechClass: (id: number, data: Partial<TechClass>) =>
    api.put(`/metadata/tech-classes/${id}`, data),
  deleteTechClass: (id: number) =>
    api.delete(`/metadata/tech-classes/${id}`),
  requestTechClass: (data: { category: string; code: string; name: string; user_id: string }) =>
    api.post('/metadata/tech-classes/request', data),
  getPendingTechClasses: () =>
    api.get('/metadata/tech-classes/pending'),
  reviewTechClass: (id: number, data: { status: string; reviewer_note?: string }) =>
    api.post(`/metadata/tech-classes/review/${id}`, data),
};
