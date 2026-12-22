import { tempoDeCasa } from "./tempo.js";
import {
  dial,
  traces,
  gauge,
  enter,
  animate,
  confirmChoice,
  motion,
  prefers,
} from "./hud.js";
const $ = (s) => document.querySelector(s),
  root = $("#app"),
  dialog = $("dialog");
let base,
  svg,
  S,
  version,
  timer,
  busy = false,
  locked = false;
let page = "Pessoas",
  tab = "Classificação",
  query = "",
  filters = {},
  id,
  shown = [],
  msgTimer;
const tabs = ["Classificação", "Família", "Igreja", "Cadastro"];
const statuses = {
  membro: "Membro",
  congregado: "Congregado",
  aguardando_aprovacao: "Aguardando aprovação",
  visitante: "Visitante",
};
const defaults = [
  "Pontualidade",
  "Frequência",
  "Comprometimento",
  "É dizimista?",
  "É primiciante?",
  "Tem feito discipulado?",
  "Potencial líder?",
].map((name, i) => ({
  name,
  key: [
    "pontualidade",
    "frequencia",
    "comprometimento",
    "fidelidade",
    "primiciante",
    "discipulado",
    "potencial_lider",
  ][i],
  type: i < 3 ? "stars" : "yn",
}));
const all = () => [...base.people, ...base.visitors],
  criteria = () => [...defaults, ...S.extra],
  ministries = () => [...base.ministries, ...S.ministries];
const person = (key) => all().find((p) => p.id === key),
  local = (p) => S.profiles[p.id] || {},
  rates = (p) => local(p).ratings || {};
const teams = (p) =>
  local(p).ministries ?? [
    ...new Set([...(p.ministries || []), ...(p.leads || [])]),
  ];
const mentor = (p) =>
  Object.hasOwn(local(p), "mentor") ? local(p).mentor : p.mentor;
