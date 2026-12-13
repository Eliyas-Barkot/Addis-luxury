import { api } from '../core/http.js';
export const createConsultation=d=>api.post('/api/consultations',d);
export const getConsultations=()=>api.get('/api/consultations');
export const getConsultation=id=>api.get('/api/consultations/'+encodeURIComponent(id));
