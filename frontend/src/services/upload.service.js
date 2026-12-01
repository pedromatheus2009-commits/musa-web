import api from './api'

export async function uploadFile(file, kind) {
  if (import.meta.env.VITE_DIRECT_UPLOADS !== 'true') {
    if (kind === 'assistant-audio') {
      const response = await api.post('/platform/assistant/transcribe', file, {
        headers: { 'Content-Type': file.type },
      })
      return response.data
    }
    const form = new FormData()
    form.append(
      { avatar: 'foto', 'post-image': 'imagem', 'post-video': 'video' }[kind],
      file,
    )
    return api.post(`/upload/${kind}`, form).then((r) => r.data)
  }
  const { data } = await api.post('/upload/direct/sign', {
    kind,
    size: file.size,
    mime: file.type,
  })
  // Do not use the application's Axios client here: its login token belongs only to the API.
  const result = await fetch(data.uploadUrl, {
    method: 'PUT',
    body: file,
    headers: { 'Content-Type': file.type, 'x-upsert': 'false' },
  })
  if (!result.ok)
    throw new Error('Não foi possível enviar o arquivo. Tente novamente.')
  return api
    .post('/upload/direct/complete', { ticket: data.ticket })
    .then((r) => r.data)
}
