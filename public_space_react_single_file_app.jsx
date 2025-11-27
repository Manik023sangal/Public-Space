import React, { useEffect, useState, useRef } from "react";

export default function PublicSpaceApp() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("ps_user");
    return (
      (saved && JSON.parse(saved)) || {
        id: "me",
        name: "You",
        friends: 0,
      }
    );
  });

  const [posts, setPosts] = useState(() => {
    const saved = localStorage.getItem("ps_posts");
    return saved ? JSON.parse(saved) : [];
  });

  const [todayCounts, setTodayCounts] = useState(() => {
    const saved = localStorage.getItem("ps_today_counts");
    return saved ? JSON.parse(saved) : {};
  });

  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [media, setMedia] = useState([]);
  const fileRef = useRef(null);

  const todayKey = () => {
    const d = new Date();
    return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;
  };

  useEffect(() => {
    localStorage.setItem("ps_posts", JSON.stringify(posts));
  }, [posts]);
  useEffect(() => {
    localStorage.setItem("ps_user", JSON.stringify(user));
  }, [user]);
  useEffect(() => {
    localStorage.setItem("ps_today_counts", JSON.stringify(todayCounts));
  }, [todayCounts]);

  function allowedPostsPerDay(friendCount) {
    if (friendCount <= 0) return 0;
    if (friendCount > 10) return Infinity;
    if (friendCount === 2) return 2;
    return 1;
  }

  function userPostsToday() {
    const key = todayKey();
    const map = todayCounts || {};
    return map[user.id] ? map[user.id][key] || 0 : 0;
  }

  function increaseUserCount() {
    const key = todayKey();
    setTodayCounts((prev) => {
      const next = { ...prev };
      if (!next[user.id]) next[user.id] = {};
      next[user.id][key] = (next[user.id][key] || 0) + 1;
      return next;
    });
  }

  // Media input handler
  function handleFiles(e) {
    const files = Array.from(e.target.files || []);
    const readers = files.map((f) =>
      new Promise((res) => {
        const reader = new FileReader();
        reader.onload = (ev) => {
          const type = f.type.startsWith("video") ? "video" : "image";
          res({ type, src: ev.target.result, name: f.name });
        };
        reader.readAsDataURL(f);
      })
    );
    Promise.all(readers).then((arr) => setMedia((m) => [...m, ...arr]));
    if (fileRef.current) fileRef.current.value = null;
  }

  // Compose and submit a post
  function canPostNow() {
    const allowed = allowedPostsPerDay(user.friends);
    if (allowed === 0) return { ok: false, reason: "You have 0 friends — posting is disabled on the public page." };
    if (allowed === Infinity) return { ok: true };
    const used = userPostsToday();
    if (used >= allowed) return { ok: false, reason: `Post limit reached for today (${used}/${allowed}).` };
    return { ok: true };
  }

  function submitPost(e) {
    e.preventDefault();
    const check = canPostNow();
    if (!check.ok) return alert(check.reason);
    if (!title && !text && media.length === 0) return alert("Cannot submit empty post.");

    const newPost = {
      id: Date.now().toString(),
      author: { id: user.id, name: user.name },
      title: title.trim(),
      text: text.trim(),
      media,
      createdAt: new Date().toISOString(),
      likes: 0,
      shares: 0,
      comments: [],
    };
    setPosts((p) => [newPost, ...p]);
    increaseUserCount();
    setTitle("");
    setText("");
    setMedia([]);
  }
  //interactions
  function toggleLike(postId) {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, likes: p.likes + 1 } : p)));
  }
  function addComment(postId, commentText) {
    if (!commentText.trim()) return;
    setPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? { ...p, comments: [...p.comments, { id: Date.now().toString(), text: commentText, author: user.name, createdAt: new Date().toISOString() }] }
          : p
      )
    );
  }
  function sharePost(postId) {
    setPosts((prev) => prev.map((p) => (p.id === postId ? { ...p, shares: p.shares + 1 } : p)));
    alert("Post shared (simulated). You can copy the post link if this were a real app.");
  }

