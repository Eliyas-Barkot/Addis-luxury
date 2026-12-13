import { api } from '../core/http.js';
/* ConsultationRequestDTO: atelier enum required, preferredDate future, notes max 2000. */
const ATELIERS=['DUBAI','ADDIS_ABABA','VIRTUAL'];
export function consultationPayload(d={}){
  if(!ATELIERS.includes(d.atelier))throw new Error('Choose an atelier: Dubai, Addis Ababa or Virtual.');
  const notes=String(d.notes??'').trim();
  if(notes.length>2000)throw new Error('Notes must be at most 2000 characters.');
  let preferredDate=d.preferredDate||null;
  if(preferredDate){
    const when=new Date(preferredDate);
    if(Number.isNaN(when.getTime())||when<=new Date())throw new Error('Preferred date must be in the future.');
    preferredDate=when.toISOString().slice(0,19);
  }
  return {atelier:d.atelier,preferredDate,notes:notes||null};
}
export const createConsultation=d=>api.post('/api/consultations',consultationPayload(d));
export const getConsultations=()=>api.get('/api/consultations');
export const getConsultation=id=>api.get('/api/consultations/'+encodeURIComponent(id));
