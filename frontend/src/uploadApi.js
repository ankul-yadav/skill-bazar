import axios from 'axios';

const BASE = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

// Always attach JWT
const authHeader = () => ({
  Authorization: `Bearer ${localStorage.getItem('sb_token')}`,
});

/**
 * Upload profile avatar.
 * @param {File} file  - Image file from input
 * @param {Function} onProgress - (percent) => void
 */
export async function uploadAvatar(file, onProgress) {
  const fd = new FormData();
  fd.append('avatar', file);

  const res = await axios.post(`${BASE}/users/avatar`, fd, {
    headers: {
      ...authHeader(),
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return res.data; // { avatarUrl, profileCompletion }
}

/**
 * Delete current avatar.
 */
export async function deleteAvatar() {
  const res = await axios.delete(`${BASE}/users/avatar`, { headers: authHeader() });
  return res.data;
}

/**
 * Create a gig with portfolio images.
 * @param {Object} gigData  - { title, description, category, price, delivery, skills }
 * @param {File[]} images   - Array of image files (max 6)
 * @param {Function} onProgress
 */
export async function createGigWithImages(gigData, images = [], onProgress) {
  const fd = new FormData();
  Object.entries(gigData).forEach(([k, v]) => {
    fd.append(k, Array.isArray(v) ? JSON.stringify(v) : v);
  });
  images.forEach(img => fd.append('gigImages', img));

  const res = await axios.post(`${BASE}/gigs`, fd, {
    headers: {
      ...authHeader(),
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return res.data;
}

/**
 * Add more portfolio images to an existing gig.
 * @param {string} gigId
 * @param {File[]} images
 * @param {Function} onProgress
 */
export async function addGigPortfolioImages(gigId, images, onProgress) {
  const fd = new FormData();
  images.forEach(img => fd.append('gigImages', img));

  const res = await axios.post(`${BASE}/gigs/${gigId}/portfolio`, fd, {
    headers: {
      ...authHeader(),
      'Content-Type': 'multipart/form-data',
    },
    onUploadProgress: (e) => {
      if (onProgress) onProgress(Math.round((e.loaded / e.total) * 100));
    },
  });
  return res.data;
}

/**
 * Remove one portfolio image from a gig.
 * @param {string} gigId
 * @param {string} imageUrl  - e.g. "/uploads/gigs/filename.jpg"
 */
export async function removeGigPortfolioImage(gigId, imageUrl) {
  const res = await axios.delete(`${BASE}/gigs/${gigId}/portfolio`, {
    headers: authHeader(),
    data:    { imageUrl },
  });
  return res.data;
}

/**
 * Get full image URL (handles both relative and absolute paths).
 * @param {string} url
 */
export function getImageUrl(url) {
  if (!url) return null;
  if (url.startsWith('http')) return url;
  const base = (process.env.REACT_APP_SOCKET_URL || 'http://localhost:5000').replace('/api', '');
  return `${base}${url}`;
}
