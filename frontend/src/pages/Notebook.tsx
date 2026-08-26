import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, ApiError } from "../api/client";
import type { Character, Note } from "../types/api";
import { renderMarkdown } from "../lib/markdown";

export function Notebook() {
  const { id } = useParams();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const { data: character } = useQuery({
    queryKey: ["character", id],
    queryFn: () => apiFetch<Character>(`/characters/${id}`),
    enabled: Boolean(id),
  });
  const { data: notes, refetch } = useQuery({
    queryKey: ["notes", id],
    queryFn: () => apiFetch<Note[]>(`/characters/${id}/notes`),
    enabled: Boolean(id),
  });

  const resetForm = () => {
    setTitle("");
    setBody("");
    setEditingId(null);
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      if (editingId) {
        await apiFetch(`/characters/${id}/notes/${editingId}`, { method: "PUT", body: { title, body } });
      } else {
        await apiFetch(`/characters/${id}/notes`, { method: "POST", body: { title, body } });
      }
      resetForm();
      await refetch();
      queryClient.invalidateQueries({ queryKey: ["notes", id] });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Speichern fehlgeschlagen.");
    }
  };

  const startEdit = (note: Note) => {
    setEditingId(note.id);
    setTitle(note.title);
    setBody(note.body);
  };

  const deleteNote = async (noteId: string) => {
    setError(null);
    try {
      await apiFetch(`/characters/${id}/notes/${noteId}`, { method: "DELETE" });
      await refetch();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Löschen fehlgeschlagen.");
    }
  };

  if (!character) return <div className="page-loading">Lädt...</div>;

  return (
    <div className="page">
      <h1>Notizbuch: {character.name}</h1>
      <p className="hint">Session-Notizen, NPC-Kontakte, Questlog - alles frei formulierbar.</p>
      {error && <p className="error">{error}</p>}

      <form onSubmit={onSubmit} className="form narrow">
        <label>
          Titel
          <input required value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </label>
        <label>
          Inhalt (Markdown: **fett**, *kursiv*, # Überschrift, - Liste)
          <textarea required value={body} onChange={(e) => setBody(e.target.value)} rows={6} />
        </label>
        <div className="cta-row">
          <button className="button" type="submit">{editingId ? "Speichern" : "Notiz hinzufügen"}</button>
          {editingId && <button className="button secondary" type="button" onClick={resetForm}>Abbrechen</button>}
        </div>
      </form>

      <div className="card-grid">
        {notes?.map((note) => (
          <div key={note.id} className="card">
            <h3>{note.title}</h3>
            <div className="note-body" dangerouslySetInnerHTML={{ __html: renderMarkdown(note.body) }} />
            <p className="hint">{new Date(note.updatedAt).toLocaleString("de-DE")}</p>
            <div className="cta-row">
              <button className="link-button" onClick={() => startEdit(note)}>Bearbeiten</button>
              <button className="link-button" onClick={() => deleteNote(note.id)}>Löschen</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
