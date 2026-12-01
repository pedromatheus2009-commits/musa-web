import { uploadFile } from './upload.service'
import api from './api'

export const feedService = {
  list: () => api.get('/feed').then((r) => r.data),
  listAll: () => api.get('/feed/admin/all').then((r) => r.data),
  getOne: (id) => api.get(`/feed/${id}`).then((r) => r.data),
  create: (data) => api.post('/feed', data).then((r) => r.data),
  update: (id, data) => api.put(`/feed/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/feed/${id}`),
  uploadImage: (file) => uploadFile(file, 'post-image'),
  uploadVideo: (file) => uploadFile(file, 'post-video'),
}
