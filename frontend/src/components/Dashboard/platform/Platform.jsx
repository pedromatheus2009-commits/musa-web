import { useEffect, useState } from 'react'
import api from '../../../services/api'
import './platform.css'
import Social from './Social'

export const platformTabs = [
  ['hoje', 'Hoje na Musa', '◉'],
  ['assistente', 'Minha assistente', '✦'],
  ['conversas', 'Conversas', '◌'],
  ['financeiro', 'Financeiro', '↗'],
  ['reservas', 'Reservas da casa', '◇'],
  ['organizacao', 'Organização & conteúdo', '☷'],
  ['estoque', 'Estoque do bar', '▤'],
  ['instagram', 'Instagram & eventos', '◎'],
  ['integracoes', 'Conexões', '↔'],
].map(([id, label, icon]) => ({ id, label, icon, adminOnly: true }))
const money = (v) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(
    (v || 0) / 100,
  )
const date = (v) =>
  v
    ? new Date(v).toLocaleString('pt-BR', {
        dateStyle: 'short',
        timeStyle: 'short',
      })
    : 'Sem data'
const day = () => new Date().toLocaleDateString('en-CA')
const msg = (e) =>
  e.response?.data?.error ||
  e.message ||
  'Não foi possível concluir. Tente novamente.'
const labels = {
  pending: 'Pendente',
  confirmed: 'Confirmada',
  cancelled: 'Cancelado',
  draft: 'Rascunho',
  approved: 'Aprovado',
  done: 'Concluído',
  open: 'Em aberto',
  settled: 'Liquidado',
  queued: 'Na fila',
  sending: 'Enviando',
  sent: 'Enviado',
  delivered: 'Entregue',
  read: 'Lido',
  uncertain: 'Envio não confirmado',
  failed: 'Falha',
  review: 'Revisão necessária',
  received: 'Recebida',
  processing: 'Em análise',
}
const apiPath = (p) => `/platform/${p}`
function Field({ label, children }) {
  return (
    <label className="mp-field">
      <span>{label}</span>
      {children}
    </label>
  )
}
function Empty({ children }) {
  return <p className="mp-empty">{children}</p>
}
function Badge({ children }) {
  return <span className="mp-badge">{children}</span>
}
function Form({ onSubmit, children }) {
  return (
    <form
      className="mp-card mp-form"
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit(new FormData(e.currentTarget), e.currentTarget)
      }}
    >
      {children}
    </form>
  )
}
function Metrics({ totals }) {
  return (
    <div className="mp-metrics">
      {[
        ['received', 'Entradas liquidadas'],
        ['paid', 'Saídas liquidadas'],
        ['receivable', 'A receber'],
        ['payable', 'A pagar'],
      ].map(([key, label]) => (
        <article className="mp-card" key={key}>
          <small>{label}</small>
          <strong>{money(totals[key])}</strong>
        </article>
      ))}
    </div>
  )
}

