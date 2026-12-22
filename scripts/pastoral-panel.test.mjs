import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import ts from "typescript";
import * as policy from "../src/lib/pastoral-policy.ts";
import { tempoDeCasa } from "../src/pastoral/tempo.js";

const approved = { is_admin: true, approval_status: "approved" };
const other = "11111111-1111-4111-8111-111111111111";
const blank = { profiles: {}, links: [], ministries: [], extra: [] };
const context = (...item) => ({ params: Promise.resolve({ item }) });
const post = (origin = "https://example.test") =>
  new Request("https://example.test/admin/painel-pastoral/save", {
    method: "POST",
    headers: { origin, "content-type": "application/json", "x-pastoral": "1" },
    body: JSON.stringify({ state: blank, version: 3 }),
  });
function routes(id, profile, version = 3) {
  const code = ts.transpileModule(
    readFileSync(
      new URL(
        "../src/app/admin/painel-pastoral/[[...item]]/route.ts",
        import.meta.url,
      ),
      "utf8",
    ),
    {
      compilerOptions: {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.CommonJS,
        esModuleInterop: true,
      },
    },
  ).outputText;
  let writes = 0;
  const client = {
    auth: { getUser: async () => ({ data: { user: id ? { id } : null } }) },
    from(table) {
      if (table === "member_profiles")
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          maybeSingle: async () => ({ data: profile }),
        };
      assert.equal(id, policy.PASTORAL_OWNER);
      assert.equal(table, "pastoral_panel");
      const filters = {};
      return {
        select() {
          return this;
        },
        eq(k, v) {
          filters[k] = v;
          return this;
        },
        update(value) {
          assert.equal(value.version, 4);
          return this;
        },
        single: async () => ({ data: { version, state: blank } }),
        maybeSingle: async () => {
          assert.equal(filters.owner_id, id);
          if (filters.version !== version) return { data: null };
          writes++;
          return { data: { version: version + 1 } };
        },
      };
    },
  };
  const deps = {
    "@/lib/pastoral-policy": policy,
    "@/lib/supabase/server": { getSupabaseServerClient: async () => client },
    "@/lib/supabase/service": {
      getSupabaseServiceClient() {
        assert.equal(id, policy.PASTORAL_OWNER);
        return { rpc: async () => ({ data: { people: [] } }) };
      },
    },
    "@/pastoral/icons.json": {},
    "node:path": {},
    "node:fs/promises": {},
  };
  const api = {};
  new Function("exports", "require", code)(api, (k) => deps[k]);
  return { ...api, writes: () => writes };
}
test("somente o titular aprovado e administrador vê o módulo, as fichas e as fotos", async () => {
  for (const [id, profile] of [
    [undefined, null],
    [other, approved],
    [policy.PASTORAL_OWNER, { ...approved, is_admin: false }],
    [policy.PASTORAL_OWNER, { ...approved, approval_status: "pending" }],
  ]) {
    assert.equal(policy.canOpenPastoral(id, profile), false);
    const api = routes(id, profile);
    for (const parts of [[], ["data"], ["app.js"], ["photo", other]]) {
      const res = await api.GET(null, context(...parts));
      assert.equal(res.status, parts.length ? 403 : 303);
      assert.equal(await res.text(), "");
    }
    assert.equal((await api.POST(post(), context("save"))).status, 403);
    assert.equal(api.writes(), 0);
  }
});
test("leitura sem cache, gravação da mesma origem e conflito entre versões", async () => {
  const api = routes(policy.PASTORAL_OWNER, approved);
  const res = await api.GET(null, context("data"));
  assert.equal(res.status, 200);
  assert.match(res.headers.get("cache-control"), /no-store/);
  assert.equal(
    (await api.POST(post("https://outro.example"), context("save"))).status,
    403,
  );
  assert.equal((await api.POST(post(), context("save"))).status, 200);
  assert.equal(api.writes(), 1);
  assert.equal(
    (
      await routes(policy.PASTORAL_OWNER, approved, 5).POST(
        post(),
        context("save"),
      )
    ).status,
    409,
  );
});
test("sem resposta, sim e não são valores distintos e as estrelas vão de um a cinco", () => {
  const valid = (ratings) =>
    policy.validState({ ...blank, profiles: { [other]: { ratings } } });
  assert(valid({}));
  assert(valid({ potencial_lider: true }));
  assert(valid({ potencial_lider: false, pontualidade: 1, frequencia: 5 }));
  assert(!valid({ potencial_lider: 1 }));
  assert(!valid({ pontualidade: 0 }));
  assert(!valid({ frequencia: 6 }));
});
test("tempo de casa no fuso de Erechim com virada de ano e sem data presumida", () => {
  const now = new Date("2027-01-01T00:00:00Z");
  for (const [value, result] of [
    [null, "Não informado"],
    ["2026-12-01", "Desde este mês"],
    ["2026-11-01", "1 mês"],
    ["2025-12-01", "1 ano"],
    ["2024-10-01", "2 anos e 2 meses"],
    ["2027-01-01", "Conferir data de entrada"],
  ])
    assert.equal(tempoDeCasa(value, now), result);
});

test("a resposta sem informação é explícita e limitada ao dízimo e às primícias", () => {
  const valid = (ratings) =>
    policy.validState({ ...blank, profiles: { [other]: { ratings } } });
  for (const key of ["fidelidade", "primiciante"]) {
    for (const answer of [true, false, "sem_informacao"])
      assert(valid({ [key]: answer }));
    for (const answer of [null, 0, "false", ""])
      assert(!valid({ [key]: answer }));
  }
  for (const key of [
    "discipulado",
    "potencial_lider",
    "comprometimento",
    "outro",
  ])
    assert(!valid({ [key]: "sem_informacao" }));
});
