import { useState } from 'react'
import api from '../../../services/api'
const Field = ({ label, children }) => (
  <label className="mp-field">
    <span>{label}</span>
    {children}
  </label>
)
const localDate = (value) => {
  if (!value) return ''
  const d = new Date(value)
  return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16)
}
export default function Social({ data, run }) {
  const [draft, setDraft] = useState(null)
  return (
    <>
      <p>
        Transforme uma publicação em um encontro na plataforma. A legenda pode
        ser colada manualmente ou importada de um perfil autorizado. A revisão
        vem antes da abertura das inscrições.
      </p>
      <article className="mp-card">
        <h2>Trazer publicações do Instagram</h2>
        {data.configured ? (
          data.accounts.map((a) => (
            <button
              key={a.id}
              onClick={() =>
                run(async () => {
                  await api.post('/platform/social/import', {
                    accountId: a.id,
                  })
                }, 'Consultadas até 50 publicações recentes. Links já cadastrados foram preservados. Use o formulário para trazer publicações antigas.')
              }
            >
              Importar de {a.label}
            </button>
          ))
        ) : (
          <p>
            O acesso aos perfis ainda precisa ser autorizado. Você já pode
            guardar uma publicação pelo link e pela legenda.
          </p>
        )}
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const form = e.currentTarget
            const body = Object.fromEntries(new FormData(form))
            run(async () => {
              await api.post('/platform/social', body)
              form.reset()
            }, 'Publicação guardada para revisão.')
          }}
        >
          <Field label="Link da publicação">
            <input
              required
              type="url"
              name="permalink"
              placeholder="https://www.instagram.com/p/..."
            />
          </Field>
          <Field label="Legenda original">
            <textarea required name="caption" rows={5} maxLength={16000} />
          </Field>
          <button className="mp-primary">Guardar publicação</button>
        </form>
      </article>
      {draft && (
        <article className="mp-card">
          <h2>Revise os dados do evento</h2>
          <p>
            Este passo cria apenas um rascunho. A publicação para clientes
            acontece em Oficinas & Eventos.
          </p>
          {draft.pendencias?.length > 0 && (
            <div className="mp-notice">
              <strong>Confirme antes de continuar:</strong>
              <ul>
                {draft.pendencias.map((p, i) => (
                  <li key={i}>{p}</li>
                ))}
              </ul>
            </div>
          )}
          <form
            key={draft.id}
            onSubmit={(e) => {
              e.preventDefault()
              const r = Object.fromEntries(new FormData(e.currentTarget))
              run(async () => {
                await api.post(`/platform/social/${draft.id}/event`, {
                  ...r,
                  dataHora: new Date(r.dataHora).toISOString(),
                  preco: Math.round(Number(r.preco) * 100),
                  vagas: Number(r.vagas),
                })
                setDraft(null)
              }, 'Evento criado como rascunho. Revise e publique em Oficinas & Eventos.')
            }}
          >
            <div className="mp-grid">
              <Field label="Título do evento">
                <input
                  required
                  name="titulo"
                  maxLength={200}
                  defaultValue={draft.titulo || ''}
                />
              </Field>
              <Field label="Tipo de encontro">
                <select name="tipo" defaultValue={draft.tipo || 'evento'}>
                  <option value="evento">Evento</option>
                  <option value="oficina">Oficina</option>
                  <option value="aula">Aula</option>
                </select>
              </Field>
              <Field label="Data e horário confirmados">
                <input
                  required
                  type="datetime-local"
                  name="dataHora"
                  defaultValue={localDate(draft.dataHora)}
                />
              </Field>
              <Field label="Local confirmado">
                <input
                  required
                  name="local"
                  maxLength={300}
                  defaultValue={draft.local || ''}
                />
              </Field>
              <Field label="Preço por pessoa (R$)">
                <input
                  required
                  type="number"
                  name="preco"
                  min="0"
                  step=".01"
                  defaultValue={draft.preco == null ? '' : draft.preco / 100}
                />
              </Field>
              <Field label="Número de vagas">
                <input
                  required
                  type="number"
                  name="vagas"
                  min="1"
                  defaultValue={draft.vagas ?? ''}
                />
              </Field>
            </div>
            <Field label="Descrição do evento">
              <textarea
                required
                name="descricao"
                maxLength={5000}
                rows={5}
                defaultValue={draft.descricao || ''}
              />
            </Field>
            <div className="mp-toolbar">
              <button className="mp-primary">Criar rascunho de evento</button>
              <button type="button" onClick={() => setDraft(null)}>
                Fechar revisão
              </button>
            </div>
          </form>
        </article>
      )}
      <div className="mp-grid">
        {data.posts.map((p) => (
          <article className="mp-card" key={p.id}>
            <span className="mp-badge">
              {p.eventId ? 'Evento já criado' : 'Aguardando revisão'}{' '}
              {p.account && `· ${p.account}`}
            </span>
            <p className="mp-pre">{p.caption}</p>
            <a href={p.permalink} target="_blank" rel="noreferrer">
              Ver publicação original ↗
            </a>
            {!p.eventId && (
              <div className="mp-toolbar">
                <button
                  disabled={!data.ai}
                  onClick={() =>
                    run(async () => {
                      const r = await api.post(
                        `/platform/social/${p.id}/analyze`,
                      )
                      setDraft({ id: p.id, ...r.data })
                    }, 'Dados sugeridos pela IA. Confira com a publicação original.')
                  }
                >
                  Interpretar com IA
                </button>
                <button
                  onClick={() =>
                    setDraft({
                      id: p.id,
                      descricao: p.caption.slice(0, 5000),
                      pendencias: ['Preencha os dados confirmados do evento.'],
                    })
                  }
                >
                  Preencher evento
                </button>
              </div>
            )}
          </article>
        ))}
      </div>
      {!data.posts.length && (
        <p className="mp-empty">As publicações guardadas aparecerão aqui.</p>
      )}
    </>
  )
}