export default function Platform({ tab, onNavigate, onDirtyChange }) {
  const [data, setData] = useState(null),
    [error, setError] = useState(''),
    [notice, setNotice] = useState(''),
    [busy, setBusy] = useState(false)
  const endpoints = {
    hoje: 'overview',
    assistente: 'assistant',
    conversas: 'conversations',
    financeiro: 'finance',
    reservas: 'reservations',
    organizacao: 'operations',
    estoque: 'stock',
    instagram: 'social',
    integracoes: 'overview',
  }
  async function refresh() {
    const r = await api.get(apiPath(endpoints[tab]))
    setData(r.data)
    return r.data
  }
  useEffect(() => {
    let active = true
    setData(null)
    setError('')
    setNotice('')
    api
      .get(apiPath(endpoints[tab]))
      .then((r) => active && setData(r.data))
      .catch((e) => active && setError(msg(e)))
    return () => {
      active = false
    }
  }, [tab])
  async function run(fn, success = 'Salvo com sucesso.') {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      await fn()
      await refresh()
      setNotice(success)
    } catch (e) {
      setError(msg(e))
    } finally {
      setBusy(false)
    }
  }
  const title = platformTabs.find((t) => t.id === tab)?.label
  return (
    <section className="mp">
      <header className="mp-heading">
        <div>
          <span className="mp-kicker">Casa Musa · espaço de gestão</span>
          <h1>{title}</h1>
        </div>
        <button
          disabled={busy}
          onClick={() => run(async () => {}, 'Atualizado.')}
        >
          Atualizar
        </button>
      </header>
      {error && (
        <div role="alert" className="mp-alert">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="mp-notice">
          {notice}
        </div>
      )}
      {!data ? (
        <Empty>
          {error
            ? 'Confira a conexão com o servidor e tente atualizar.'
            : 'Carregando sua Musa…'}
        </Empty>
      ) : (
        <fieldset className="mp-content" disabled={busy}>
          {tab === 'hoje' && (
            <>
              <div className="mp-welcome">
                <h2>Uma casa cheia de possibilidades.</h2>
                <p>
                  Conversas, agenda e contas reunidas para cuidar do que
                  acontece aqui.
                </p>
                <Badge>
                  Assistente {data.assistant.enabled ? 'ativa' : 'pausada'}
                </Badge>
              </div>
              <Metrics totals={data.finance} />
              <p className="mp-muted">
                Valores acumulados de todos os lançamentos.
              </p>
              <div className="mp-grid">
                <article className="mp-card">
                  <h2>Precisa da sua atenção</h2>
                  <button onClick={() => onNavigate('conversas')}>
                    {data.unreadConversations} conversas com mensagens novas →
                  </button>
                  <p>{data.pendingTasks} tarefas ou conteúdos em andamento</p>
                  <p>{data.lowStock.length} itens no nível mínimo de estoque</p>
                  {data.notifications.slice(0, 6).map((n) => (
                    <div className="mp-row" key={n.id}>
                      <div>
                        <strong>{n.title}</strong>
                        <p>{n.body}</p>
                        <small>{date(n.createdAt)}</small>
                      </div>
                      <button
                        onClick={() =>
                          run(
                            () =>
                              api.post(apiPath(`notifications/${n.id}/read`)),
                            'Aviso marcado como lido.',
                          )
                        }
                      >
                        Lido
                      </button>
                    </div>
                  ))}
                </article>
                <article className="mp-card">
                  <h2>Próximos encontros</h2>
                  {!data.events.length && (
                    <Empty>
                      A agenda está pronta para receber os próximos eventos.
                    </Empty>
                  )}
                  {data.events.map((e) => (
                    <div className="mp-row" key={e.id}>
                      <div>
                        <strong>{e.titulo}</strong>
                        <p>
                          {date(e.dataHora)} · {e.local}
                        </p>
                      </div>
                      <Badge>{e.status}</Badge>
                    </div>
                  ))}
                  <button onClick={() => onNavigate('eventos')}>
                    Organizar oficinas e eventos →
                  </button>
                </article>
              </div>
            </>
          )}
          {tab === 'assistente' && (
            <Assistant data={data} run={run} onDirtyChange={onDirtyChange} />
          )}
          {tab === 'conversas' && <Conversations rows={data} run={run} />}
          {tab === 'financeiro' && <Finance data={data} run={run} />}
          {tab === 'reservas' && <Reservations rows={data} run={run} />}
          {tab === 'organizacao' && <Operations rows={data} run={run} />}
          {tab === 'estoque' && <Stock rows={data} run={run} />}
          {tab === 'instagram' && <Social data={data} run={run} />}
          {tab === 'integracoes' && <Connections data={data} run={run} />}
        </fieldset>
      )}
    </section>
  )
}

