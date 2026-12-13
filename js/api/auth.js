/* ==========================================================================
   ADISS — AUTH API
   Profile reads/writes only. Token lifecycle lives in js/core/session.js.
   ========================================================================== */
import { api } from '../core/http.js';

export function getProfile() {
    return api.get('/api/auth/profile');
}

export function updateProfile(profile) {
    return api.put('/api/auth/profile', profile);
}

/** Multipart: ProfileDTO fields plus optional profileImage / resume. */
export function createProfile(formData) {
    return api.post('/api/auth/profile', formData);
}

export function uploadProfileImage(file) {
    const form = new FormData();
    form.append('file', file);
    return api.post('/api/upload/profile-image', form);
}

export function uploadResume(file) {
    const form = new FormData();
    form.append('file', file);
    return api.post('/api/upload/resume', form);
}