const team = (k) => ministries().find((m) => m.key === k)?.name || k;
const e = (t) =>
  String(t ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const norm = (t) =>
  String(t ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
const date = (d) => (d ? d.slice(0, 10).split("-").reverse().join("/") : "");
const icon = (n, w = 19) =>
  '<svg width="' +
  w +
  '" height="' +
  w +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  (svg[n] || [])
    .map(
      ([t, attrs]) =>
        "<" +
        t +
        " " +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(" ") +
        "/>",
    )
    .join("") +
  "</svg>";
const avatar = (p, lg = false) => {
  let a = p.name.trim().split(/\s+/),
    initials = (a[0][0] + (a.length > 1 ? a.at(-1)[0] : "")).toUpperCase();
  return (
    '<span class="avatar ' +
    (lg ? "large" : "") +
    '">' +
    e(initials) +
    (p.photo ? '<img alt="" data-picture="' + p.id + '">' : "") +
    "</span>"
  );
};
const pictures = new Map();
const watcher = new IntersectionObserver((entries) =>
  entries.forEach(async ({ target: t, isIntersecting }) => {
    if (!isIntersecting) return;
    watcher.unobserve(t);
    let k = t.dataset.picture;
    if (!pictures.has(k))
      pictures.set(
        k,
        api("/photo/" + k).then((b) => URL.createObjectURL(b)),
      );
    try {
      const url = await pictures.get(k);
      if (!locked && t.isConnected) t.src = url;
    } catch {
      pictures.delete(k);
    }
  }),
);
function photos() {
  document
    .querySelectorAll("[data-picture]:not([src])")
    .forEach((t) => watcher.observe(t));
}
function notify(s) {
  let t = $("#toast");
  t.textContent = s;
  t.className = "show";
  clearTimeout(msgTimer);
  msgTimer = setTimeout(() => (t.className = ""), 3400);
}
window.addEventListener("pageshow", (event) => {
  if (event.persisted) location.reload();
});
function lock() {
  locked = true;
  clearTimeout(timer);
  dialog.close();
  dialog.innerHTML = "";
  watcher.disconnect();
  for (let p of pictures.values())
    p.then((url) => URL.revokeObjectURL(url)).catch(() => {});
  root.innerHTML =
    '<div class="locked"><img src="/images/logo-casa-forte.png" alt="Igreja Casa Forte"><h2>Sessão encerrada</h2><a href="/admin">Voltar ao administrativo</a></div>';
}
async function api(path, body) {
  const res = await fetch("/admin/painel-pastoral" + path, {
    cache: "no-store",
    redirect: "error",
    headers: { "X-Pastoral": "1", "Content-Type": "application/json" },
    ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
  });
  if (res.status === 401 || res.status === 403) {
    lock();
    throw Error("Sessão encerrada");
  }
  if (res.status === 409)
    throw Error("Outra janela salvou mudanças. Recarregue antes de editar.");
  if (!res.ok) throw Error("Não foi possível salvar. Confira os dados.");
  clearTimeout(timer);
  timer = setTimeout(lock, 30 * 60 * 1000);
  return path.startsWith("/photo/") ? res.blob() : res.json();
}
async function save(change, msg) {
  if (busy || locked) return false;
  let next = structuredClone(S);
  change(next);
  busy = true;
  try {
    let r = await api("/save", { state: next, version });
    if (locked) return false;
    S = next;
    version = r.version;
    if (msg) notify(msg);
    return true;
  } catch (err) {
    if (dialog.open) dialog.querySelector(".error").textContent = err.message;
    else notify(err.message);
    return false;
  } finally {
    busy = false;
  }
}
const patch = (key, updates, msg) =>
  save((d) => {
    d.profiles[key] = { ...d.profiles[key], ...updates };
  }, msg);
const btn = (action, label, ico = "", css = "", value = "") =>
  '<button type="button" class="' +
  css +
  '" data-act="' +
  action +
  '" data-value="' +
  e(value) +
  '">' +
  (ico ? icon(ico, 17) : "") +
  e(label) +
  "</button>";
const only = (action, n, label, value = "", css = "") =>
  '<button type="button" class="square ' +
  css +
  '" data-act="' +
  action +
  '" data-value="' +
  e(value) +
  '" title="' +
  e(label) +
  '" aria-label="' +
  e(label) +
  '">' +
  icon(n) +
  "</button>";
const label = (p) => statuses[p.status] || p.status;
const menu = [
  ["Pessoas", "UsersRound"],
  ["Classificação", "ListChecks"],
  ["Ministérios", "Church"],
  ["Discipulado", "BookOpen"],
  ["Visitantes", "UserRoundPlus"],
];
const digits = (n, len = 3) => String(n).padStart(len, "0");
const chrome = document.documentElement;
let animationsOff = false;
const motionButton = () =>
  only(
    "motion",
    motion() ? "Pause" : "Play",
    motion()
      ? "Pausar animações"
      : prefers.matches
        ? "Movimento reduzido no sistema"
        : "Ativar animações",
  );
function updateMotion() {
  chrome.classList.toggle("still", animationsOff || prefers.matches);
  if (!motion())
    document.getAnimations().forEach((a) => {
      if (!a.animationName) a.finish();
    });
  const old = $("[data-act=motion]");
  if (old) old.outerHTML = motionButton();
}
prefers.addEventListener("change", updateMotion);
updateMotion();
function shell() {
  root.innerHTML =
    '<header><div class="wrap nav"><img class="brand" src="/images/logo-casa-forte.png" alt="Igreja Casa Forte"><nav>' +
    menu
      .map(([n, i]) => btn("page", n, i, page === n ? "on" : "", n))
      .join("") +
    '</nav><div class="access"><span><i></i> Privado</span>' +
    motionButton() +
    only("lock", "ArrowLeft", "Voltar ao administrativo") +
    "</div></div></header>" +
    '<main class="wrap"><div class="heading"><h1>' +
    page +
    '</h1><div class="rail" aria-hidden="true"></div>' +
    btn("criteria", "Critérios", "Settings2", "outline") +
    '</div><section class="metrics"></section><section id="teams"></section><div class="columns"><section class="directory panel"><div class="tools"><label class="search">' +
    icon("Search") +
    '<input type="search" autocomplete="off" id="q" aria-label="Buscar pessoa" placeholder="Nome ou telefone" value="' +
    e(query) +
    '"></label>' +
    only("filters", "SlidersHorizontal", "Filtros") +
    '</div><div id="listTitle"></div><div id="list"></div></section><section class="record" id="record"></section></div><footer>' +
    icon("Monitor", 15) +
    " Painel privado <span></span> Dados de " +
    new Date(base.imported).toLocaleDateString("pt-BR", {
      timeZone: "America/Sao_Paulo",
    }) +
    "</footer></main>";
  $("#q").oninput = (ev) => {
    query = ev.target.value;
    directory(true);
  };
  metrics();
  directory(true);
  enter();
}
const complete = (p) => criteria().every((c) => Object.hasOwn(rates(p), c.key));
function metrics() {
  const b = base.people,
    count = b.filter(
      (p) => Object.keys(rates(p)).length === criteria().length,
    ).length;
  let data =
    page === "Classificação"
      ? [
          ["Todas as fichas", b.length, "UsersRound", ""],
          ["Pendentes", b.length - count, "Clock3", "pending"],
          ["Completas", count, "CheckCheck", "rated"],
          [
            "Potenciais líderes",
            b.filter((p) => rates(p).potencial_lider === true).length,
            "UserRoundCheck",
            "potential",
          ],
        ]
      : page === "Visitantes"
        ? [
            ["Visitantes", base.visitors.length, "UserRoundPlus", ""],
            [
              "Com telefone",
              base.visitors.filter((p) => p.phone).length,
              "Phone",
              "phone",
            ],
            [
              "Com familiar",
              base.visitors.filter((p) => relations(p).length).length,
              "Heart",
              "family",
            ],
            [
              "Classificados",
              base.visitors.filter(
                (p) => Object.keys(rates(p)).length === criteria().length,
              ).length,
              "Star",
              "rated",
            ],
          ]
        : page === "Discipulado"
          ? [
              [
                "Com discipulador",
                b.filter(mentor).length,
                "UsersRound",
                "mentor",
              ],
              [
                "Discipuladores",
                b.filter(
                  (p) => p.discipler || b.some((d) => mentor(d) === p.id),
                ).length,
                "BookOpen",
                "leader",
              ],
              [
                "Com encontro",
                b.filter((p) => p.meetings.length).length,
                "CalendarCheck",
                "met",
              ],
              [
                "Sem vínculo",
                b.filter((p) => !mentor(p)).length,
                "UserRound",
                "alone",
              ],
            ]
          : [
              ["Total de pessoas", b.length, "UsersRound", ""],
              [
                "Membros",
                b.filter((p) => p.status === "membro").length,
                "UserRoundCheck",
                "members",
              ],
              [
                "Com discipulador",
                b.filter(mentor).length,
                "BookOpen",
                "mentor",
              ],
              ["Classificados", count, "Star", "rated"],
            ];
  const denominator = page === "Visitantes" ? base.visitors.length : b.length;
  $(".metrics").innerHTML = data
    .map(
      ([n, v, i, k]) =>
        '<button data-act="metric" data-value="' +
        k +
        '" class="metric ' +
        ((filters.metric || "") === k ? "active" : "") +
        '"><span class="tile">' +
        gauge(v, denominator) +
        icon(i, 22) +
        "</span><span><strong>" +
        v +
        "</strong><span>" +
        n +
        "</span></span><i></i></button>",
    )
    .join("");
  $("#teams").innerHTML =
    page === "Ministérios"
      ? '<div class="pills">' +
        ministries()
          .map((m) =>
            btn(
              "team",
              m.name +
                "  ·  " +
                b.filter((p) => teams(p).includes(m.key)).length,
              "",
              filters.team === m.key ? "chosen" : "outline",
              m.key,
            ),
          )
          .join("") +
        btn("newTeam", "Novo ministério", "Plus", "plain") +
        "</div>"
      : "";
}
function matches(p) {
  const f = filters,
    r = rates(p),
    n = Object.keys(r).length,
    full = n === criteria().length;
  if (
    query &&
    !norm(p.name + " " + (p.phone || "") + " " + (p.email || "")).includes(
      norm(query),
    ) &&
    !(
      query.replace(/\D/g, "") &&
      String(p.phone).replace(/\D/g, "").includes(query.replace(/\D/g, ""))
    )
  )
    return false;
  if (
    (f.status && p.status !== f.status) ||
    (f.team &&
      (f.team === "none" ? teams(p).length : !teams(p).includes(f.team)))
  )
    return false;
  if (
    (f.group && !p.groups?.includes(f.group)) ||
    (f.guide && mentor(p) !== f.guide)
  )
    return false;
  if (f.progress && f.progress !== (full ? "full" : n ? "partial" : "none"))
    return false;
  if (
    f.criterion &&
    (f.score
      ? String(r[f.criterion]) !== f.score
      : r[f.criterion] === undefined)
  )
    return false;
  return (
    !f.metric ||
    {
      pending: !full,
      potential: r.potencial_lider === true,
      mentor: !!mentor(p),
      members: p.status === "membro",
      rated: full,
      met: !!p.meetings?.length,
      alone: !mentor(p),
      leader: p.discipler || base.people.some((d) => mentor(d) === p.id),
      family: !!relations(p).length,
      phone: !!p.phone,
    }[f.metric]
  );
}
const byName = (a, b) =>
  a.name.localeCompare(b.name, "pt-BR", { sensitivity: "base" });
function directory(reset = false, keep = false) {
  let b = page === "Visitantes" ? base.visitors : base.people;
  shown = b.filter(matches).sort(byName);
  if (keep && id && !shown.some((p) => p.id === id))
    shown = [person(id), ...shown];
  if (!shown.some((p) => p.id === id)) id = shown[0]?.id;
  const active = Object.values(filters).filter(Boolean).length;
  $("#listTitle").innerHTML =
    "<span>" +
    shown.length +
    (shown.length === 1 ? " pessoa" : " pessoas") +
    "</span>" +
    (active || query
      ? btn("clear", "Limpar filtros", "X", "plain")
      : "<span>A – Z</span>");
  $("[data-act=filters]").classList.toggle("chosen", !!active);
  let list = $("#list"),
    scroll = reset ? 0 : list.scrollTop;
  if (keep && id && !matches(person(id))) {
    scroll = 0;
    $("#listTitle span").textContent = "Ficha aberta fora do filtro";
  }
  watcher.disconnect();
  list.innerHTML =
    shown
      .map((p) => {
        const t = teams(p),
          desc =
            page === "Classificação"
              ? Object.keys(rates(p)).length +
                " / " +
                criteria().length +
                " critérios · " +
                tempoDeCasa(p.church_since_month)
              : page === "Discipulado"
                ? mentor(p)
                  ? "Com " + person(mentor(p))?.name
                  : "Sem discipulador"
                : page === "Visitantes"
                  ? [p.cidade, date(p.data_visita)].filter(Boolean).join(" • ")
                  : t.length
                    ? team(t[0]) + (t.length > 1 ? " +" + (t.length - 1) : "")
                    : p.status === "membro"
                      ? "Sem ministério"
                      : label(p);
        return (
          '<button class="person ' +
          (id === p.id ? "selected" : "") +
          '" data-act="pick" data-value="' +
          p.id +
          '">' +
          avatar(p) +
          '<span class="who"><strong>' +
          e(p.name) +
          "</strong><small>" +
          e(desc || "Visitante") +
          "</small></span>" +
          (Object.keys(rates(p)).length === criteria().length
            ? icon("CircleCheck", 17)
            : "") +
          icon("ChevronRight", 17) +
          "</button>"
        );
      })
      .join("") ||
    '<div class="empty">Nenhuma pessoa encontrada.' +
      btn("clear", "Limpar busca e filtros", "", "plain") +
      "</div>";
  list.scrollTop = scroll;
  detail();
  photos();
}
function spotlight(p, n) {
  const tags = [
    label(p),
    ...(p.leads?.length ? ["Líder"] : []),
    ...(p.discipler ? ["Discipulador"] : []),
  ];
  const field = (i, t, v, target) =>
    '<button class="summary" data-act="tab" data-value="' +
    target +
    '">' +
    icon(i, 18) +
    "<span><small>" +
    t +
    "</small><strong>" +
    e(v) +
    "</strong></span>" +
    icon("ChevronRight", 15) +
    "</button>";
  let t = teams(p),
    guide = person(mentor(p));
  return (
    '<div class="profile"><div class="step">' +
    only("prev", "ChevronLeft", "Pessoa anterior") +
    "<span>Ficha <b>" +
    digits(n + 1) +
    "</b> / " +
    digits(shown.length) +
    "</span>" +
    only("next", "ChevronRight", "Próxima pessoa") +
    "</div>" +
    '<div class="stage">' +
    traces +
    '<div class="core">' +
    dial +
    (p.photo
      ? '<button class="portrait" data-act="zoom" title="Ampliar foto" aria-label="Ampliar foto">' +
        avatar(p, true) +
        icon("Expand", 22) +
        "</button>"
      : avatar(p, true)) +
    "</div></div>" +
    '<div class="identity"><h2>' +
    e(p.name) +
    '</h2><div class="badges">' +
    tags
      .map(
        (t, i) =>
          "<span>" + (i ? "" : icon("BadgeCheck", 15)) + e(t) + "</span>",
      )
      .join("") +
    "</div></div>" +
    '<div class="summaryBox">' +
    (p.status === "visitante"
      ? field("MapPin", "Cidade", p.cidade || "Não informada", "Cadastro") +
        field(
          "CalendarDays",
          "Visita",
          date(p.data_visita) || "Sem data",
          "Cadastro",
        )
      : field(
          "CalendarDays",
          "Tempo de casa",
          tempoDeCasa(p.church_since_month),
          "Cadastro",
        ) +
        field(
          "Church",
          t.length > 1 ? "Ministérios" : "Ministério",
          t.length ? t.map(team).join(" · ") : "Sem vínculo",
          "Igreja",
        ) +
        field(
          "BookOpen",
          "Discipulador",
          guide?.name || "Sem vínculo",
          "Igreja",
        )) +
    "</div></div>"
  );
}
function detail() {
  const p = person(id),
    record = $("#record");
  if (!p) {
    record.innerHTML =
      '<div class="empty">' +
      icon("UserSearch", 34) +
      "Selecione uma pessoa na lista.</div>";
    delete record.dataset.id;
    return;
  }
  const n = shown.findIndex((a) => a.id === id),
    changed = record.dataset.id !== id,
    switched = record.dataset.tab !== tab;
  if (changed) {
    record.innerHTML = spotlight(p, n) + '<div class="panel dossier"></div>';
    record.dataset.id = id;
    animate(
      $(".core"),
      [
        { opacity: 0.25, transform: "scale(.8)" },
        { opacity: 1, transform: "scale(1)" },
      ],
      520,
    );
    animate(
      $(".dial"),
      [{ transform: "rotate(-68deg)" }, { transform: "rotate(0deg)" }],
      850,
    );
    animate(
      $(".identity"),
      [
        { opacity: 0, transform: "translateY(7px)" },
        { opacity: 1, transform: "none" },
      ],
      430,
    );
  } else {
    const temp = document.createElement("template");
    temp.innerHTML = spotlight(p, n);
    for (let s of [".step", ".summaryBox"])
      record.querySelector(s).replaceWith(temp.content.querySelector(s));
  }
  record.dataset.tab = tab;
  const before = $(".detail")?.scrollTop || 0;
  $(".dossier").innerHTML =
    '<div class="tabs">' +
    tabs.map((t) => btn("tab", t, "", t === tab ? "on" : "", t)).join("") +
    '</div><div class="detail">' +
    [ratings, family, church, registration][tabs.indexOf(tab)](p) +
    "</div>";
  if (changed || switched)
    animate(
      $(".detail"),
      [
        { opacity: 0.4, transform: "translateX(9px)" },
        { opacity: 1, transform: "none" },
      ],
      300,
    );
  else $(".detail").scrollTop = before;
  $("[data-act=prev]").disabled = n <= 0;
  $("[data-act=next]").disabled = n >= shown.length - 1;
  photos();
}
const unknownAnswer = "sem_informacao";
function allowsUnknown(key) {
  return key === "primiciante" || key === "fidelidade";
}
function answerOptions(key) {
  const options = [
    [true, "Sim"],
    [false, "Não"],
  ];
  if (allowsUnknown(key))
    options.push([unknownAnswer, "Não tenho essa informação"]);
  return options;
}
function ratings(p) {
  const r = rates(p);
  const filled = Object.keys(r).length,
    total = criteria().length;
  let header =
    '<div class="subhead"><h3>Avaliação individual</h3><span class="score">' +
    filled +
    " / " +
    total +
    '</span></div><div class="progress" aria-label="' +
    filled +
    " de " +
    total +
    ' critérios preenchidos">' +
    criteria()
      .map((_, i) => '<i class="' + (i < filled ? "done" : "") + '"></i>')
      .join("") +
    "</div>";
  if (page === "Classificação")
    header =
      '<div class="queue">' +
      btn("pending", "Próxima pendente", "ArrowRight", "outline") +
      "</div>" +
      header;
  return (
    header +
    ["stars", "yn"]
      .map(
        (type) =>
          '<div class="ratingBlock">' +
          criteria()
            .filter((c) => c.type === type)
            .map((c) => {
              let v = r[c.key],
                name = e(c.name);
              return (
                '<div class="rating"><span>' +
                name +
                '</span><div role="group" aria-label="' +
                name +
                '" class="' +
                type +
                (allowsUnknown(c.key) ? " withUnknown" : "") +
                '">' +
                (type === "stars"
                  ? [1, 2, 3, 4, 5]
                      .map(
                        (i) =>
                          '<button title="' +
                          i +
                          (i === 1 ? " estrela" : " estrelas") +
                          '" aria-label="' +
                          i +
                          ' de 5" aria-pressed="' +
                          (i === v) +
                          '" class="' +
                          (i <= v ? "lit" : "") +
                          '" data-act="rate" data-value="' +
                          c.key +
                          ":" +
                          i +
                          '">' +
                          icon("Star", 24) +
                          "</button>",
                      )
                      .join("")
                  : answerOptions(c.key)
                      .map(
                        ([x, label]) =>
                          '<button data-act="rate" data-value="' +
                          c.key +
                          ":" +
                          x +
                          '" aria-pressed="' +
                          (v === x) +
                          '" class="' +
                          (v === x ? "chosen" : "") +
                          '">' +
                          e(label) +
                          "</button>",
                      )
                      .join("")) +
                "</div>" +
                only(
                  "reset",
                  "RotateCcw",
                  "Limpar " + c.name,
                  c.key,
                  v === undefined ? "invisible" : "reset",
                ) +
                "</div>"
              );
            })
            .join("") +
          "</div>",
      )
      .join("") +
    '<div class="notes"><div class="subhead"><h3>Observações</h3>' +
    btn("note", local(p).notes ? "Editar" : "Adicionar", "Pencil", "plain") +
    "</div>" +
    (local(p).notes ? "<p>" + e(local(p).notes) + "</p>" : "") +
    '</div><small class="auto" role="status">' +
    icon("CheckCheck", 16) +
    " Salvamento automático</small>"
  );
}
const relations = (p) => S.links.filter((x) => [x.a, x.b].includes(p.id));
const reverse = {
  Pai: "Filho(a)",
  Mãe: "Filho(a)",
  "Filho(a)": "Pai ou mãe",
  "Avô(ó)": "Neto(a)",
  "Neto(a)": "Avô(ó)",
  "Tio(a)": "Sobrinho(a)",
  "Sobrinho(a)": "Tio(a)",
  "Sogro(a)": "Genro ou nora",
  "Genro ou nora": "Sogro(a)",
  Responsável: "Dependente",
  Dependente: "Responsável",
};
const sub = (t, b = "") =>
  '<div class="subhead"><h3>' + e(t) + "</h3>" + b + "</div>";
const row = (t, v) =>
  '<div class="field"><span>' +
  e(t) +
  "</span><strong>" +
  e(v === true ? "Sim" : v === false ? "Não" : v || "Não informado") +
  "</strong></div>";
const ref = (p, txt) =>
  '<button class="reference" data-act="ref" data-value="' +
  p.id +
  '">' +
  avatar(p) +
  '<span class="who"><strong>' +
  e(p.name) +
  "</strong><small>" +
  e(txt) +
  "</small></span>" +
  icon("ChevronRight", 16) +
  "</button>";
function family(p) {
  let links = relations(p);
  return (
    sub("Familiares", btn("relative", "Adicionar familiar", "Plus", "yellow")) +
    (p.spouse_name ? row("Cônjuge informado no site", p.spouse_name) : "") +
    (links.length
      ? links
          .map((l) => {
            let direct = l.a === id,
              other = person(direct ? l.b : l.a),
              r = direct ? l.role : reverse[l.role] || l.role;
            return (
              '<div class="relative">' +
              (other ? ref(other, r) : row(r, l.name)) +
              only("unlink", "Trash2", "Remover vínculo", l.id) +
              "</div>"
            );
          })
          .join("")
      : '<p class="hint">Adicione uma pessoa da lista para ligar as duas fichas ou informe o nome de um familiar sem cadastro.</p>')
  );
}
function church(p) {
  let mentees = base.people.filter((d) => mentor(d) === id);
  return (
    (p.status !== "visitante"
      ? row("Tempo de casa", tempoDeCasa(p.church_since_month))
      : "") +
    sub("Ministérios", btn("editTeams", "Editar", "Pencil", "plain")) +
    '<div class="badges">' +
    (teams(p)
      .map(
        (k) =>
          "<span>" +
          e(team(k)) +
          (p.leads?.includes(k) ? " · Líder" : "") +
          "</span>",
      )
      .join("") || "Sem ministério vinculado") +
    "</div>" +
    (p.groups?.length
      ? row(
          "Grupos no site",
          p.groups
            .map((k) => base.groups.find((g) => g.key === k)?.name || k)
            .join(", "),
        )
      : "") +
    sub("Discipulado", btn("editGuide", "Editar vínculo", "Pencil", "plain")) +
    (person(mentor(p))
      ? ref(person(mentor(p)), "Discipulador")
      : '<p class="hint">Sem discipulador vinculado.</p>') +
    row("Tem feito discipulado?", rates(p).discipulado ?? "Sem avaliação") +
    row(
      "Encontros no site",
      p.meetings?.length ? String(p.meetings.length) : "Sem registro",
    ) +
    (p.meetings?.length ? row("Último encontro", date(p.meetings[0])) : "") +
    (mentees.length
      ? sub("Discípulos (" + mentees.length + ")") +
        mentees
          .sort(byName)
          .map((v) =>
            ref(
              v,
              v.meetings?.length
                ? "Último encontro em " + date(v.meetings[0])
                : "Sem encontros registrados",
            ),
          )
          .join("")
      : "")
  );
}
function registration(p) {
  return (
    sub("Dados do site") +
    row("Telefone", p.phone) +
    (p.status === "visitante"
      ? row("Cidade", p.cidade) +
        row("Bairro", p.bairro) +
        row("Visita", date(p.data_visita)) +
        row("Convidado por", p.convidado_por) +
        row("Acompanhamento", p.status_acompanhamento) +
        row("Igreja anterior", p.igreja_anterior) +
        row("Passo de fé", p.passo_fe)
      : row("E-mail", p.email) +
        row("Instagram", p.instagram) +
        row("Nascimento", date(p.birth_date)) +
        row("Gênero", p.gender) +
        row("Endereço", p.address) +
        row("Casado(a)", p.married) +
        row("Cônjuge", p.spouse_name) +
        row("Tempo de casa", tempoDeCasa(p.church_since_month)) +
        row(
          "Na Casa desde",
          p.church_since_month?.slice(0, 7).split("-").reverse().join("/"),
        ) +
        row("Ano de conversão", p.jesus_year) +
        row("Batizado(a)", p.baptized) +
        row("Já frequentou outra igreja?", p.attended_other_church) +
        row("Igreja anterior", p.previous_church_name) +
        row("Ministério anterior", p.previous_ministry) +
        row("Declarou ter discipulador", p.has_discipler) +
        row("Declarou servir", p.serves_ministry) +
        row("Perfil completo", p.profile_completed) +
        row("Aprovação", date(p.approved_at))) +
    row("Cadastro", date(p.created_at))
  );
}
function select(name, title, values, current = "", placeholder = "Todos") {
  return (
    "<label>" +
    e(title) +
    '<select name="' +
    name +
    '">' +
    (placeholder !== null
      ? '<option value="">' + e(placeholder) + "</option>"
      : "") +
    values
      .map((v) => {
        let [k, t] = Array.isArray(v) ? v : [v, v];
        return (
          '<option value="' +
          e(k) +
          '" ' +
          (k === current ? "selected" : "") +
          ">" +
          e(t) +
          "</option>"
        );
      })
      .join("") +
    "</select></label>"
  );
}
const textField = (title, name = "name") =>
  "<label>" +
  e(title) +
  '<input autocomplete="off" name="' +
  name +
  '" maxlength="100"></label>';
function modal(title, content, action, submit, extra = "") {
  dialog.innerHTML =
    '<form><div class="subhead"><h2>' +
    e(title) +
    "</h2>" +
    only("close", "X", "Fechar") +
    '</div><div class="formbody">' +
    content +
    '</div><p role="alert" class="error"></p><div class="actions">' +
    extra +
    btn("close", "Cancelar", "", "plain") +
    '<button class="yellow" type="submit">' +
    e(action) +
    "</button></div></form>";
  const form = dialog.querySelector("form");
  form.onsubmit = async (ev) => {
    ev.preventDefault();
    if (busy) return;
    try {
      if (await submit(Object.fromEntries(new FormData(form)), form)) {
        dialog.close();
        refresh();
      }
    } catch (err) {
      dialog.querySelector(".error").textContent = err.message;
    }
  };
  if (!dialog.open) dialog.showModal();
  return form;
}
function filterDialog() {
  let regular = page !== "Visitantes",
    f = filters;
  let met = [
    ["rated", "Classificados"],
    ["pending", "Pendentes"],
    ["potential", "Potenciais líderes"],
    ["family", "Com familiar vinculado"],
    ["phone", "Com telefone"],
    ...(regular
      ? [
          ["mentor", "Com discipulador"],
          ["alone", "Sem discipulador"],
          ["leader", "Discipuladores"],
          ["met", "Com encontro registrado"],
          ["members", "Membros"],
        ]
      : []),
  ];
  let form = modal(
    "Filtrar pessoas",
    select("metric", "Mostrar", met, f.metric) +
      (regular
        ? select(
            "status",
            "Situação",
            Object.entries(statuses).slice(0, 3),
            f.status,
          ) +
          select(
            "group",
            "Grupo",
            base.groups.map((g) => [g.key, g.name]),
            f.group,
          ) +
          select(
            "guide",
            "Discipulador",
            base.people
              .filter((p) => base.people.some((d) => mentor(d) === p.id))
              .sort(byName)
              .map((p) => [p.id, p.name]),
            f.guide,
          )
        : "") +
      select(
        "team",
        "Ministério",
        [
          ["none", "Sem ministério"],
          ...ministries().map((m) => [m.key, m.name]),
        ],
        f.team,
      ) +
      select(
        "progress",
        "Classificação",
        [
          ["none", "Não iniciada"],
          ["partial", "Parcial"],
          ["full", "Completa"],
        ],
        f.progress,
      ) +
      select(
        "criterion",
        "Critério",
        criteria().map((c) => [c.key, c.name]),
        f.criterion,
      ) +
      '<div id="score"></div>',
    "Aplicar filtros",
    (data) => {
      filters = data;
      id = null;
      return true;
    },
    btn("clear", "Limpar", "", "plain"),
  );
  const update = () => {
    let c = criteria().find((c) => c.key === form.elements.criterion.value);
    $("#score").innerHTML = c
      ? select(
          "score",
          "Resposta",
          c.type === "yn"
            ? answerOptions(c.key).map(([x, label]) => [String(x), label])
            : [1, 2, 3, 4, 5].map((i) => [
                String(i),
                i + (i === 1 ? " estrela" : " estrelas"),
              ]),
          f.score,
          "Qualquer resposta",
        )
      : "";
  };
  form.elements.criterion.onchange = update;
  update();
}
function newItem(isTeam) {
  const list = isTeam ? ministries() : criteria();
  modal(
    isTeam ? "Novo ministério" : "Critérios de classificação",
    (isTeam
      ? ""
      : '<div class="badges">' +
        list
          .map(
            (c) =>
              "<span>" +
              icon(c.type === "yn" ? "Check" : "Star", 14) +
              e(c.name) +
              "</span>",
          )
          .join("") +
        "</div>") +
      textField(isTeam ? "Nome do ministério" : "Novo critério") +
      (isTeam
        ? ""
        : select(
            "type",
            "Formato",
            [
              ["stars", "1 a 5 estrelas"],
              ["yn", "Sim ou não"],
            ],
            "stars",
            null,
          )),
    "Adicionar",
    (data) => {
      const name = data.name.trim();
      if (!name || list.some((v) => norm(v.name) === norm(name)))
        throw Error("Informe um nome novo.");
      return save(
        (d) =>
          d[isTeam ? "ministries" : "extra"].push({
            key: crypto.randomUUID(),
            name,
            ...(isTeam ? {} : { type: data.type }),
          }),
        "Adicionado ao painel",
      );
    },
  );
}
function choose(p, isFamily) {
  let options = all()
    .filter((q) => q.id !== id && (isFamily || q.status !== "visitante"))
    .sort(byName)
    .map((q) => [
      q.id,
      q.name + " · " + label(q) + (q.phone ? " · " + q.phone.slice(-4) : ""),
    ]);
  let form = modal(
    isFamily ? "Adicionar familiar" : "Escolher discipulador",
    '<p class="hint">' +
      e(p.name) +
      "</p>" +
      textField("Buscar na lista", "find") +
      select(
        "other",
        "Pessoa",
        options,
        isFamily ? "" : mentor(p),
        isFamily ? "Familiar sem cadastro" : "Sem vínculo",
      ) +
      (isFamily
        ? '<div id="external">' +
          textField("Nome do familiar sem cadastro") +
          "</div>" +
          select(
            "role",
            "Parentesco dessa pessoa com " + p.name,
            base.relations,
            "Cônjuge",
            null,
          )
        : ""),
    "Salvar vínculo",
    (data) => {
      if (!isFamily)
        return patch(
          id,
          { mentor: data.other || null },
          "Discipulado atualizado",
        );
      let name = data.name.trim();
      if (!data.other && !name)
        throw Error("Escolha uma ficha ou digite o nome do familiar.");
      if (
        data.other &&
        relations(p).some((l) => [l.a, l.b].includes(data.other))
      )
        throw Error("Estas fichas já estão vinculadas.");
      return save(
        (d) =>
          d.links.push({
            id: crypto.randomUUID(),
            a: id,
            b: data.other || null,
            name: data.other ? "" : name,
            role: data.role,
          }),
        "Vínculo salvo",
      );
    },
  );
  const input = form.elements.find,
    dropdown = form.elements.other;
  dropdown.onchange = () => {
    if (isFamily) $("#external").hidden = !!dropdown.value;
  };
  input.oninput = () => {
    let first = "";
    for (let o of dropdown.options) {
      o.hidden = !!o.value && !norm(o.text).includes(norm(input.value));
      if (!first && o.value && !o.hidden) first = o.value;
    }
    dropdown.value = input.value ? first : "";
    dropdown.onchange();
    if (!isFamily)
      form.querySelector("[type=submit]").disabled = !!input.value && !first;
  };
}
window.addEventListener("pagehide", lock);
document.addEventListener("keydown", (ev) => {
  if (
    locked ||
    busy ||
    dialog.open ||
    !id ||
    ev.metaKey ||
    ev.altKey ||
    ev.ctrlKey ||
    ev.shiftKey ||
    ev.target.matches("input,select,textarea")
  )
    return;
  if (ev.key === "ArrowRight" || ev.key === "ArrowLeft") {
    let next =
      shown[
        shown.findIndex((p) => p.id === id) + (ev.key === "ArrowRight" ? 1 : -1)
      ];
    if (next) {
      ev.preventDefault();
      pick(next.id, false);
    }
  }
});
function refresh(keep = false) {
  metrics();
  directory(false, keep);
}
function pick(k, scroll = true) {
  id = k;
  document
    .querySelectorAll(".person")
    .forEach((b) => b.classList.toggle("selected", b.dataset.value === id));
  detail();
  const chosen = $(".person.selected"),
    list = $("#list");
  if (chosen) {
    const y =
      chosen.getBoundingClientRect().top - list.getBoundingClientRect().top;
    if (y < 0 || y + chosen.offsetHeight > list.clientHeight)
      list.scrollTop += y - list.clientHeight / 2 + chosen.offsetHeight / 2;
  }
  if (scroll && matchMedia("(max-width:800px)").matches)
    $("#record").scrollIntoView({ block: "start" });
}
document.addEventListener("click", async (ev) => {
  let b = ev.target.closest("[data-act]");
  if (!b || locked || busy) return;
  let { act: a, value: v } = b.dataset,
    p = person(id);
  if (a === "motion") {
    if (prefers.matches) {
      notify("Movimento reduzido nas preferências do Mac");
      return;
    }
    animationsOff = !animationsOff;
    updateMotion();
    return;
  }
  if (a === "zoom" && p.photo) {
    dialog.innerHTML =
      '<div class="zoom">' +
      only("close", "X", "Fechar") +
      '<img alt="Foto ampliada" data-picture="' +
      p.id +
      '"><h2>' +
      e(p.name) +
      "</h2></div>";
    dialog.showModal();
    photos();
    return;
  }
  if (a === "lock") {
    lock();
    location.replace("/admin");
    return;
  }
  if (a === "page") {
    page = v;
    filters = {};
    query = "";
    id = null;
    tab = ["Pessoas", "Classificação", "Visitantes"].includes(page)
      ? tabs[0]
      : tabs[2];
    shell();
  }
  if (a === "clear") {
    dialog.close();
    query = "";
    filters = {};
    id = null;
    shell();
  }
  if (a === "metric" || a === "team") {
    query = "";
    $("#q").value = "";
    filters =
      a === "metric" ? { metric: v } : { team: filters.team === v ? "" : v };
    id = null;
    metrics();
    directory(true);
  }
  if (a === "pending") {
    const index = shown.findIndex((p) => p.id === id);
    const next = shown
      .slice(index + 1)
      .concat(shown.slice(0, index))
      .find((p) => !complete(p));
    if (next) pick(next.id);
    else notify("Não há outras fichas pendentes nesta lista.");
  }
  if (a === "pick") pick(v);
  if (a === "ref") {
    page = person(v).status === "visitante" ? "Visitantes" : "Pessoas";
    filters = {};
    query = "";
    id = v;
    shell();
    pick(v);
  }
  if (a === "prev" || a === "next")
    pick(shown[shown.indexOf(p) + (a === "next" ? 1 : -1)].id);
  if (a === "tab") {
    tab = v;
    detail();
    if (
      b.classList.contains("summary") &&
      matchMedia("(max-width:1050px)").matches
    )
      $(".dossier").scrollIntoView({ block: "start" });
  }
  if (a === "rate" || a === "reset") {
    let [k, val] = v.split(":"),
      r = { ...rates(p) };
    if (a === "reset") delete r[k];
    else r[k] = val === unknownAnswer ? val : JSON.parse(val);
    if (await patch(id, { ratings: r })) {
      refresh(true);
      confirmChoice(
        $('[data-value="' + k + ":" + val + '"]')?.closest(".rating"),
        Object.keys(r).length === criteria().length,
      );
      let s = $(".auto");
      if (s) {
        s.classList.add("saved");
        s.innerHTML = icon("CheckCheck", 15) + " Salvo no painel privado";
      }
    }
  }
  if (a === "note")
    modal(
      "Observações",
      "<label>" +
        e(p.name) +
        '<textarea maxlength="6000" rows="7" name="notes">' +
        e(local(p).notes) +
        "</textarea></label>",
      "Salvar",
      (d) => patch(id, { notes: d.notes.trim() }, "Observações salvas"),
    );
  if (a === "relative" || a === "editGuide") choose(p, a === "relative");
  if (a === "unlink")
    modal(
      "Remover vínculo?",
      "<p>O vínculo será removido das fichas privadas. Os cadastros serão preservados.</p>",
      "Remover",
      () =>
        save((d) => {
          d.links = d.links.filter((l) => l.id !== v);
        }, "Vínculo removido"),
    );
  if (a === "editTeams")
    modal(
      "Ministérios",
      '<p class="hint">' +
        e(p.name) +
        "</p>" +
        ministries()
          .map(
            (m) =>
              '<label class="check"><input type="checkbox" name="teams" value="' +
              e(m.key) +
              '" ' +
              (teams(p).includes(m.key) ? "checked" : "") +
              ">" +
              e(m.name) +
              "</label>",
          )
          .join(""),
      "Salvar",
      (_, f) =>
        patch(
          id,
          { ministries: new FormData(f).getAll("teams") },
          "Ministérios salvos",
        ),
    );
  if (a === "filters") filterDialog();
  if (a === "criteria" || a === "newTeam") newItem(a === "newTeam");
  if (a === "close") dialog.close();
});
async function init() {
  const data = await api("/data");
  ({ base, svg, state: S, version } = data);
  shell();
}
init().catch(() => {
  if (!locked)
    root.innerHTML =
      '<div class="locked">Não foi possível abrir o painel privado. <a href="/admin">Voltar ao administrativo</a></div>';
});