const guidance = [
  [
    'about',
    'Sobre a Casa Musa',
    'Conte a história, os espaços, os horários e o que torna a casa especial.',
  ],
  [
    'tone',
    'Jeito de conversar',
    'Como acolher, como se apresentar, palavras que gosta e expressões que prefere evitar.',
  ],
  [
    'customerCare',
    'Como tratar as clientes',
    'Como ouvir, orientar e lidar com reclamações ou situações delicadas.',
  ],
  [
    'reservations',
    'Reservas e locação da casa',
    'Etapas da reserva, sinal, capacidade, regras de uso e quando consultar você.',
  ],
  [
    'events',
    'Oficinas e eventos',
    'Participação, materiais, faixa etária, acessibilidade e normas dos encontros.',
  ],
  [
    'scheduling',
    'Agendamentos',
    'Horários, antecedência, duração, remarcações e intervalos.',
  ],
  [
    'payments',
    'Pagamentos e cancelamentos',
    'Condições aprovadas, descontos permitidos e regras de cancelamento.',
  ],
  [
    'handoff',
    'Quando chamar a Laís',
    'Exceções, dúvidas sem resposta e situações que exigem atendimento humano.',
  ],
  [
    'instructions',
    'Outras orientações',
    'Tudo o que a assistente precisa considerar no atendimento.',
  ],
]
function Assistant({ data, run, onDirtyChange }) {
  const [config, setConfig] = useState(data.settings.draft),
    [saved, setSaved] = useState(JSON.stringify(data.settings.draft)),
    [question, setQuestion] = useState(''),
    [history, setHistory] = useState([]),
    [answer, setAnswer] = useState(null)
  const dirty = JSON.stringify(config) !== saved
  useEffect(() => {
    onDirtyChange(dirty)
    return () => onDirtyChange(false)
  }, [dirty, onDirtyChange])
  useEffect(() => {
    setConfig(data.settings.draft)
    setSaved(JSON.stringify(data.settings.draft))
  }, [data.settings.revision])
  useEffect(() => {
    const fn = (e) => {
      if (dirty) {
        e.preventDefault()
        e.returnValue = ''
      }
    }
    window.addEventListener('beforeunload', fn)
    return () => window.removeEventListener('beforeunload', fn)
  }, [dirty])
  function change(key, value) {
    setConfig((c) => ({ ...c, [key]: value }))
  }
  const s = data.settings
  return (
    <>
      <div className="mp-toolbar">
        <Badge>
          {s.enabled
            ? 'Atendimento automático ativo'
            : 'Atendimento automático pausado'}
        </Badge>
        <Badge>
          {s.version
            ? `Versão publicada ${s.version}`
            : 'Nenhuma versão publicada'}
        </Badge>
        {dirty && <Badge>Alterações não salvas</Badge>}
      </div>
      <p>
        Ensine com suas palavras. Salvar mantém as orientações em rascunho;
        publicar passa a usá-las nas próximas respostas. A assistente consulta
        os eventos e as vagas da plataforma antes de responder.
      </p>
      <div className="mp-grid mp-assistant">
        <div>
          <div className="mp-card">
            <Field label="Adicionar orientação por áudio">
              <input
                type="file"
                accept="audio/*,video/webm"
                disabled={!data.integrations.audioInput}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file)
                    run(async () => {
                      if (file.size > 8 * 1024 * 1024)
                        throw Error('O áudio deve ter até 8 MB.')
                      const r = await api.post(
                        apiPath('assistant/transcribe'),
                        file,
                        { headers: { 'Content-Type': file.type } },
                      )
                      change(
                        'instructions',
                        [config.instructions, r.data.text]
                          .filter(Boolean)
                          .join('\n\n')
                          .slice(0, 12000),
                      )
                    }, 'Orientação transcrita em Outras orientações. Revise e salve o rascunho.')
                }}
              />
            </Field>
            <Field label="Nome da assistente">
              <input
                maxLength={80}
                value={config.name}
                onChange={(e) => change('name', e.target.value)}
              />
            </Field>
            {guidance.map(([key, label, hint]) => (
              <details key={key} open={key === 'about'}>
                <summary>{label}</summary>
                <Field label={hint}>
                  <textarea
                    rows={5}
                    maxLength={12000}
                    value={config[key]}
                    onChange={(e) => change(key, e.target.value)}
                  />
                </Field>
              </details>
            ))}
            <details>
              <summary>Exemplos de boas respostas</summary>
              <p>Mostre como você responderia a uma pergunta real.</p>
              {config.examples.map((ex, i) => (
                <div className="mp-example" key={i}>
                  <Field label={`Pergunta ${i + 1}`}>
                    <input
                      maxLength={1000}
                      value={ex.question}
                      onChange={(e) =>
                        change(
                          'examples',
                          config.examples.map((x, n) =>
                            n === i ? { ...x, question: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <Field label="Resposta esperada">
                    <textarea
                      maxLength={4000}
                      value={ex.answer}
                      onChange={(e) =>
                        change(
                          'examples',
                          config.examples.map((x, n) =>
                            n === i ? { ...x, answer: e.target.value } : x,
                          ),
                        )
                      }
                    />
                  </Field>
                  <button
                    onClick={() =>
                      change(
                        'examples',
                        config.examples.filter((_, n) => n !== i),
                      )
                    }
                  >
                    Remover exemplo
                  </button>
                </div>
              ))}
              <button
                disabled={config.examples.length >= 40}
                onClick={() =>
                  change('examples', [
                    ...config.examples,
                    { question: '', answer: '' },
                  ])
                }
              >
                Adicionar exemplo
              </button>
            </details>
            <details>
              <summary>Áudio e limite de atendimento</summary>
              <Field label="Quando a cliente enviar áudio">
                <select
                  value={config.responseMode}
                  onChange={(e) => change('responseMode', e.target.value)}
                >
                  <option value="text">
                    Entender o áudio e responder em texto
                  </option>
                  <option value="match_audio">
                    Entender e responder em áudio
                  </option>
                </select>
              </Field>
              <Field label="Voz da resposta">
                <select
                  value={config.voice}
                  onChange={(e) => change('voice', e.target.value)}
                >
                  {['alloy', 'coral', 'nova', 'sage'].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
              </Field>
              <Field label="Limite diário de respostas automáticas">
                <input
                  type="number"
                  min="1"
                  max="500"
                  value={config.dailyReplyLimit}
                  onChange={(e) =>
                    change('dailyReplyLimit', Number(e.target.value))
                  }
                />
              </Field>
              <p className="mp-muted">
                Ao atingir o limite, as novas conversas passam para atendimento
                humano. O contador reinicia à meia-noite UTC. Áudio depende da
                conexão de voz configurada.
              </p>
            </details>
          </div>
          <div className="mp-toolbar mp-save">
            <button
              className="mp-primary"
              onClick={() =>
                run(
                  () =>
                    api.put(apiPath('assistant/draft'), {
                      config,
                      revision: s.revision,
                    }),
                  'Rascunho salvo. O atendimento continua usando a versão publicada.',
                )
              }
            >
              Salvar rascunho
            </button>
            <button
              disabled={dirty}
              onClick={() =>
                run(
                  () =>
                    api.post(apiPath('assistant/publish'), {
                      revision: s.revision,
                    }),
                  'Orientações publicadas.',
                )
              }
            >
              Publicar orientações
            </button>
            <button
              disabled={dirty}
              onClick={() =>
                run(
                  () =>
                    api.post(apiPath('assistant/enabled'), {
                      enabled: !s.enabled,
                      revision: s.revision,
                    }),
                  s.enabled ? 'Assistente pausada.' : 'Assistente ativada.',
                )
              }
            >
              {s.enabled ? 'Pausar assistente' : 'Ativar assistente'}
            </button>
          </div>
        </div>
        <aside>
          <article className="mp-card">
            <h2>Experimente antes de publicar</h2>
            <p>
              O teste usa as orientações que você está editando. Nenhuma
              mensagem é enviada à cliente.
            </p>
            {history.map((m, i) => (
              <div
                key={i}
                className={`mp-bubble ${m.direction === 'out' ? 'mp-out' : ''}`}
              >
                <small>
                  {m.direction === 'in' ? 'Cliente de teste' : 'Assistente'}
                </small>
                <p>{m.text}</p>
              </div>
            ))}
            <Field label="Mensagem da cliente">
              <textarea
                rows={3}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </Field>
            <button
              className="mp-primary"
              disabled={!question.trim() || !data.integrations.ai}
              onClick={() =>
                run(async () => {
                  const messages = [
                    ...history,
                    { direction: 'in', text: question },
                  ].slice(-15)
                  const { data: r } = await api.post(
                    apiPath('assistant/test'),
                    { config, messages },
                  )
                  setHistory([...messages, { direction: 'out', text: r.reply }])
                  setAnswer(r)
                  setQuestion('')
                }, 'Teste concluído.')
              }
            >
              Testar resposta
            </button>
            <button
              onClick={() => {
                setHistory([])
                setAnswer(null)
              }}
            >
              Limpar teste
            </button>
            {!data.integrations.ai && (
              <p className="mp-muted">Conecte o serviço de IA para testar.</p>
            )}
            {answer?.handoff && (
              <p className="mp-notice">Chamaria a Laís: {answer.reason}</p>
            )}
            <Field label="Ou teste com um arquivo de áudio">
              <input
                type="file"
                accept="audio/*,video/webm"
                disabled={!data.integrations.audioInput}
                onChange={(e) => {
                  const file = e.target.files?.[0]
                  if (file)
                    run(async () => {
                      if (file.size > 8 * 1024 * 1024)
                        throw Error('O áudio deve ter até 8 MB.')
                      const r = await api.post(
                        apiPath('assistant/transcribe'),
                        file,
                        { headers: { 'Content-Type': file.type } },
                      )
                      setQuestion(r.data.text)
                    }, 'Áudio transcrito. Você pode revisar antes de testar.')
                }}
              />
            </Field>
          </article>
          <article className="mp-card">
            <h2>Histórico de orientações</h2>
            {!data.versions.length && (
              <Empty>Suas versões publicadas aparecerão aqui.</Empty>
            )}
            {data.versions.map((v) => (
              <div key={v.id} className="mp-row">
                <div>
                  <strong>Versão {v.version}</strong>
                  <p>{date(v.createdAt)}</p>
                </div>
                <button
                  disabled={dirty}
                  onClick={() =>
                    run(
                      () =>
                        api.post(apiPath('assistant/restore'), {
                          version: v.version,
                          revision: s.revision,
                        }),
                      'Versão copiada para o rascunho. Revise antes de publicar.',
                    )
                  }
                >
                  Usar no rascunho
                </button>
              </div>
            ))}
          </article>
        </aside>
      </div>
    </>
  )
}

function Conversations({ rows, run }) {
  const [selected, setSelected] = useState(null),
    [text, setText] = useState(''),
    [loadError, setLoadError] = useState('')
  async function open(id) {
    try {
      const { data } = await api.get(apiPath(`conversations/${id}`))
      setSelected(data)
      setLoadError('')
      await api.post(apiPath(`conversations/${id}/read`), {
        revision: data.revision,
      })
    } catch (e) {
      setLoadError(msg(e))
    }
  }
  useEffect(() => {
    if (!selected) return
    const t = setInterval(() => open(selected.id), 10000)
    return () => clearInterval(t)
  }, [selected?.id])
  return (
    <>
      <p>
        Mensagens recebidas geram um aviso individual. Ao assumir a conversa, as
        respostas automáticas ainda na fila são canceladas; um envio já iniciado
        pode terminar.
      </p>
      {loadError && (
        <p role="alert" className="mp-alert">
          {loadError}
        </p>
      )}
      <div className="mp-grid mp-inbox">
        <aside className="mp-card">
          {!rows.length && (
            <Empty>
              As conversas aparecerão aqui quando o número da Musa estiver
              conectado.
            </Empty>
          )}
          {rows.map((c) => (
            <button
              className={`mp-contact ${selected?.id === c.id ? 'mp-selected' : ''}`}
              key={c.id}
              onClick={() => open(c.id)}
            >
              <strong>
                {c.name} {c.unread > 0 && `(${c.unread})`}
              </strong>
              <small>
                {c.phone} · {c.mode === 'bot' ? 'Assistente' : 'Humano'}
              </small>
              <span>{c.messages[0]?.text?.slice(0, 75)}</span>
            </button>
          ))}
        </aside>
        <article className="mp-card">
          {!selected ? (
            <Empty>Escolha uma conversa para ver o histórico.</Empty>
          ) : (
            <>
              <div className="mp-toolbar">
                <h2>{selected.name}</h2>
                <button
                  onClick={() =>
                    run(async () => {
                      await api.post(
                        apiPath(`conversations/${selected.id}/mode`),
                        {
                          mode: selected.mode === 'bot' ? 'human' : 'bot',
                          revision: selected.revision,
                        },
                      )
                      await open(selected.id)
                    }, 'Modo de atendimento atualizado.')
                  }
                >
                  {selected.mode === 'bot'
                    ? 'Assumir conversa'
                    : 'Devolver à assistente'}
                </button>
              </div>
              <div className="mp-messages">
                {selected.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`mp-bubble ${m.direction === 'out' ? 'mp-out' : ''}`}
                  >
                    <small>
                      {m.direction === 'in'
                        ? 'Cliente'
                        : m.replyToId
                          ? 'Assistente'
                          : 'Equipe'}{' '}
                      · {date(m.createdAt)}{' '}
                      {m.kind === 'audio' ? '· áudio' : ''}
                    </small>
                    <p>{m.text}</p>
                    <small>{labels[m.status] || m.status}</small>
                    {m.error && <p className="mp-alert">{m.error}</p>}
                  </div>
                ))}
              </div>
              <Field label="Responder como equipe da Musa">
                <textarea
                  maxLength={4000}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                />
              </Field>
              <button
                className="mp-primary"
                disabled={!text.trim()}
                onClick={() =>
                  run(async () => {
                    await api.post(
                      apiPath(`conversations/${selected.id}/reply`),
                      { text },
                    )
                    setText('')
                    await open(selected.id)
                  }, 'Resposta colocada na fila de envio.')
                }
              >
                Enviar resposta
              </button>
            </>
          )}
        </article>
      </div>
    </>
  )
}

