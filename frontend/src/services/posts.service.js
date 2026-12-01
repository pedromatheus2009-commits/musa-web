import { uploadFile } from './upload.service'
import api from './api'

export const postsService = {
  listByProfile: (profileId) =>
    api.get(`/posts/profile/${profileId}`).then((r) => r.data),
  create: (data) => api.post('/posts', data).then((r) => r.data),
  update: (id, data) => api.put(`/posts/${id}`, data).then((r) => r.data),
  remove: (id) => api.delete(`/posts/${id}`),
  uploadImage: (file) => uploadFile(file, 'post-image'),
  uploadVideo: (file) => uploadFile(file, 'post-video'),
}
