'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { ChatSkeleton } from './PageSkeleton';
import { SendHorizonal } from 'lucide-react';

export default function ChatThread({ caseId, user, role, onMessagesRead }) {
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const endRef = useRef(null);
  const lastMessageRef = useRef(null);

  const fetchMessages = async () => {
    try {
      const url = new URL(`/api/cases/${caseId}/messages`, window.location.origin);
      if (lastMessageRef.current?.createdAt) {
        url.searchParams.set('after', lastMessageRef.current.createdAt);
      }
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) {
        throw new Error('Gagal memuat pesan.');
      }
      const data = await response.json();
      setMessages((prev) => {
        const incoming = data.messages || [];
        if (!incoming.length) return prev;
        const merged = [...prev];
        incoming.forEach((item) => {
          if (!merged.some((existing) => existing.id === item.id)) {
            merged.push(item);
          }
        });
        const next = merged.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        lastMessageRef.current = next.at(-1) || null;
        if (typeof onMessagesRead === 'function' && lastMessageRef.current?.createdAt) {
          onMessagesRead(lastMessageRef.current.createdAt);
        }
        return next;
      });
    } catch (err) {
      console.error(err);
      setError('Gagal memuat pesan terbaru.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMessages();
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      fetchMessages();
    }, 8000);
    const onVisibility = () => {
      if (!document.hidden) fetchMessages();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [caseId]);

  useEffect(() => {
    lastMessageRef.current = messages.at(-1) || null;
  }, [messages]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (sending) return;
    const content = draft.trim();
    if (!content) {
      setError('Pesan diskusi tidak boleh kosong.');
      return;
    }
    if (content.length > 2000) {
      setError('Pesan diskusi maksimal 2000 karakter.');
      return;
    }
    setSending(true);
    setError('');
    const optimisticMessage = {
      id: `temp-${Date.now()}`,
      content,
      createdAt: new Date().toISOString(),
      sender: { id: user.id, name: user.name, role },
    };
    setMessages((prev) => [...prev, optimisticMessage]);
    setDraft('');

    try {
      const response = await fetch(`/api/cases/${caseId}/messages`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || 'Gagal mengirim pesan.');
      setMessages((prev) => prev.filter((item) => item.id !== optimisticMessage.id).concat(data.message));
    } catch (err) {
      setMessages((prev) => prev.filter((item) => item.id !== optimisticMessage.id));
      setError(err.message || 'Gagal mengirim pesan.');
    } finally {
      setSending(false);
    }
  };

  const sortedMessages = useMemo(() => [...messages].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)), [messages]);

  return (
    <div style={{ border: '1px solid var(--border-subtle)', borderRadius: 12, overflow: 'hidden', background: 'var(--bg-card)' }}>
      <div style={{ padding: '14px 16px', borderBottom: '1px solid var(--border-subtle)', background: '#f9fafb' }}>
        <strong style={{ fontSize: 'var(--fs-base)' }}>Pesan Kasus</strong>
        <div style={{ fontSize: 'var(--fs-xs)', color: 'var(--txt-muted)' }}>Diskusi aman untuk klien dan petugas terkait kasus ini.</div>
      </div>
      <div style={{ maxHeight: 320, overflowY: 'auto', padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {loading && !sortedMessages.length ? <ChatSkeleton /> : null}
        {sortedMessages.map((message) => {
          const isMine = message.sender?.id === user.id;
          return (
            <div key={message.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
              <div style={{ maxWidth: '80%', padding: '10px 12px', borderRadius: 12, background: isMine ? 'var(--brand-primary)' : '#f3f4f6', color: isMine ? 'var(--txt-on-dark)' : '#111827' }}>
                <div style={{ fontSize: 'var(--fs-2xs)', opacity: 0.7, marginBottom: 4 }}>{message.sender?.name || 'System'}</div>
                <div style={{ fontSize: 'var(--fs-sm)', whiteSpace: 'pre-wrap', lineHeight: 1.5 }}>{message.content}</div>
                <div style={{ fontSize: 'var(--fs-2xs)', opacity: 0.7, marginTop: 6 }}>{new Date(message.createdAt).toLocaleString('id-ID')}</div>
              </div>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>
      {error ? <div style={{ padding: '0 14px 12px', color: 'var(--txt-danger)', fontSize: 'var(--fs-xs)' }}>{error}</div> : null}
      <form onSubmit={sendMessage} noValidate style={{ display: 'flex', gap: 8, padding: '0 14px 14px' }}>
        <input
          value={draft}
          onChange={(e) => {
            setDraft(e.target.value);
            if (error) setError('');
          }}
          placeholder="Ketik pesan diskusi..."
          style={{ flex: 1, border: '1px solid var(--border-strong)', borderRadius: 999, padding: '10px 12px', fontSize: 'var(--fs-sm)' }}
        />
        <button type="submit" disabled={sending} style={{ border: 'none', width: 40, height: 40, borderRadius: '50%', background: 'var(--brand-primary)', color: 'var(--txt-on-dark)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <SendHorizonal size={16} />
        </button>
      </form>
    </div>
  );
}
