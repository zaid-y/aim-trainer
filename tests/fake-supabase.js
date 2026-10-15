'use strict';
// In-memory stand-in for supabase-js, shaped like supabase/schema.sql (tables, the leaderboard
// view, submit_score / my_rank). Used by the self-test and supabase-preview.html so neither ever
// touches a real project. The game picks it up when opened as index.html?debug&sbfake in a frame.
window.makeFakeSupabase = function makeFakeSupabase({ uid = 'u-me', email = 'player@example.com', signedIn = true, scores = [], providers = {}, meta = {} } = {}) {
  const T = { profiles: [], run_history: [], scores: scores.map((x) => ({ created_at: new Date().toISOString(), accuracy: null, ...x })), otp: [], oauth: [], community_scenarios: [] };
  let session = signedIn ? { user: { id: uid, email, user_metadata: meta } } : null;
  const listeners = [];
  const rankOf = (board) => {
    const me = T.scores.find((x) => x.user_id === uid && x.board === board);
    if (!me) return [];
    const on = T.scores.filter((x) => x.board === board);
    return [{ best: me.score, rank: on.filter((x) => x.score > me.score).length + 1, total: on.length }];
  };
  const q = (table) => {
    const st = { filters: [], op: 'select', order: null, lim: 0, single: false, payload: null };
    const exec = () => {
      const nameOf = (id) => (T.profiles.find((pr) => pr.id === id) || {}).display_name || 'Anonymous';
      const rows = table === 'leaderboard'
        ? T.scores.map((x) => ({ board: x.board, score: x.score, accuracy: x.accuracy, created_at: x.created_at, name: nameOf(x.user_id), is_me: !!session && x.user_id === uid }))
        : table === 'community'
          ? T.community_scenarios.map((c) => ({ id: c.id, name: c.name, params: c.params, plays: c.plays, created_at: c.created_at, author_name: nameOf(c.author), is_mine: !!session && c.author === uid }))
          : T[table];
      const match = (r) => st.filters.every(([k, v]) => r[k] === v);
      if (st.op === 'upsert') {
        if (!session) return { data: null, error: { message: 'not signed in' } };
        const pk = table === 'profiles' ? ['id'] : ['user_id', 'key'];
        const ex = rows.find((r) => pk.every((k) => r[k] === st.payload[k]));
        if (ex) Object.assign(ex, st.payload); else rows.push({ ...st.payload });
        return { data: null, error: null };
      }
      if (st.op === 'insert') {
        if (!session) return { data: null, error: { message: 'new row violates row-level security policy' } };
        const row = { id: 'id-' + Math.random().toString(16).slice(2) + Date.now().toString(16), author: uid, plays: 0, created_at: new Date().toISOString(), ...st.payload };
        rows.push(row);
        return { data: st.single ? { id: row.id } : null, error: null };
      }
      if (st.op === 'delete') { T[table] = rows.filter((r) => !match(r)); return { data: null, error: null }; }
      let out = rows.filter(match).map((r) => JSON.parse(JSON.stringify(r)));
      const cmp = (x, y) => (x < y ? -1 : x > y ? 1 : 0);
      if (st.order) out.sort((a, b) => (st.order.asc ? cmp(a[st.order.k], b[st.order.k]) : cmp(b[st.order.k], a[st.order.k])));
      if (st.lim) out = out.slice(0, st.lim);
      return { data: st.single ? out[0] || null : out, error: null };
    };
    const b = {
      select: () => b, eq: (k, v) => (st.filters.push([k, v]), b), order: (k, o) => ((st.order = { k, asc: !!(o && o.ascending) }), b),
      limit: (n) => ((st.lim = n), b), maybeSingle: () => ((st.single = true), b), single: () => ((st.single = true), b),
      insert: (pl) => ((st.op = 'insert'), (st.payload = JSON.parse(JSON.stringify(pl))), b),
      upsert: (pl) => ((st.op = 'upsert'), (st.payload = JSON.parse(JSON.stringify(pl))), b), delete: () => ((st.op = 'delete'), b),
      then: (res, rej) => Promise.resolve().then(exec).then(res, rej),
    };
    return b;
  };
  const client = {
    __providers: providers,   // which one-click sign-ins are "switched on"
    from: q,
    rpc: async (fn, a) => {
      if (fn === 'count_play') { const c = T.community_scenarios.find((x) => x.id === a.p_id); if (c) c.plays++; return { data: null, error: null }; }   // allowed signed out
      if (!session) return { data: null, error: { message: 'not signed in' } };
      if (fn === 'my_rank') return { data: rankOf(a.p_board), error: null };
      if (fn !== 'submit_score') return { data: null, error: { message: 'unknown function' } };
      const ex = T.scores.find((x) => x.user_id === uid && x.board === a.p_board);
      if (!ex) T.scores.push({ user_id: uid, board: a.p_board, score: a.p_score, accuracy: a.p_accuracy, created_at: new Date().toISOString() });
      else if (a.p_score > ex.score) Object.assign(ex, { score: a.p_score, accuracy: a.p_accuracy });
      return { data: rankOf(a.p_board), error: null };
    },
    auth: {
      onAuthStateChange: (cb) => { listeners.push(cb); return { data: { subscription: { unsubscribe() {} } } }; },
      getSession: async () => ({ data: { session } }),
      signInWithOtp: async ({ email: e }) => { T.otp.push(e); return { error: null }; },
      signInWithOAuth: async ({ provider }) => { T.oauth.push(provider); return { error: null }; },
      signOut: async () => { session = null; listeners.forEach((cb) => cb('SIGNED_OUT', null)); return { error: null }; },
      // test helper: pretend the player clicked the emailed link
      _signIn: () => { session = { user: { id: uid, email: T.otp[T.otp.length - 1] || email, user_metadata: meta } }; listeners.forEach((cb) => cb('SIGNED_IN', session)); },
    },
  };
  return { client, T };
};
