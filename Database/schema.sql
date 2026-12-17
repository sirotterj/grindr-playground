PRAGMA foreign_keys = ON;
PRAGMA user_version = 2;
-- One atomic document per demo. The views always reflect the current session.
CREATE TABLE sessions (
  id INTEGER PRIMARY KEY CHECK (id=1),
  revision INTEGER NOT NULL DEFAULT 0,
  body TEXT NOT NULL CHECK (json_valid(body) AND json_extract(body,'$.version')=1
    AND json_extract(body,'$.me.age') >= 18),
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);
-- The first launch has a complete snapshot. Later writes store only the
-- owner's edits. A stable cast keeps the same views useful in either state.
CREATE TABLE cast_defaults (
  id TEXT PRIMARY KEY,
  data TEXT NOT NULL CHECK (json_valid(data))
);
CREATE VIEW profiles AS
 WITH cast_rows(data) AS (
   SELECT json_extract(body,'$.me') FROM sessions
   UNION ALL
   SELECT p.value FROM sessions, json_each(body,'$.people') p
   UNION ALL
   SELECT json_patch(c.data, coalesce(json_extract(s.body,'$.castChanges.' || c.id),'{}'))
   FROM cast_defaults c CROSS JOIN sessions s
   WHERE json_type(s.body,'$.people') IS NULL
 )
 SELECT json_extract(data,'$.id') id, json_extract(data,'$.name') name,
        json_extract(data,'$.age') age, data FROM cast_rows;
CREATE VIEW photos AS SELECT profiles.id profile_id, item.key ordinal, item.value asset
 FROM profiles,json_each(data,'$.photos') item;
CREATE VIEW conversations AS SELECT t.key thread_id,json_extract(t.value,'$.unread') unread,
 t.value data FROM sessions,json_each(body,'$.threads') t;
CREATE VIEW messages AS SELECT thread_id,m.key ordinal, json_extract(m.value,'$.from') sender,
 json_extract(m.value,'$.text') message, json_extract(m.value,'$.time') sent_at,m.value data
 FROM conversations,json_each(data,'$.items') m;
CREATE VIEW settings AS SELECT s.key name,s.value value FROM sessions,json_each(body,'$.settings') s;
CREATE VIEW feature_flags AS SELECT f.key name,f.value enabled FROM sessions,json_each(body,'$.flags') f;
CREATE VIEW events AS SELECT e.key seq,json_extract(e.value,'$.kind') kind,
 json_extract(e.value,'$.id') profile_id,e.value data FROM sessions,json_each(body,'$.events') e;
CREATE VIEW favorites AS SELECT id FROM profiles WHERE json_extract(data,'$.star')=1;
CREATE VIEW restrictions AS SELECT id,json_extract(data,'$.restriction') kind FROM profiles
 WHERE json_extract(data,'$.restriction') IS NOT NULL;
CREATE VIEW albums AS SELECT a.key owner,a.value assets FROM sessions,json_each(body,'$.albums') a;
CREATE VIEW recaps AS SELECT thread_id,json_extract(data,'$.summary') summary
 FROM conversations WHERE json_extract(data,'$.summary') IS NOT NULL;
CREATE VIEW right_now AS SELECT r.key profile_id,r.value data FROM sessions,json_each(body,'$.now') r;
CREATE VIEW heat AS SELECT h.key profile_id,h.value data FROM sessions,json_each(body,'$.reels') h;
CREATE VIEW groups AS SELECT g.key id,g.value data FROM sessions,json_each(body,'$.groups') g;
CREATE VIEW pair_invites AS SELECT i.key id,i.value data FROM sessions,json_each(body,'$.pair') i;
CREATE VIEW taps AS SELECT * FROM events WHERE kind IN ('tap','received','joint');
CREATE VIEW profile_views AS SELECT * FROM events WHERE kind='view';
CREATE VIEW tags AS SELECT profiles.id profile_id, t.value tag FROM profiles,json_each(data,'$.tags') t;
CREATE VIEW insights AS SELECT i.key name,i.value data FROM sessions,json_each(body,'$.insights') i;