function Finance({ data, run }) {
  const [edit, setEdit] = useState(null)
  async function save(f, form) {
    const raw = Object.fromEntries(f)
    const payload = {
      ...raw,
      amount: Math.round(Number(raw.amount) * 100),
      fee: Math.round(Number(raw.fee) * 100),
      settledAmount: Math.round(Number(raw.settledAmount) * 100),
      settledAt: raw.settledAt || null,
    }
    await run(async () => {
      await api[edit ? 'put' : 'post'](
        apiPath(edit ? `finance/${edit.id}` : 'finance'),
        { ...payload, ...(edit ? { revision: edit.revision } : {}) },
      )
      setEdit(null)
      form.reset()
    })
  }
  return (
    <>
      <Metrics totals={data.totals} />
      <p className="mp-muted">
        Acumulado dos lançamentos exibidos. Venda aprovada e dinheiro recebido
        no banco são etapas diferentes.
      </p>
      {data.limited && (
        <p role="alert">
          Exibindo os últimos 1.000 registros. Exporte para consultar o
          histórico completo.
        </p>
      )}
      <Form key={edit?.id || 'new'} onSubmit={save}>
        <h2>{edit ? 'Editar lançamento' : 'Registrar receita ou custo'}</h2>
        <div className="mp-grid">
          <Field label="Tipo">
            <select name="type" defaultValue={edit?.type || 'income'}>
              <option value="income">Receita</option>
              <option value="expense">Despesa</option>
            </select>
          </Field>
          <Field label="Centro">
            <select name="center" defaultValue={edit?.center || 'Bar'}>
              {[
                'Bar',
                'Oficinas',
                'Eventos',
                'Locações',
                'Loja e Baú',
                'Administrativo',
              ].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Descrição">
            <input
              name="description"
              required
              minLength={2}
              maxLength={200}
              defaultValue={edit?.description}
            />
          </Field>
          <Field label="Cliente ou fornecedor">
            <input
              name="counterparty"
              maxLength={200}
              defaultValue={edit?.counterparty}
            />
          </Field>
          {[
            ['amount', 'Valor bruto (R$)'],
            ['fee', 'Taxas / descontos (R$)'],
            ['settledAmount', 'Já recebido ou pago (R$)'],
          ].map(([k, l]) => (
            <Field key={k} label={l}>
              <input
                name={k}
                type="number"
                min={k === 'amount' ? '.01' : '0'}
                step=".01"
                required
                defaultValue={(edit?.[k] || 0) / 100}
              />
            </Field>
          ))}
          <Field label="Vencimento">
            <input
              name="dueAt"
              type="date"
              required
              defaultValue={edit?.dueAt?.slice(0, 10) || day()}
            />
          </Field>
          <Field label="Data do recebimento ou pagamento">
            <input
              name="settledAt"
              type="date"
              defaultValue={edit?.settledAt?.slice(0, 10)}
            />
          </Field>
          <Field label="Situação">
            <select name="status" defaultValue={edit?.status || 'open'}>
              {['open', 'settled', 'cancelled'].map((x) => (
                <option key={x} value={x}>
                  {labels[x]}
                </option>
              ))}
            </select>
          </Field>
        </div>
        <Field label="Observações">
          <textarea name="note" maxLength={4000} defaultValue={edit?.note} />
        </Field>
        <div className="mp-toolbar">
          <button className="mp-primary">Salvar lançamento</button>
          {edit && (
            <button type="button" onClick={() => setEdit(null)}>
              Cancelar edição
            </button>
          )}
        </div>
      </Form>
      <div className="mp-toolbar">
        <h2>Recebimentos e custos</h2>
        <button
          onClick={() =>
            run(async () => {
              const r = await api.get(apiPath('finance/export'), {
                responseType: 'blob',
              })
              const url = URL.createObjectURL(r.data),
                a = document.createElement('a')
              a.href = url
              a.download = 'musa-financeiro.csv'
              a.click()
              setTimeout(() => URL.revokeObjectURL(url), 1000)
            }, 'Planilha exportada em CSV.')
          }
        >
          Exportar planilha
        </button>
      </div>
      <div className="mp-table">
        <table>
          <thead>
            <tr>
              <th>Descrição</th>
              <th>Centro</th>
              <th>Vencimento</th>
              <th>Líquido</th>
              <th>Liquidado</th>
              <th>Situação</th>
              <th>Ação</th>
            </tr>
          </thead>
          <tbody>
            {data.entries.map((e) => (
              <tr key={e.id}>
                <td>
                  {e.description}
                  <small>{e.type === 'income' ? 'Receita' : 'Despesa'}</small>
                </td>
                <td>{e.center}</td>
                <td>
                  {new Date(e.dueAt).toLocaleDateString('pt-BR', {
                    timeZone: 'UTC',
                  })}
                </td>
                <td>{money(e.amount - e.fee)}</td>
                <td>{money(e.settledAmount)}</td>
                <td>{labels[e.status]}</td>
                <td>
                  <button onClick={() => setEdit(e)}>Editar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!data.entries.length && (
          <Empty>
            Nenhum lançamento ainda. Comece com os valores reais da casa.
          </Empty>
        )}
      </div>
    </>
  )
}

function Reservations({ rows, run }) {
  return (
    <>
      <p>
        Controle de uso dos espaços, com bloqueio de horários sobrepostos. A
        agenda de oficinas permanece na área de eventos; confira ambas antes de
        reservar.
      </p>
      <Form
        onSubmit={(f, form) =>
          run(async () => {
            const raw = Object.fromEntries(f)
            await api.post(apiPath('reservations'), {
              ...raw,
              startsAt: new Date(raw.startsAt).toISOString(),
              endsAt: new Date(raw.endsAt).toISOString(),
            })
            form.reset()
          })
        }
      >
        <h2>Nova reserva</h2>
        <div className="mp-grid">
          {[
            ['space', 'Espaço', 'text'],
            ['customer', 'Cliente', 'text'],
            ['contact', 'Contato', 'text'],
            ['startsAt', 'Início', 'datetime-local'],
            ['endsAt', 'Fim', 'datetime-local'],
          ].map(([k, l, t]) => (
            <Field key={k} label={l}>
              <input required name={k} type={t} />
            </Field>
          ))}
        </div>
        <Field label="Combinados e observações">
          <textarea name="note" maxLength={4000} />
        </Field>
        <button className="mp-primary">Solicitar reserva</button>
      </Form>
      <div className="mp-card">
        <h2>Reservas da casa</h2>
        {!rows.length && <Empty>Nenhuma reserva cadastrada.</Empty>}
        {rows.map((r) => (
          <div className="mp-row" key={r.id}>
            <div>
              <strong>
                {r.customer} · {r.space}
              </strong>
              <p>
                {date(r.startsAt)} até {date(r.endsAt)}
              </p>
              <p>{r.contact}</p>
              <p>{r.note}</p>
              <Badge>{labels[r.status]}</Badge>
            </div>
            {r.status !== 'cancelled' && (
              <div className="mp-toolbar">
                {r.status === 'pending' && (
                  <button
                    onClick={() =>
                      run(() =>
                        api.post(apiPath(`reservations/${r.id}/status`), {
                          status: 'confirmed',
                          revision: r.revision,
                        }),
                      )
                    }
                  >
                    Confirmar
                  </button>
                )}
                <button
                  onClick={() =>
                    run(() =>
                      api.post(apiPath(`reservations/${r.id}/status`), {
                        status: 'cancelled',
                        revision: r.revision,
                      }),
                    )
                  }
                >
                  Cancelar reserva
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </>
  )
}

function Operations({ rows, run }) {
  const [filter, setFilter] = useState('all')
  return (
    <>
      <p>
        Planeje a rotina e prepare publicações. Os conteúdos ficam guardados
        aqui; o envio automático às redes depende da conexão com a Meta.
      </p>
      <Form
        onSubmit={(f, form) =>
          run(async () => {
            const raw = Object.fromEntries(f)
            await api.post(apiPath('operations'), {
              ...raw,
              dueAt: raw.dueAt ? new Date(raw.dueAt).toISOString() : null,
              sourceUrl: raw.sourceUrl || null,
            })
            form.reset()
          })
        }
      >
        <h2>O que vamos organizar?</h2>
        <div className="mp-grid">
          <Field label="Tipo">
            <select name="kind">
              <option value="task">Tarefa da casa</option>
              <option value="publication">Conteúdo para publicar</option>
            </select>
          </Field>
          <Field label="Título">
            <input name="title" required minLength={2} maxLength={200} />
          </Field>
          <Field label="Data planejada">
            <input type="datetime-local" name="dueAt" />
          </Field>
          <Field label="Responsável">
            <input name="assignee" maxLength={100} />
          </Field>
          <Field label="Link de referência">
            <input
              type="url"
              name="sourceUrl"
              placeholder="https://www.instagram.com/p/..."
            />
          </Field>
        </div>
        <Field label="Descrição, legenda ou roteiro">
          <textarea name="description" rows={5} maxLength={16000} />
        </Field>
        <button className="mp-primary">Guardar rascunho</button>
      </Form>
      <Field label="Exibir">
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Tudo</option>
          <option value="task">Tarefas</option>
          <option value="publication">Publicações</option>
        </select>
      </Field>
      <div className="mp-grid">
        {rows
          .filter((r) => filter === 'all' || r.kind === filter)
          .map((r) => (
            <article className="mp-card" key={r.id}>
              <Badge>
                {r.kind === 'task' ? 'Tarefa' : 'Publicação'} ·{' '}
                {labels[r.status]}
              </Badge>
              <h2>{r.title}</h2>
              <p className="mp-pre">{r.description}</p>
              <p>
                {date(r.dueAt)} · {r.assignee || 'Sem responsável'}
              </p>
              {r.sourceUrl && (
                <a href={r.sourceUrl} target="_blank" rel="noreferrer">
                  Abrir referência ↗
                </a>
              )}
              <Field label="Etapa">
                <select
                  value={r.status}
                  onChange={(e) =>
                    run(() =>
                      api.put(apiPath(`operations/${r.id}`), {
                        kind: r.kind,
                        title: r.title,
                        description: r.description,
                        dueAt: r.dueAt,
                        sourceUrl: r.sourceUrl,
                        assignee: r.assignee || '',
                        revision: r.revision,
                        status: e.target.value,
                      }),
                    )
                  }
                >
                  {['draft', 'approved', 'done', 'cancelled'].map((x) => (
                    <option key={x} value={x}>
                      {labels[x]}
                    </option>
                  ))}
                </select>
              </Field>
            </article>
          ))}
      </div>
      {!rows.length && (
        <Empty>
          Seu planejamento começa com a primeira tarefa ou publicação.
        </Empty>
      )}
    </>
  )
}

function Stock({ rows, run }) {
  return (
    <>
      <p>
        Entradas, consumo e perdas do bar. Cada movimento fica registrado;
        saídas não podem ultrapassar o saldo disponível.
      </p>
      <Form
        onSubmit={(f, form) =>
          run(async () => {
            const r = Object.fromEntries(f)
            await api.post(apiPath('stock'), {
              ...r,
              minimum: Number(r.minimum),
              unitCost: Math.round(Number(r.unitCost) * 100),
            })
            form.reset()
          })
        }
      >
        <h2>Cadastrar insumo</h2>
        <div className="mp-grid">
          <Field label="Nome">
            <input name="name" required minLength={2} maxLength={100} />
          </Field>
          <Field label="Unidade">
            <select name="unit">
              {['un', 'ml', 'g', 'l', 'kg'].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </Field>
          <Field label="Estoque mínimo">
            <input
              type="number"
              name="minimum"
              min="0"
              step=".001"
              defaultValue="0"
              required
            />
          </Field>
          <Field label="Custo por unidade (R$)">
            <input
              type="number"
              name="unitCost"
              min="0"
              step=".01"
              defaultValue="0"
              required
            />
          </Field>
        </div>
        <button className="mp-primary">Cadastrar item</button>
      </Form>
      <div className="mp-grid">
        {rows.map((r) => (
          <article className="mp-card" key={r.id}>
            <h2>{r.name}</h2>
            <strong className="mp-stock">
              {Number(r.quantity).toLocaleString('pt-BR')} {r.unit}
            </strong>
            <p>
              Mínimo {Number(r.minimum)} · custo {money(r.unitCost)}/{r.unit}
            </p>
            {Number(r.quantity) <= Number(r.minimum) && (
              <Badge>Repor estoque</Badge>
            )}
            <form
              className="mp-form"
              onSubmit={(e) => {
                e.preventDefault()
                const form = e.currentTarget,
                  f = new FormData(form)
                const payload = {
                  id: crypto.randomUUID(),
                  quantity: Number(f.get('quantity')),
                  reason: f.get('reason'),
                }
                run(async () => {
                  await api.post(apiPath(`stock/${r.id}/movements`), payload)
                  form.reset()
                })
              }}
            >
              <Field label="Quantidade (+ entrada / − saída)">
                <input name="quantity" type="number" step=".001" required />
              </Field>
              <Field label="Motivo">
                <input name="reason" required minLength={3} maxLength={200} />
              </Field>
              <button>Registrar movimento</button>
            </form>
            <details>
              <summary>Últimos movimentos</summary>
              {r.movements.map((m) => (
                <p key={m.id}>
                  {Number(m.quantity) > 0 ? '+' : ''}
                  {Number(m.quantity)} · {m.reason} · {date(m.createdAt)}
                </p>
              ))}
            </details>
          </article>
        ))}
      </div>
      {!rows.length && (
        <Empty>Cadastre os insumos e registre a primeira entrada.</Empty>
      )}
    </>
  )
}

const integrations = [
  [
    'ai',
    'Inteligência da assistente',
    'Respostas orientadas pela Laís e pela agenda.',
  ],
  [
    'whatsapp',
    'WhatsApp da Casa Musa',
    'Entrada de mensagens, respostas e confirmação de entrega.',
  ],
  ['audioInput', 'Entender áudios', 'Transcrição dos áudios recebidos.'],
  [
    'audioOutput',
    'Responder em áudio',
    'Voz da assistente para respostas faladas.',
  ],
  ['payments', 'Pagamentos', 'Checkout de oficinas e eventos.'],
  ['push', 'Avisos no celular', 'Uma notificação por mensagem recebida.'],
  [
    'instagram',
    'Instagram',
    'Importação de legendas de perfis autorizados e preparação de rascunhos de eventos.',
  ],
  [
    'calls',
    'Ligações',
    'Etapa futura, sujeita à disponibilidade da conta e autorização de chamadas.',
  ],
  [
    'calendar',
    'Calendário externo',
    'Sincronização externa ainda pendente. Reservas internas já estão disponíveis.',
  ],
]
function Connections({ data, run }) {
  return (
    <>
      <p>
        “Configurado” significa que as credenciais necessárias estão presentes
        no servidor. A confirmação do funcionamento exige um teste real de cada
        serviço.
      </p>
      <div className="mp-grid">
        {integrations.map(([key, title, description]) => (
          <article className="mp-card" key={key}>
            <Badge>
              {data.integrations[key]
                ? 'Configurado · testar conexão'
                : 'Pendente'}
            </Badge>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        ))}
      </div>
      <article className="mp-card">
        <h2>Avisos neste aparelho</h2>
        <p>
          Autorize neste celular para receber avisos de cada mensagem. O
          funcionamento depende da permissão do navegador e das configurações de
          notificação do aparelho.
        </p>
        <p>
          No iPhone, adicione a plataforma à Tela de Início e abra por esse
          atalho antes de ativar os avisos.
        </p>
        <button
          className="mp-primary"
          disabled={!data.integrations.push}
          onClick={() =>
            run(async () => {
              if (!('serviceWorker' in navigator) || !('PushManager' in window))
                throw Error(
                  'Este navegador não oferece notificações para a plataforma.',
                )
              const {
                data: { publicKey },
              } = await api.get(apiPath('push/key'))
              if (!publicKey)
                throw Error('Notificações ainda não configuradas.')
              const permission = await Notification.requestPermission()
              if (permission !== 'granted')
                throw Error('Permissão de notificação não concedida.')
              const registration =
                await navigator.serviceWorker.register('/musa-sw.js')
              await navigator.serviceWorker.ready
              const b64 = publicKey.replace(/-/g, '+').replace(/_/g, '/')
              const bytes = Uint8Array.from(
                atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, '=')),
                (c) => c.charCodeAt(0),
              )
              const subscription =
                (await registration.pushManager.getSubscription()) ||
                (await registration.pushManager.subscribe({
                  userVisibleOnly: true,
                  applicationServerKey: bytes,
                }))
              await api.post(apiPath('push'), subscription.toJSON())
            }, 'Avisos ativados neste aparelho.')
          }
        >
          Ativar avisos neste aparelho
        </button>
        <button
          onClick={() =>
            run(async () => {
              const registration =
                await navigator.serviceWorker?.getRegistration('/')
              const subscription =
                await registration?.pushManager.getSubscription()
              if (subscription) {
                await api.delete(apiPath('push'), {
                  data: { endpoint: subscription.endpoint },
                })
                await subscription.unsubscribe()
              }
            }, 'Avisos desativados neste aparelho.')
          }
        >
          Desativar avisos
        </button>
      </article>
    </>
  )
}
