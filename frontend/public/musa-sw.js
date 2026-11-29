self.addEventListener('push', (event) => {
  let data = {}
  try {
    data = event.data?.json() || {}
  } catch {}
  event.waitUntil(
    self.registration.showNotification('Casa Musa', {
      body: 'Há uma nova atualização na plataforma.',
      tag: data.tag || undefined,
      data: { url: '/?painel=conversas' },
      requireInteraction: false,
    }),
  )
})
self.addEventListener('notificationclick', (event) => {
  event.notification.close()
  event.waitUntil(
    (async () => {
      const url = new URL('/?painel=conversas', self.location.origin).href
      const clients = await self.clients.matchAll({
        type: 'window',
        includeUncontrolled: true,
      })
      const client = clients.find(
        (c) => new URL(c.url).origin === self.location.origin,
      )
      if (client) {
        await client.navigate(url)
        await client.focus()
      } else await self.clients.openWindow(url)
    })(),
  )
})
