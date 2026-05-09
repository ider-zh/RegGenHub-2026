import api from './api';

export const metadataAPI = {
  getSubsystems: () => api.get('/metadata/subsystems'),
  getTechClasses: (category?: string) => {
    const params = category ? { category } : undefined;
    return api.get('/metadata/tech-classes', { params });
  },
};