//friend management
  function addFriend() {
    setUser((u) => ({ ...u, friends: u.friends + 1 }));
  }
  function removeFriend() {
    setUser((u) => ({ ...u, friends: Math.max(0, u.friends - 1) }));
  }
  function setFriendsCount(n) {
    setUser((u) => ({ ...u, friends: Math.max(0, Math.floor(n)) }));
  }

  function timeAgo(iso) {
    const diff = Date.now() - new Date(iso).getTime();
    const s = Math.floor(diff / 1000);
    if (s < 60) return `${s}s`;
    const m = Math.floor(s / 60);
    if (m < 60) return `${m}m`;
    const h = Math.floor(m / 60);
    if (h < 24) return `${h}h`;
    const d = Math.floor(h / 24);
    return `${d}d`;
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4 md:p-10">
      <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6">
        <aside className="md:col-span-1 bg-white rounded-2xl shadow p-4">
          <h2 className="text-xl font-semibold mb-2">Profile</h2>
          <div className="text-sm text-gray-600 mb-4">Name: <strong>{user.name}</strong></div>
          <div className="flex items-center justify-between mb-2">
            <div>
              <div className="text-xs text-gray-500">Friends</div>
              <div className="text-lg font-medium">{user.friends}</div>
            </div>
            <div className="space-x-2">
              <button onClick={addFriend} className="px-3 py-1 bg-blue-600 text-white rounded">+ Friend</button>
              <button onClick={removeFriend} className="px-3 py-1 bg-gray-200 rounded">-</button>
            </div>
          </div>
          <div className="text-sm text-gray-700 mt-3">
            <div>Posting rule summary:</div>
            <ul className="list-disc pl-5 mt-2 text-xs text-gray-600">
              <li>0 friends: cannot post on public page.</li>
              <li>1 friend (or default): 1 post / day.</li>
              <li>2 friends: 2 posts / day.</li>
              <li>&gt;10 friends: multiple / unlimited posts allowed.</li>
            </ul>
          </div>
          <div className="mt-4 text-sm text-gray-600">
            <label className="block text-xs mb-1">Set friends count (quick)</label>
            <input type="number" value={user.friends} onChange={(e) => setFriendsCount(Number(e.target.value))} className="w-full p-2 border rounded" />
          </div>

          <div className="mt-6 text-xs text-gray-500">
            Posts today: <strong>{userPostsToday()}</strong>
          </div>
        </aside>

        <main className="md:col-span-2">
          <section className="bg-white rounded-2xl shadow p-4 mb-6">
            <h3 className="text-lg font-semibold">Create Post</h3>
            <div className="text-sm text-gray-500 mt-1">You can post depending on how many friends you have.</div>
            <form onSubmit={submitPost} className="mt-3">
              <input placeholder="Title (optional)" value={title} onChange={(e) => setTitle(e.target.value)} className="w-full p-2 border rounded mb-2" />
              <textarea placeholder="What's on your mind?" value={text} onChange={(e) => setText(e.target.value)} className="w-full p-2 border rounded mb-2" rows={3} />

              <div className="flex items-center gap-3 mb-3">
                <input ref={fileRef} type="file" onChange={handleFiles} accept="image/*,video/*" className="" />
                <div className="text-xs text-gray-500">Attach images or videos (client-only preview)</div>
              </div>

              {media.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-3">
                  {media.map((m, i) => (
                    <div key={i} className="p-2 border rounded">
                      {m.type === "image" ? <img src={m.src} alt={m.name} className="max-h-40 w-full object-cover rounded" /> : <video src={m.src} controls className="max-h-40 w-full rounded" />}
                      <div className="text-xs text-gray-600 mt-1 truncate">{m.name}</div>
                    </div>
                  ))}
                </div>
              )}

              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">Allowed today: <strong>{allowedPostsPerDay(user.friends) === Infinity ? 'Unlimited' : allowedPostsPerDay(user.friends)}</strong></div>
                <div>
                  <button type="submit" className="px-4 py-2 bg-green-600 text-white rounded">Post</button>
                </div>
              </div>
            </form>
          </section>

          <section>
            <h3 className="text-lg font-semibold mb-3">Public Feed</h3>
            {posts.length === 0 && (
              <div className="bg-white rounded-2xl shadow p-6 text-gray-500">No posts yet. Be the first (if you can post)!</div>
            )}
            <div className="space-y-4">
              {posts.map((p) => (
                <article key={p.id} className="bg-white rounded-2xl shadow p-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-sm font-semibold">{p.author.name}</div>
                      <div className="text-xs text-gray-500">{timeAgo(p.createdAt)} • {new Date(p.createdAt).toLocaleString()}</div>
                    </div>
                    <div className="text-xs text-gray-400">{p.likes} ❤️ • {p.shares} ↗</div>
                  </div>
                  {p.title && <h4 className="mt-3 font-medium">{p.title}</h4>}
                  {p.text && <p className="mt-1 text-sm text-gray-700">{p.text}</p>}

                  {p.media && p.media.length > 0 && (
                    <div className="mt-3 grid grid-cols-1 md:grid-cols-3 gap-2">
                      {p.media.map((m, i) => (
                        <div key={i} className="rounded overflow-hidden">
                          {m.type === "image" ? <img src={m.src} alt={m.name} className="w-full object-cover max-h-56" /> : <video src={m.src} controls className="w-full max-h-56" />}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-3 flex items-center gap-3">
                    <button onClick={() => toggleLike(p.id)} className="text-sm px-2 py-1 border rounded">Like</button>
                    <ShareButton onShare={() => sharePost(p.id)} />
                    <CommentBox post={p} onAdd={(txt) => addComment(p.id, txt)} />
                  </div>

                  {p.comments && p.comments.length > 0 && (
                    <div className="mt-3 border-t pt-3">
                      {p.comments.map((c) => (
                        <div key={c.id} className="text-sm mb-2">
                          <strong className="text-xs text-gray-700">{c.author}</strong> <span className="text-xs text-gray-500 ml-2">{timeAgo(c.createdAt)}</span>
                          <div className="text-sm text-gray-700">{c.text}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </main>
      </div>

      <footer className="max-w-5xl mx-auto mt-6 text-xs text-gray-500">Public Space demo • Client-only data (localStorage)</footer>
    </div>
  );
}

// Small subcomponents
function CommentBox({ post, onAdd }) {
  const [val, setVal] = useState("");
  return (
    <div className="ml-auto flex items-center gap-2">
      <input value={val} onChange={(e) => setVal(e.target.value)} placeholder="Write a comment" className="p-1 border rounded text-sm" />
      <button onClick={() => { onAdd(val); setVal(""); }} className="px-2 py-1 text-sm bg-blue-600 text-white rounded">Comment</button>
    </div>
  );
}

function ShareButton({ onShare }) {
  return <button onClick={onShare} className="text-sm px-2 py-1 border rounded">Share</button>;
}