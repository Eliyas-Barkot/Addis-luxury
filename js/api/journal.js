import { api } from '../core/http.js';
const list=p=>Array.isArray(p)?p:(p&&(p.content||p.items||p.posts))||[];
export async function getJournalPosts(){return list(await api.get('/api/journal/posts',{auth:false}));}
export const getJournalPost=slug=>api.get('/api/journal/posts/'+encodeURIComponent(slug),{auth:false});
